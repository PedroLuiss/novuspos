<?php

namespace Tests\Feature\Api\V1;

use App\Models\Subscription;
use App\Models\User;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class AdminSubscriptionToggleTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
        $this->seed(PlanSeeder::class);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    #[Test]
    public function deactivating_a_paid_subscription_keeps_the_original_payment_dates(): void
    {
        $user = User::factory()->create();
        $subscription = $this->paidSubscription($user);

        Sanctum::actingAs($this->admin());

        $this->patchJson("/api/v1/admin/users/{$user->id}/subscription", [
            'planId' => 'novus-mensual',
            'active' => false,
        ])->assertOk()
            ->assertJsonPath('subscriptionStatus', 'inactive')
            ->assertJsonPath('startedAt', '2026-01-10')
            ->assertJsonPath('renewsAt', '2026-02-10');

        $subscription->refresh();
        $this->assertSame('inactive', $subscription->status);
        $this->assertSame('2026-01-10', $subscription->started_at->toDateString());
        $this->assertSame('2026-02-10', $subscription->renews_at->toDateString());
        $this->assertSame('novus-mensual', $subscription->plan_slug);
    }

    #[Test]
    public function reactivating_after_two_weeks_does_not_move_the_paid_date_or_recalculate_the_period(): void
    {
        Carbon::setTestNow('2026-01-17 12:00:00');
        $user = User::factory()->create();
        $subscription = $this->paidSubscription($user);

        Sanctum::actingAs($this->admin());
        $this->patchJson("/api/v1/admin/users/{$user->id}/subscription", ['active' => false])->assertOk();

        Carbon::setTestNow('2026-01-31 12:00:00');
        $this->patchJson("/api/v1/admin/users/{$user->id}/subscription", ['active' => true])
            ->assertOk()
            ->assertJsonPath('subscriptionStatus', 'active')
            ->assertJsonPath('startedAt', '2026-01-10')
            ->assertJsonPath('renewsAt', '2026-02-10');

        $subscription->refresh();
        $this->assertSame('active', $subscription->status);
        $this->assertSame('2026-01-10', $subscription->started_at->toDateString());
        $this->assertSame('2026-02-10', $subscription->renews_at->toDateString());
    }

    #[Test]
    public function super_admin_can_activate_a_user_without_subscription(): void
    {
        Carbon::setTestNow('2026-03-01 09:00:00');
        $user = User::factory()->create();

        Sanctum::actingAs($this->admin());

        $this->patchJson("/api/v1/admin/users/{$user->id}/subscription", [
            'planId' => 'novus-anual',
            'active' => true,
        ])->assertOk()
            ->assertJsonPath('subscriptionStatus', 'active')
            ->assertJsonPath('planId', 'novus-anual')
            ->assertJsonPath('startedAt', '2026-03-01')
            ->assertJsonPath('renewsAt', '2027-03-01');

        $this->assertDatabaseHas('subscriptions', [
            'user_id' => $user->id,
            'status' => 'active',
            'plan_slug' => 'novus-anual',
        ]);
    }

    #[Test]
    public function super_admin_can_deactivate_a_user_without_subscription(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($this->admin());

        $this->patchJson("/api/v1/admin/users/{$user->id}/subscription", [
            'planId' => 'novus-mensual',
            'active' => false,
        ])->assertOk()->assertJsonPath('subscriptionStatus', 'inactive');

        $this->assertDatabaseHas('subscriptions', [
            'user_id' => $user->id,
            'status' => 'inactive',
        ]);
    }

    #[Test]
    public function user_cannot_report_a_payment_while_subscription_is_inactive(): void
    {
        $user = User::factory()->create();
        $this->paidSubscription($user)->update(['status' => 'inactive']);

        Sanctum::actingAs($user);
        $subscriptionId = $this->getJson('/api/v1/billing/subscription')->assertOk()->json('subscription.id');

        $this->postJson('/api/v1/billing/payments', [
            'subscriptionId' => $subscriptionId,
            'planId' => 'novus-anual',
            'method' => 'mobile',
            'reference' => 'REF-INACTIVE',
            'paidAt' => now()->toDateString(),
            'bank' => 'Banesco',
            'proofName' => 'comprobante.jpg',
            'proofDataUrl' => 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA==',
        ])->assertUnprocessable()->assertJsonValidationErrors(['planId']);
    }

    #[Test]
    public function inactive_users_can_be_filtered_in_the_directory(): void
    {
        $user = User::factory()->create();
        $this->paidSubscription($user)->update(['status' => 'inactive']);

        Sanctum::actingAs($this->admin());

        $this->getJson('/api/v1/admin/users?status=inactive')
            ->assertOk()
            ->assertJsonPath('items.0.id', (string) $user->id);
    }

    private function paidSubscription(User $user): Subscription
    {
        return Subscription::query()->create([
            'user_id' => $user->id,
            'plan_slug' => 'novus-mensual',
            'status' => 'active',
            'started_at' => '2026-01-10',
            'renews_at' => '2026-02-10',
            'amount' => 4.99,
            'currency' => 'USD',
        ]);
    }

    private function admin(): User
    {
        return User::query()->where('email', 'admin@novuspos.com')->firstOrFail();
    }
}
