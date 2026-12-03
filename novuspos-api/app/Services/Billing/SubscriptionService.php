<?php

namespace App\Services\Billing;

use App\Contracts\Repositories\PaymentRepositoryInterface;
use App\Contracts\Repositories\PlanRepositoryInterface;
use App\Contracts\Repositories\SubscriptionRepositoryInterface;
use App\Models\Payment;
use App\Models\PaymentPart;
use App\Models\Subscription;
use App\Models\User;
use App\Services\Admin\AdminActivityNotificationService;
use App\Services\Admin\AdminSettingsService;
use App\Services\ExchangeRate\ExchangeRateService;
use App\Support\AdminNotificationActions;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SubscriptionService
{
    public function __construct(
        private readonly PlanRepositoryInterface $planRepository,
        private readonly SubscriptionRepositoryInterface $subscriptionRepository,
        private readonly PaymentRepositoryInterface $paymentRepository,
        private readonly PlanService $planService,
        private readonly AdminActivityNotificationService $activityNotifications,
        private readonly AdminSettingsService $adminSettings,
        private readonly ExchangeRateService $exchangeRates,
        private readonly ActivationKeyService $activationKeys,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function overview(User $user): array
    {
        $subscription = $this->ensureSubscription($user);

        return [
            'plans' => $this->planService->listActive(),
            'subscription' => $this->subscriptionToArray($user, $subscription),
            'payments' => $this->paymentRepository->listForUser($user->id)
                ->map(fn (Payment $payment): array => $this->paymentToArray($payment))
                ->values()
                ->all(),
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function payments(User $user): array
    {
        $this->ensureSubscription($user);

        return $this->paymentRepository->listForUser($user->id)
            ->map(fn (Payment $payment): array => $this->paymentToArray($payment))
            ->values()
            ->all();
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function submitPayment(User $user, array $data): array
    {
        $subscription = $this->ensureSubscription($user);

        if ($subscription->status === 'inactive') {
            throw ValidationException::withMessages([
                'planId' => ['Tu suscripción está desactivada temporalmente. Contacta con soporte.'],
            ]);
        }

        if (! $user->hasVerifiedEmail() && $this->isExpired($subscription)) {
            throw ValidationException::withMessages([
                'email' => ['Debes verificar tu correo antes de comprar una suscripción.'],
            ]);
        }

        $plan = $this->planRepository->findBySlug((string) $data['planId']);

        if (! $plan) {
            throw ValidationException::withMessages(['planId' => ['El plan seleccionado no existe.']]);
        }

        if (! $this->isExpired($subscription) && ! $this->isTrial($user, $subscription)) {
            throw ValidationException::withMessages([
                'planId' => ['Ya tienes una suscripción pagada y activa. Podrás reportar otro pago cuando venza.'],
            ]);
        }

        if ($subscription->status === 'pending_review') {
            throw ValidationException::withMessages([
                'planId' => ['Ya tienes un pago en revisión. Espera a que se evalúe antes de reportar otro.'],
            ]);
        }

        $parts = $data['parts'] ?? [[
            'reference' => $data['reference'],
            'paidAt' => $data['paidAt'],
            'bank' => $data['bank'],
            'amountBs' => null,
            'proofName' => $data['proofName'] ?? null,
            'proofDataUrl' => $data['proofDataUrl'] ?? null,
        ]];
        $firstPart = $parts[0];
        $firstBank = isset($firstPart['bankCode'])
            ? "{$firstPart['bankCode']} - {$firstPart['bankName']}"
            : $firstPart['bank'];
        $this->validateUniqueParts($user, $parts);

        if (isset($data['exchangeRate'])) {
            $currentRate = (float) $this->exchangeRates->today()['rate'];
            if (abs((float) $data['exchangeRate'] - $currentRate) > 0.000001) {
                throw ValidationException::withMessages([
                    'exchangeRate' => ['La tasa de cambio cambió. Actualiza el formulario antes de enviar el pago.'],
                ]);
            }

            $partsTotal = round(array_sum(array_map(
                static fn (array $part): float => (float) $part['amountBs'],
                $parts,
            )), 2);
            $expectedTotal = round((float) $plan->price * (float) $data['exchangeRate'], 2);
            $declaredTotal = round((float) $data['amountBsTotal'], 2);

            if (abs($partsTotal - $expectedTotal) > 0.01 || abs($partsTotal - $declaredTotal) > 0.01) {
                throw ValidationException::withMessages([
                    'amountBsTotal' => ['La suma de los pagos parciales debe coincidir con el total del plan a la tasa indicada.'],
                ]);
            }
        }

        $result = DB::transaction(function () use ($data, $firstPart, $firstBank, $parts, $subscription, $user, $plan): array {
            $payment = $this->paymentRepository->create([
                'subscription_id' => $subscription->id,
                'user_id' => $user->id,
                'plan_slug' => $plan->slug,
                'reference' => $firstPart['reference'],
                'method' => $data['method'],
                'bank' => $firstBank,
                'paid_at' => $firstPart['paidAt'],
                'amount' => $plan->price,
                'currency' => $plan->currency,
                'exchange_rate' => $data['exchangeRate'] ?? null,
                'amount_bs_total' => $data['amountBsTotal'] ?? null,
                'status' => 'pending_review',
                'proof_name' => isset($data['parts']) ? null : ($firstPart['proofName'] ?? null),
                'proof_data_url' => isset($data['parts']) ? null : ($firstPart['proofDataUrl'] ?? null),
            ]);

            if (isset($data['parts'])) {
                foreach ($parts as $part) {
                    $payment->parts()->create([
                        'reference' => $part['reference'],
                        'bank_code' => $part['bankCode'],
                        'bank_name' => $part['bankName'],
                        'paid_at' => $part['paidAt'],
                        'amount_bs' => $part['amountBs'],
                        'proof_name' => $part['proofName'],
                        'proof_data_url' => $part['proofDataUrl'],
                    ]);
                }
            }

            $this->subscriptionRepository->update($subscription, ['status' => 'pending_review']);
            $activationKey = $this->activationKeys->rotate($subscription->fresh());

            return ['payment' => $payment, 'activationKey' => $activationKey];
        });
        /** @var Payment $payment */
        $payment = $result['payment'];

        $this->activityNotifications->notify(AdminNotificationActions::SUBSCRIPTION_PAID, [
            'name' => $user->name,
            'planName' => $plan->name,
            'amount' => number_format((float) $plan->price, 2, '.', ''),
            'currency' => $plan->currency,
            'reference' => $firstPart['reference'],
        ], (int) $user->id);

        return [
            ...$this->paymentToArray($payment->fresh(['parts'])),
            'activationKey' => $result['activationKey'],
        ];
    }

    public function ensureSubscription(User $user): Subscription
    {
        $subscription = $this->subscriptionRepository->latestForUser($user->id);
        if ($subscription) {
            return $subscription;
        }

        $plan = $this->planRepository->findBySlug('novus-mensual') ?? $this->planRepository->allActive()->first();
        $start = now();
        $trialDays = (int) $this->adminSettings->get()['trialDays'];
        $renews = $start->copy()->addDays($trialDays);

        return $this->subscriptionRepository->create([
            'user_id' => $user->id,
            'plan_slug' => $plan?->slug ?? 'novus-mensual',
            'status' => $trialDays > 0 ? 'active' : 'expired',
            'started_at' => $start->toDateString(),
            'renews_at' => $renews->toDateString(),
            'amount' => $plan ? (float) $plan->price : 4.99,
            'currency' => $plan?->currency ?? 'USD',
        ]);
    }

    public function isExpired(Subscription $subscription): bool
    {
        if (in_array($subscription->status, ['expired', 'cancelled'], true)) {
            return true;
        }

        return $subscription->renews_at !== null
            && $subscription->renews_at->toDateString() < now()->toDateString();
    }

    /** Prueba gratuita: aún no hay ningún pago aprobado para este usuario. */
    public function isTrial(User $user, Subscription $subscription): bool
    {
        if ($subscription->status !== 'active' || $this->isExpired($subscription)) {
            return false;
        }

        return ! $this->hasApprovedPayment($user);
    }

    public function hasApprovedPayment(User $user): bool
    {
        return $this->paymentRepository->listForUser($user->id)
            ->contains(fn (Payment $payment): bool => $payment->status === 'approved');
    }

    /**
     * @param  array<int, array<string, mixed>>  $parts
     */
    private function validateUniqueParts(User $user, array $parts): void
    {
        $keys = array_map(static function (array $part): string {
            $bank = $part['bankCode'] ?? $part['bank'];

            return "{$part['reference']}|{$bank}";
        }, $parts);

        if (count(array_unique($keys)) !== count($keys)) {
            throw ValidationException::withMessages([
                'parts' => ['Cada pago parcial debe tener una referencia distinta para su banco.'],
            ]);
        }

        $parentDuplicate = Payment::query()
            ->where('user_id', $user->id)
            ->where(function ($query) use ($parts): void {
                foreach ($parts as $part) {
                    $bank = isset($part['bankCode'])
                        ? "{$part['bankCode']} - {$part['bankName']}"
                        : $part['bank'];
                    $query->orWhere(function ($match) use ($part, $bank): void {
                        $match->where('reference', $part['reference'])->where('bank', $bank);
                    });
                }
            })
            ->exists();
        $partDuplicate = PaymentPart::query()
            ->whereHas('payment', fn ($query) => $query->where('user_id', $user->id))
            ->where(function ($query) use ($parts): void {
                foreach ($parts as $part) {
                    $query->orWhere(function ($match) use ($part): void {
                        $match->where('reference', $part['reference']);
                        if (isset($part['bankCode'])) {
                            $match->where('bank_code', $part['bankCode']);
                        } else {
                            $match->where('bank_name', $part['bank']);
                        }
                    });
                }
            })
            ->exists();

        if ($parentDuplicate || $partDuplicate) {
            throw ValidationException::withMessages([
                'parts.0.reference' => ['Una referencia ya fue registrada para ese banco. Verifica los comprobantes.'],
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function subscriptionToArray(User $user, Subscription $subscription): array
    {
        $status = $subscription->status;
        if ($status === 'active' && $this->isExpired($subscription)) {
            $status = 'expired';
        }

        return [
            'id' => (string) $subscription->id,
            'planId' => $subscription->plan_slug,
            'status' => $status,
            'activationKey' => in_array($status, ['active', 'pending_review'], true)
                ? $this->activationKeys->currentOrIssue($subscription)
                : null,
            'startedAt' => $subscription->started_at?->toDateString(),
            'renewsAt' => $subscription->renews_at?->toDateString(),
            'amount' => (float) $subscription->amount,
            'currency' => $subscription->currency,
            'isTrial' => $this->isTrial($user, $subscription),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function paymentToArray(Payment $payment): array
    {
        return [
            'id' => (string) $payment->id,
            'subscriptionId' => (string) $payment->subscription_id,
            'planId' => $payment->plan_slug,
            'reference' => $payment->reference,
            'method' => $payment->method,
            'bank' => $payment->bank,
            'paidAt' => $payment->paid_at?->toDateString(),
            'amount' => (float) $payment->amount,
            'currency' => $payment->currency,
            'exchangeRate' => $payment->exchange_rate === null ? null : (float) $payment->exchange_rate,
            'amountBsTotal' => $payment->amount_bs_total === null ? null : (float) $payment->amount_bs_total,
            'status' => $payment->status,
            'proofName' => $payment->proof_name,
            'proofDataUrl' => $payment->proof_data_url,
            'parts' => $payment->parts->map(fn (PaymentPart $part): array => [
                'id' => (string) $part->id,
                'reference' => $part->reference,
                'bankCode' => $part->bank_code,
                'bankName' => $part->bank_name,
                'bank' => "{$part->bank_code} - {$part->bank_name}",
                'paidAt' => $part->paid_at?->toDateString(),
                'amountBs' => (float) $part->amount_bs,
                'proofName' => $part->proof_name,
                'proofDataUrl' => $part->proof_data_url,
            ])->values()->all(),
            'reviewNote' => $payment->review_note,
            'createdAt' => $payment->created_at?->toISOString(),
        ];
    }
}
