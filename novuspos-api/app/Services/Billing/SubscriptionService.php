<?php

namespace App\Services\Billing;

use App\Contracts\Repositories\PaymentRepositoryInterface;
use App\Contracts\Repositories\PlanRepositoryInterface;
use App\Contracts\Repositories\SubscriptionRepositoryInterface;
use App\Models\Payment;
use App\Models\Subscription;
use App\Models\User;
use App\Services\Admin\AdminActivityNotificationService;
use App\Services\Admin\AdminSettingsService;
use App\Support\AdminNotificationActions;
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

        $duplicate = $this->paymentRepository->listForUser($user->id)
            ->first(fn (Payment $payment): bool => $payment->reference === $data['reference'] && $payment->bank === $data['bank']);

        if ($duplicate) {
            throw ValidationException::withMessages([
                'reference' => ['Esa referencia ya fue registrada. Revisa tu comprobante.'],
            ]);
        }

        $payment = $this->paymentRepository->create([
            'subscription_id' => $subscription->id,
            'user_id' => $user->id,
            'plan_slug' => $plan->slug,
            'reference' => $data['reference'],
            'method' => $data['method'],
            'bank' => $data['bank'],
            'paid_at' => $data['paidAt'],
            'amount' => $plan->price,
            'currency' => $plan->currency,
            'status' => 'pending_review',
            'proof_name' => $data['proofName'] ?? null,
            'proof_data_url' => $data['proofDataUrl'] ?? null,
        ]);

        $this->subscriptionRepository->update($subscription, ['status' => 'pending_review']);

        $this->activityNotifications->notify(AdminNotificationActions::SUBSCRIPTION_PAID, [
            'name' => $user->name,
            'planName' => $plan->name,
            'amount' => number_format((float) $plan->price, 2, '.', ''),
            'currency' => $plan->currency,
            'reference' => $data['reference'],
        ], (int) $user->id);

        return $this->paymentToArray($payment->fresh());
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
            'status' => $payment->status,
            'proofName' => $payment->proof_name,
            'proofDataUrl' => $payment->proof_data_url,
            'reviewNote' => $payment->review_note,
            'createdAt' => $payment->created_at?->toISOString(),
        ];
    }
}
