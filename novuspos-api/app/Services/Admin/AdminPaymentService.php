<?php

namespace App\Services\Admin;

use App\Models\Payment;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use App\Services\Billing\ActivationKeyService;
use App\Services\Billing\PaymentReviewNotificationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AdminPaymentService
{
    public function __construct(
        private readonly PaymentReviewNotificationService $reviewNotifications,
        private readonly ActivationKeyService $activationKeys,
    ) {}

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function list(array $filters): array
    {
        $page = max(1, (int) ($filters['page'] ?? 1));
        $pageSize = (int) ($filters['pageSize'] ?? 20);
        $pageSize = in_array($pageSize, [20, 50, 100], true) ? $pageSize : 20;
        $search = trim((string) ($filters['search'] ?? ''));
        $status = (string) ($filters['status'] ?? 'all');

        $query = Payment::query()->with(['user', 'subscription', 'parts']);

        if ($status !== '' && $status !== 'all') {
            $query->where('status', $this->toDbStatus($status));
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('reference', 'like', "%{$search}%")
                    ->orWhere('bank', 'like', "%{$search}%")
                    ->orWhere('method', 'like', "%{$search}%")
                    ->orWhereHas('parts', function ($pq) use ($search): void {
                        $pq->where('reference', 'like', "%{$search}%")
                            ->orWhere('bank_code', 'like', "%{$search}%")
                            ->orWhere('bank_name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('user', function ($uq) use ($search): void {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%")
                            ->orWhere('organization_name', 'like', "%{$search}%");
                    });
            });
        }

        /** @var LengthAwarePaginator $paginator */
        $paginator = $query->latest()->paginate($pageSize, ['*'], 'page', $page);

        $summaryQuery = Payment::query();
        if ($search !== '') {
            $summaryQuery->where(function ($q) use ($search): void {
                $q->where('reference', 'like', "%{$search}%")
                    ->orWhere('bank', 'like', "%{$search}%")
                    ->orWhere('method', 'like', "%{$search}%")
                    ->orWhereHas('parts', function ($pq) use ($search): void {
                        $pq->where('reference', 'like', "%{$search}%")
                            ->orWhere('bank_code', 'like', "%{$search}%")
                            ->orWhere('bank_name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('user', function ($uq) use ($search): void {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%")
                            ->orWhere('organization_name', 'like', "%{$search}%");
                    });
            });
        }

        $all = (clone $summaryQuery)->count();
        $pending = (clone $summaryQuery)->where('status', 'pending_review')->count();
        $approved = (clone $summaryQuery)->where('status', 'approved')->count();
        $rejected = (clone $summaryQuery)->where('status', 'rejected')->count();

        return [
            'items' => $paginator->getCollection()->map(fn (Payment $p): array => $this->toArray($p))->values()->all(),
            'total' => $paginator->total(),
            'page' => $paginator->currentPage(),
            'pageSize' => $paginator->perPage(),
            'summary' => [
                'pending' => $pending,
                'approved' => $approved,
                'rejected' => $rejected,
                'total' => $all,
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function create(array $data): array
    {
        $user = User::query()->findOrFail($data['userId']);
        if ($user->hasRole('super-admin')) {
            throw ValidationException::withMessages(['userId' => ['No puedes registrar pagos para este usuario.']]);
        }

        $plan = Plan::query()->where('slug', $data['planId'])->first();
        if (! $plan) {
            throw ValidationException::withMessages(['planId' => ['El plan seleccionado no existe.']]);
        }

        $approved = ($data['status'] ?? 'pending') === 'approved';
        $months = $plan->interval === 'year' ? 12 : 1;
        $paidAt = now()->parse($data['paidAt']);
        $start = $paidAt->copy();
        $renewsAt = $start->copy()->addMonths($months);

        $subscriptionPayload = [
            'user_id' => $user->id,
            'plan_slug' => $plan->slug,
            'status' => $approved ? 'active' : 'pending_review',
            'started_at' => $start->toDateString(),
            'renews_at' => $approved ? $renewsAt->toDateString() : $start->toDateString(),
            'amount' => $data['amount'] ?? $plan->price,
            'currency' => $data['currency'] ?? $plan->currency,
        ];

        $payment = DB::transaction(function () use ($data, $user, $plan, $approved, $subscriptionPayload, $paidAt): Payment {
            $subscription = Subscription::query()->where('user_id', $user->id)->latest()->first();

            if ($subscription) {
                $subscription->update($subscriptionPayload);
            } else {
                $subscription = Subscription::query()->create($subscriptionPayload);
            }

            if ($approved) {
                $this->activationKeys->rotate($subscription);
            }

            return Payment::query()->create([
                'subscription_id' => $subscription->id,
                'user_id' => $user->id,
                'plan_slug' => $plan->slug,
                'reference' => $data['reference'],
                'method' => $data['method'],
                'bank' => $data['bank'] ?? '',
                'paid_at' => $paidAt->toDateString(),
                'amount' => $data['amount'] ?? $plan->price,
                'currency' => $data['currency'] ?? $plan->currency,
                'status' => $approved ? 'approved' : 'pending_review',
                'proof_name' => null,
                'proof_data_url' => $data['proofDataUrl'] ?? null,
                'review_note' => $data['note'] ?? null,
            ]);
        });

        $payment = $payment->fresh(['user', 'subscription']);

        if ($approved) {
            $this->reviewNotifications->notify($payment, true);
        }

        return $this->toArray($payment);
    }

    /**
     * @return array<string, mixed>
     */
    public function review(string $paymentId, bool $approved, ?string $note = null): array
    {
        $payment = Payment::query()->with(['user', 'subscription', 'parts'])->findOrFail($paymentId);

        $targetStatus = $approved ? 'approved' : 'rejected';

        // Si ya tiene el estado solicitado y solo se actualiza la nota
        if ($payment->status === $targetStatus) {
            if ($note !== null && $note !== $payment->review_note) {
                $payment->review_note = $note;
                $payment->save();
            }

            return $this->toArray($payment->fresh(['user', 'subscription', 'parts']));
        }

        DB::transaction(function () use ($payment, $approved, $targetStatus, $note): void {
            $payment->status = $targetStatus;
            $payment->review_note = $note;
            $payment->save();

            if ($approved && $payment->subscription) {
                $plan = Plan::query()->where('slug', $payment->plan_slug ?? $payment->subscription->plan_slug)->first();
                $months = $plan?->interval === 'year' ? 12 : 1;
                $start = now();
                $renewsAt = $start->copy()->addMonths($months);

                $payment->subscription->update([
                    'plan_slug' => $payment->plan_slug ?? $payment->subscription->plan_slug,
                    'status' => 'active',
                    'started_at' => $start->toDateString(),
                    'renews_at' => $renewsAt->toDateString(),
                    'amount' => $payment->amount,
                    'currency' => $payment->currency,
                ]);
                $this->activationKeys->rotate($payment->subscription->fresh());
            }

            if (! $approved && $payment->subscription) {
                $payment->subscription->update(['status' => 'expired']);
            }
        });

        $payment = $payment->fresh(['user', 'subscription', 'parts']);
        $this->reviewNotifications->notify($payment, $approved);

        return $this->toArray($payment);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Payment $payment): array
    {
        $user = $payment->user;
        $plan = $payment->plan_slug ? Plan::query()->where('slug', $payment->plan_slug)->first() : null;
        $subscriptionPlan = $payment->subscription?->plan_slug
            ? Plan::query()->where('slug', $payment->subscription->plan_slug)->first()
            : null;
        $resolvedPlan = $plan ?? $subscriptionPlan;

        return [
            'id' => (string) $payment->id,
            'userId' => (string) $payment->user_id,
            'userName' => $user?->organization_name ?? $user?->name ?? 'Usuario',
            'planId' => $payment->plan_slug ?? $payment->subscription?->plan_slug ?? '',
            'planName' => $resolvedPlan?->name ?? ($payment->plan_slug ?? 'Plan'),
            'method' => $payment->method ?? '',
            'reference' => $payment->reference ?? '',
            'bank' => $payment->bank ?? '',
            'paidAt' => $payment->paid_at?->toISOString() ?? $payment->created_at?->toISOString() ?? now()->toISOString(),
            'amount' => (float) $payment->amount,
            'currency' => $payment->currency ?? 'USD',
            'exchangeRate' => $payment->exchange_rate === null ? null : (float) $payment->exchange_rate,
            'amountBsTotal' => $payment->amount_bs_total === null ? null : (float) $payment->amount_bs_total,
            'status' => $this->fromDbStatus((string) $payment->status),
            'proofUrl' => $payment->proof_data_url ?? '',
            'parts' => $payment->parts->map(fn ($part): array => [
                'id' => (string) $part->id,
                'reference' => $part->reference,
                'bankCode' => $part->bank_code,
                'bankName' => $part->bank_name,
                'bank' => "{$part->bank_code} - {$part->bank_name}",
                'paidAt' => $part->paid_at?->toDateString(),
                'amountBs' => (float) $part->amount_bs,
                'proofName' => $part->proof_name,
                'proofUrl' => $part->proof_data_url ?? '',
            ])->values()->all(),
            'reviewNote' => $payment->review_note,
            'createdAt' => $payment->created_at?->toISOString() ?? now()->toISOString(),
        ];
    }

    private function toDbStatus(string $status): string
    {
        return match ($status) {
            'pending' => 'pending_review',
            'approved' => 'approved',
            'rejected' => 'rejected',
            default => $status,
        };
    }

    private function fromDbStatus(string $status): string
    {
        return match ($status) {
            'pending_review' => 'pending',
            'approved' => 'approved',
            'rejected' => 'rejected',
            default => $status,
        };
    }
}
