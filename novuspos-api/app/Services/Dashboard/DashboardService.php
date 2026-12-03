<?php

namespace App\Services\Dashboard;

use App\Contracts\Repositories\BackupRepositoryInterface;
use App\Contracts\Repositories\PlanRepositoryInterface;
use App\Models\User;
use App\Services\Billing\ActivationKeyService;
use App\Services\Billing\SubscriptionService;
use App\Services\Desktop\DesktopDeviceService;

class DashboardService
{
    public function __construct(
        private readonly SubscriptionService $subscriptionService,
        private readonly ActivationKeyService $activationKeys,
        private readonly PlanRepositoryInterface $planRepository,
        private readonly BackupRepositoryInterface $backupRepository,
        private readonly DesktopDeviceService $desktopDeviceService,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function overview(User $user): array
    {
        $subscription = $this->subscriptionService->ensureSubscription($user);
        $plan = $this->planRepository->findBySlug($subscription->plan_slug);
        $backup = $this->backupRepository->latestForUser($user->id);

        $status = $subscription->status;
        if ($status === 'active' && $this->subscriptionService->isExpired($subscription)) {
            $status = 'inactive';
        }
        $isTrial = $this->subscriptionService->isTrial($user, $subscription);
        $hasApprovedPayment = $this->subscriptionService->hasApprovedPayment($user);
        $pendingPayment = $subscription->payments()
            ->where('status', 'pending_review')
            ->latest()
            ->first();
        $pendingPlanName = $pendingPayment?->plan_slug
            ? $this->planRepository->findBySlug($pendingPayment->plan_slug)?->name
            : null;

        $activationKey = in_array($status, ['active', 'pending_review'], true)
            ? $this->activationKeys->currentOrIssue($subscription)
            : null;

        return [
            'organizationName' => $user->organization_name ?? $user->name,
            'planName' => $isTrial
                ? 'Plan de prueba'
                : ($status === 'pending_review'
                    ? ($pendingPlanName ?? $plan?->name ?? 'NovusPOS')
                    : ($hasApprovedPayment ? ($plan?->name ?? 'NovusPOS Mensual') : 'Sin plan')),
            'subscriptionStatus' => $status === 'expired' ? 'inactive' : $status,
            'dueAt' => $status === 'pending_review' ? null : $subscription->renews_at?->toDateString(),
            'activationKey' => $activationKey,
            'activationKeyRenewsAt' => $status === 'pending_review' ? null : $subscription->renews_at?->toDateString(),
            'lastBackupAt' => $backup?->backup_created_at?->toISOString() ?? $backup?->created_at?->toISOString(),
            'desktop' => $this->desktopDeviceService->summaryForUser($user),
        ];
    }
}
