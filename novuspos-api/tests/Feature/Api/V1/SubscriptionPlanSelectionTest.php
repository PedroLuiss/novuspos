<?php

namespace Tests\Feature\Api\V1;

use App\Models\AdminSetting;
use App\Models\Subscription;
use App\Models\User;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SubscriptionPlanSelectionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
        $this->seed(PlanSeeder::class);
    }

    public function test_registration_starts_the_configured_trial_for_new_users_only(): void
    {
        $this->travelTo(now()->startOfDay());
        $setting = AdminSetting::query()->create([
            'company_name' => 'NovusPOS',
            'contact_email' => 'admin@example.com',
            'login_path' => '/acceso-maestro',
            'trial_days' => 12,
        ]);

        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Comercio con prueba',
            'organization_name' => 'Comercio Nuevo',
            'email' => 'trial@example.com',
            'password' => 'NovusPOS123*',
        ])->assertCreated();

        $subscription = Subscription::query()
            ->where('user_id', $response->json('user.id'))
            ->firstOrFail();

        $this->assertSame('active', $subscription->status);
        $this->assertSame(now()->addDays(12)->toDateString(), $subscription->renews_at->toDateString());

        $setting->update(['trial_days' => 0]);
        $this->assertSame(now()->addDays(12)->toDateString(), $subscription->fresh()->renews_at->toDateString());
    }

    public function test_zero_trial_requires_payment_before_the_activation_key_is_issued(): void
    {
        $this->travelTo(now()->startOfDay());
        AdminSetting::query()->create([
            'company_name' => 'NovusPOS',
            'contact_email' => 'admin@example.com',
            'login_path' => '/acceso-maestro',
            'trial_days' => 0,
        ]);

        $registration = $this->postJson('/api/v1/auth/register', [
            'name' => 'Comercio sin prueba',
            'organization_name' => 'Comercio Nuevo',
            'email' => 'no-trial@example.com',
            'password' => 'NovusPOS123*',
        ])->assertCreated();
        $user = User::query()->findOrFail($registration->json('user.id'));
        $user->forceFill(['email_verified_at' => now()])->save();
        $subscription = Subscription::query()->where('user_id', $user->id)->firstOrFail();

        $this->assertSame('expired', $subscription->status);
        Sanctum::actingAs($user);
        $this->getJson('/api/v1/billing/subscription')
            ->assertOk()
            ->assertJsonPath('subscription.status', 'expired')
            ->assertJsonPath('subscription.isTrial', false);
        $this->getJson('/api/v1/panel/overview')->assertOk()->assertJsonPath('activationKey', null);

        $paymentResponse = $this->postJson('/api/v1/billing/payments', $this->paymentPayload($subscription->id, 'novus-anual', '100008'))
            ->assertCreated()
            ->assertJsonStructure(['activationKey']);
        $provisionalKey = $paymentResponse->json('activationKey');
        $payment = $paymentResponse->json('id');

        $admin = User::factory()->create();
        $admin->assignRole('super-admin');
        Sanctum::actingAs($admin);
        $this->patchJson("/api/v1/admin/payments/{$payment}/review", ['approved' => true])
            ->assertOk()
            ->assertJsonPath('status', 'approved');

        $renewedSubscription = $subscription->fresh();
        $this->assertSame('active', $renewedSubscription->status);
        $this->assertSame(now()->addYear()->toDateString(), $renewedSubscription->renews_at->toDateString());

        Sanctum::actingAs($user);
        $dashboard = $this->getJson('/api/v1/panel/overview')->assertOk();
        $this->assertSame('active', $dashboard->json('subscriptionStatus'));
        $this->assertNotEmpty($dashboard->json('activationKey'));
        $this->assertNotSame($provisionalKey, $dashboard->json('activationKey'));
    }

    public function test_registration_uses_zero_trial_days_saved_through_admin_settings_api(): void
    {
        $this->travelTo(now()->startOfDay());
        $admin = User::query()->where('email', 'admin@novuspos.com')->firstOrFail();
        Sanctum::actingAs($admin);

        $this->putJson('/api/v1/admin/settings', [
            'companyName' => 'NovusPOS',
            'contactEmail' => 'admin@example.com',
            'phone' => '',
            'address' => '',
            'loginPath' => '/acceso-maestro',
            'trialDays' => 0,
        ])->assertOk()->assertJsonPath('trialDays', 0);

        $registration = $this->postJson('/api/v1/auth/register', [
            'name' => 'Comercio sin días gratuitos',
            'organization_name' => 'Comercio Nuevo',
            'email' => 'zero-days@example.com',
            'password' => 'NovusPOS123*',
        ])->assertCreated();

        $user = User::query()->findOrFail($registration->json('user.id'));
        $subscription = Subscription::query()->where('user_id', $user->id)->firstOrFail();

        $this->assertSame('expired', $subscription->status);
        $this->assertSame(now()->toDateString(), $subscription->renews_at->toDateString());
        Sanctum::actingAs($user);
        $this->getJson('/api/v1/billing/subscription')
            ->assertOk()
            ->assertJsonPath('subscription.status', 'expired')
            ->assertJsonPath('subscription.isTrial', false);
        $this->getJson('/api/v1/panel/overview')->assertOk()->assertJsonPath('activationKey', null);
    }

    public function test_trial_user_can_choose_and_pay_any_plan(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $overview = $this->getJson('/api/v1/billing/subscription')->assertOk();

        $overview->assertJsonPath('subscription.status', 'active')
            ->assertJsonPath('subscription.isTrial', true)
            ->assertJsonPath('subscription.planId', 'novus-mensual');
        $this->getJson('/api/v1/panel/overview')
            ->assertOk()
            ->assertJsonPath('planName', 'Plan de prueba');

        $response = $this->postJson('/api/v1/billing/payments', $this->paymentPayload($overview->json('subscription.id'), 'novus-anual', '100001'));

        $response->assertCreated()
            ->assertJsonPath('status', 'pending_review')
            ->assertJsonStructure(['activationKey']);
        $provisionalKey = $response->json('activationKey');
        $this->assertNotEmpty($provisionalKey);
        $this->getJson('/api/v1/billing/subscription')
            ->assertOk()
            ->assertJsonPath('subscription.status', 'pending_review')
            ->assertJsonPath('subscription.activationKey', $provisionalKey);
        $this->getJson('/api/v1/panel/overview')
            ->assertOk()
            ->assertJsonPath('subscriptionStatus', 'pending_review')
            ->assertJsonPath('dueAt', null)
            ->assertJsonPath('activationKey', $provisionalKey);
        $this->assertDatabaseHas('payments', [
            'user_id' => $user->id,
            'plan_slug' => 'novus-anual',
            'status' => 'pending_review',
        ]);
    }

    public function test_rejected_payment_removes_provisional_key_from_desktop_overview(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $subscriptionId = $this->getJson('/api/v1/billing/subscription')->assertOk()->json('subscription.id');
        $payment = $this->postJson('/api/v1/billing/payments', $this->paymentPayload($subscriptionId, 'novus-anual', '100009'))
            ->assertCreated()
            ->assertJsonStructure(['activationKey'])
            ->json('id');

        Sanctum::actingAs(User::query()->where('email', 'admin@novuspos.com')->firstOrFail());
        $this->patchJson("/api/v1/admin/payments/{$payment}/review", ['approved' => false])
            ->assertOk()
            ->assertJsonPath('status', 'rejected');

        Sanctum::actingAs($user);
        $this->getJson('/api/v1/panel/overview')
            ->assertOk()
            ->assertJsonPath('subscriptionStatus', 'inactive')
            ->assertJsonPath('activationKey', null);
    }

    public function test_other_plans_are_blocked_while_payment_is_under_review(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $overview = $this->getJson('/api/v1/billing/subscription')->assertOk();
        $subscriptionId = $overview->json('subscription.id');

        $this->postJson('/api/v1/billing/payments', $this->paymentPayload($subscriptionId, 'novus-anual', '100002'))
            ->assertCreated();

        $this->getJson('/api/v1/billing/subscription')
            ->assertOk()
            ->assertJsonPath('subscription.status', 'pending_review')
            ->assertJsonPath('subscription.isTrial', false);

        $this->postJson('/api/v1/billing/payments', $this->paymentPayload($subscriptionId, 'novus-mensual', '100003'))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['planId']);
    }

    public function test_active_subscription_with_past_due_date_is_reported_as_expired_and_unpaid(): void
    {
        $this->travelTo(now()->startOfDay());
        $user = User::factory()->create();
        Subscription::query()->create([
            'user_id' => $user->id,
            'plan_slug' => 'novus-mensual',
            'status' => 'active',
            'started_at' => now()->subMonth()->toDateString(),
            'renews_at' => now()->subDay()->toDateString(),
            'amount' => 4.99,
            'currency' => 'USD',
        ]);
        Sanctum::actingAs($user);

        $this->getJson('/api/v1/billing/subscription')
            ->assertOk()
            ->assertJsonPath('subscription.status', 'expired')
            ->assertJsonPath('subscription.isTrial', false);
        $this->getJson('/api/v1/panel/overview')
            ->assertOk()
            ->assertJsonPath('subscriptionStatus', 'inactive')
            ->assertJsonPath('planName', 'Sin plan')
            ->assertJsonPath('activationKey', null);
    }

    public function test_user_cannot_review_their_own_payment(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $subscriptionId = $this->getJson('/api/v1/billing/subscription')->assertOk()->json('subscription.id');
        $payment = $this->postJson('/api/v1/billing/payments', $this->paymentPayload($subscriptionId, 'novus-anual', '100007'))
            ->assertCreated()
            ->json('id');

        $this->patchJson("/api/v1/billing/payments/{$payment}/review", ['approved' => true])
            ->assertNotFound();

        $this->assertDatabaseHas('payments', [
            'id' => $payment,
            'status' => 'pending_review',
        ]);
    }

    public function test_after_approval_only_current_plan_can_be_renewed_until_expiry(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $overview = $this->getJson('/api/v1/billing/subscription')->assertOk();
        $subscriptionId = $overview->json('subscription.id');

        $payment = $this->postJson('/api/v1/billing/payments', $this->paymentPayload($subscriptionId, 'novus-anual', '100004'))
            ->assertCreated()
            ->json('id');

        // Solo el super admin evalúa y aprueba el comprobante.
        $admin = User::query()->where('email', 'admin@novuspos.com')->firstOrFail();
        Sanctum::actingAs($admin);
        $this->patchJson("/api/v1/admin/payments/{$payment}/review", ['approved' => true, 'note' => 'Transferencia verificada'])
            ->assertOk()
            ->assertJsonPath('status', 'approved');
        Sanctum::actingAs($user);

        $this->getJson('/api/v1/billing/subscription')
            ->assertOk()
            ->assertJsonPath('subscription.planId', 'novus-anual')
            ->assertJsonPath('subscription.status', 'active')
            ->assertJsonPath('subscription.isTrial', false);

        // Ni siquiera el plan vigente se puede volver a pagar mientras siga activo.
        $this->postJson('/api/v1/billing/payments', $this->paymentPayload($subscriptionId, 'novus-anual', '100005'))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['planId']);

        Subscription::query()->where('user_id', $user->id)->update([
            'renews_at' => now()->subDay()->toDateString(),
        ]);

        $this->getJson('/api/v1/billing/subscription')
            ->assertOk()
            ->assertJsonPath('subscription.isTrial', false);

        $this->postJson('/api/v1/billing/payments', $this->paymentPayload($subscriptionId, 'novus-mensual', '100006'))
            ->assertCreated();

        $this->assertDatabaseHas('payments', [
            'user_id' => $user->id,
            'plan_slug' => 'novus-mensual',
            'status' => 'pending_review',
        ]);
    }

    public function test_when_plan_price_changes_active_subscription_amount_is_preserved_and_renewals_use_new_price(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('super-admin');

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // User gets created with default monthly plan (amount = 4.99)
        $overview = $this->getJson('/api/v1/billing/subscription')->assertOk();
        $subscriptionId = $overview->json('subscription.id');
        $this->assertEquals(4.99, $overview->json('subscription.amount'));

        // Admin updates the monthly plan price from 4.99 to 15.00
        Sanctum::actingAs($admin);
        $this->putJson('/api/v1/admin/plans', [
            'plans' => [
                [
                    'id' => 'novus-mensual',
                    'name' => 'NovusPOS Mensual',
                    'description' => 'Actualizado',
                    'price' => 15.00,
                    'currency' => 'USD',
                    'interval' => 'month',
                    'features' => ['Ventas'],
                    'highlighted' => true,
                    'active' => true,
                ],
                [
                    'id' => 'novus-anual',
                    'name' => 'NovusPOS Anual',
                    'description' => 'Anual',
                    'price' => 59.99,
                    'currency' => 'USD',
                    'interval' => 'year',
                    'features' => ['Ventas'],
                    'highlighted' => false,
                    'active' => true,
                ],
            ],
        ])->assertOk();

        // While active, user's current subscription amount remains 4.99 (historical amount preserved)
        Sanctum::actingAs($user);
        $checkActive = $this->getJson('/api/v1/billing/subscription')->assertOk();
        $this->assertEquals(4.99, $checkActive->json('subscription.amount'));

        // When subscription expires and user submits renewal payment, payment uses the new price (15.00)
        Subscription::query()->where('id', $subscriptionId)->update([
            'status' => 'expired',
            'renews_at' => now()->subDay()->toDateString(),
        ]);

        $paymentRes = $this->postJson('/api/v1/billing/payments', $this->paymentPayload($subscriptionId, 'novus-mensual', '200001'))
            ->assertCreated();

        $this->assertEquals(15.00, $paymentRes->json('amount'));
        $paymentId = $paymentRes->json('id');

        // Admin approves the renewal payment: subscription renewed with the new price 15.00
        Sanctum::actingAs($admin);
        $reviewRes = $this->patchJson("/api/v1/admin/payments/{$paymentId}/review", [
            'approved' => true,
        ])->assertOk();

        $this->assertDatabaseHas('subscriptions', [
            'id' => $subscriptionId,
            'status' => 'active',
            'amount' => '15.00',
        ]);
    }

    /**
     * @return array<string, string>
     */
    private function paymentPayload(string $subscriptionId, string $planId, string $reference): array
    {
        return [
            'subscriptionId' => $subscriptionId,
            'planId' => $planId,
            'method' => 'mobile',
            'reference' => $reference,
            'paidAt' => now()->toDateString(),
            'bank' => 'Banesco',
            'proofName' => 'comprobante.jpg',
            'proofDataUrl' => 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA==',
        ];
    }
}
