<?php

namespace Tests\Feature\Api\V1;

use App\Models\AdminSetting;
use App\Models\Payment;
use App\Models\User;
use Database\Seeders\PaymentMethodSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class AdminPanelTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
        $this->seed(PlanSeeder::class);
        $this->seed(PaymentMethodSeeder::class);
        $this->admin = User::query()->where('email', 'admin@novuspos.com')->firstOrFail();
    }

    #[Test]
    public function super_admin_can_login(): void
    {
        $response = $this->postJson('/api/v1/admin/login', [
            'email' => 'admin@novuspos.com',
            'password' => 'NovusPOS123*',
        ]);

        $response->assertOk()
            ->assertJsonStructure(['email', 'name', 'token']);
    }

    #[Test]
    public function admin_endpoints_require_super_admin_role(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->getJson('/api/v1/admin/overview')->assertForbidden();
    }

    #[Test]
    public function super_admin_can_filter_users_by_email_verification_state(): void
    {
        Sanctum::actingAs($this->admin);

        $verified = User::factory()->create(['email' => 'verified@example.com']);
        $unverified = User::factory()->unverified()->create(['email' => 'unverified@example.com']);

        $this->getJson('/api/v1/admin/users?verification=verified')
            ->assertOk()
            ->assertJsonPath('items.0.id', (string) $verified->id)
            ->assertJsonPath('items.0.emailVerifiedAt', fn ($value) => $value !== null);

        $this->getJson('/api/v1/admin/users?verification=unverified')
            ->assertOk()
            ->assertJsonPath('items.0.id', (string) $unverified->id)
            ->assertJsonPath('items.0.emailVerifiedAt', null);
    }

    #[Test]
    public function changing_a_users_email_clears_its_verified_state(): void
    {
        Sanctum::actingAs($this->admin);
        $user = User::factory()->create(['email' => 'before@example.com']);

        $this->patchJson("/api/v1/admin/users/{$user->id}", [
            'email' => 'after@example.com',
        ])->assertOk()
            ->assertJsonPath('email', 'after@example.com')
            ->assertJsonPath('emailVerifiedAt', null);

        $this->assertNull($user->fresh()->email_verified_at);
    }

    #[Test]
    public function super_admin_can_access_overview_and_lists(): void
    {
        Sanctum::actingAs($this->admin);

        $this->getJson('/api/v1/admin/overview')->assertOk()
            ->assertJsonStructure(['totalUsers', 'unpaidUsers', 'pendingPayments', 'approvedPayments', 'revenueUsd', 'openReports', 'planSales', 'recentPayments']);

        $this->getJson('/api/v1/admin/payments')->assertOk()
            ->assertJsonStructure(['items', 'total', 'page', 'pageSize', 'summary']);

        $this->getJson('/api/v1/admin/users')->assertOk()
            ->assertJsonStructure(['items', 'total', 'page', 'pageSize', 'summary']);

        $this->getJson('/api/v1/admin/users/options')->assertOk();

        $this->getJson('/api/v1/admin/reports')->assertOk()
            ->assertJsonStructure(['items', 'total', 'page', 'pageSize', 'summary']);

        $this->getJson('/api/v1/admin/notifications')->assertOk()
            ->assertJsonStructure(['items', 'total', 'page', 'pageSize']);

        $this->getJson('/api/v1/admin/emails')->assertOk()
            ->assertJsonStructure(['items', 'total', 'page', 'pageSize']);

        $this->getJson('/api/v1/admin/settings')->assertOk()
            ->assertJsonStructure(['companyName', 'contactEmail', 'phone', 'address', 'loginPath', 'trialDays'])
            ->assertJsonPath('trialDays', 30);

        $this->getJson('/api/v1/admin/landing')->assertOk();

        $this->getJson('/api/v1/admin/plans')->assertOk();
    }

    #[Test]
    public function super_admin_can_create_notification_and_email(): void
    {
        Sanctum::actingAs($this->admin);

        $notif = $this->postJson('/api/v1/admin/notifications', [
            'title' => 'Test',
            'description' => 'Desc',
            'link' => '/panel',
            'icon' => 'campaign',
            'type' => 'info',
            'audience' => 'all',
            'audienceLabel' => 'Todos los usuarios',
        ]);

        $notif->assertCreated()->assertJsonPath('title', 'Test');

        $email = $this->postJson('/api/v1/admin/emails', [
            'subject' => 'Hola',
            'body' => '<p>Hola</p>',
            'bodyText' => 'Hola',
            'audience' => 'all',
            'audienceLabel' => 'Todos los usuarios',
        ]);

        $email->assertCreated()->assertJsonPath('subject', 'Hola');
    }

    #[Test]
    public function super_admin_can_save_settings_landing_plans_and_payment_methods(): void
    {
        Sanctum::actingAs($this->admin);

        $this->putJson('/api/v1/admin/settings', [
            'companyName' => 'NovusPOS',
            'contactEmail' => 'a@b.com',
            'phone' => '123',
            'address' => 'Dir',
            'loginPath' => '/acceso-maestro',
            'trialDays' => 0,
        ])->assertOk()
            ->assertJsonPath('companyName', 'NovusPOS')
            ->assertJsonPath('trialDays', 0);

        $this->getJson('/api/v1/admin/settings')->assertOk()
            ->assertJsonPath('trialDays', 0);

        $this->putJson('/api/v1/admin/settings', [
            'companyName' => 'NovusPOS',
            'contactEmail' => 'a@b.com',
            'phone' => '123',
            'address' => 'Dir',
            'loginPath' => '/acceso-maestro',
        ])->assertOk()->assertJsonPath('trialDays', 0);

        $this->putJson('/api/v1/admin/landing', [
            'config' => ['theme' => ['primary' => '#000000']],
        ])->assertOk();

        $this->putJson('/api/v1/admin/plans', [
            'plans' => [
                [
                    'id' => 'test-plan',
                    'name' => 'Test Plan',
                    'description' => 'Desc',
                    'price' => 9.99,
                    'currency' => 'USD',
                    'interval' => 'month',
                    'features' => ['A'],
                    'highlighted' => false,
                    'active' => true,
                ],
            ],
        ])->assertOk()->assertJsonCount(1);

        $this->putJson('/api/v1/admin/payment-methods', [
            'methods' => [
                [
                    'id' => 'bank',
                    'label' => 'Banco',
                    'description' => 'Desc',
                    'icon' => 'account_balance',
                    'active' => true,
                    'rows' => [['label' => 'Cuenta', 'value' => '123', 'mono' => true]],
                ],
            ],
        ])->assertOk()->assertJsonCount(1);
    }

    #[Test]
    public function super_admin_trial_days_must_be_between_zero_and_3650(): void
    {
        Sanctum::actingAs($this->admin);

        $this->putJson('/api/v1/admin/settings', [
            'companyName' => 'NovusPOS',
            'contactEmail' => 'a@b.com',
            'phone' => '123',
            'address' => 'Dir',
            'loginPath' => '/acceso-maestro',
            'trialDays' => -1,
        ])->assertUnprocessable()->assertJsonValidationErrors(['trialDays']);
    }

    #[Test]
    public function super_admin_can_update_profile_and_password_with_rules(): void
    {
        Sanctum::actingAs($this->admin);

        $this->getJson('/api/v1/admin/profile')
            ->assertOk()
            ->assertJsonPath('email', 'admin@novuspos.com');

        $this->putJson('/api/v1/admin/profile', [
            'name' => 'Admin Nuevo',
            'email' => 'admin2@novuspos.com',
        ])->assertOk()
            ->assertJsonPath('name', 'Admin Nuevo')
            ->assertJsonPath('email', 'admin2@novuspos.com');

        $this->putJson('/api/v1/admin/profile/password', [
            'password' => 'Abc@1234',
            'passwordConfirmation' => 'Abc@1234',
        ])->assertOk()
            ->assertJsonPath('message', 'Contraseña actualizada correctamente.');

        $this->putJson('/api/v1/admin/profile/password', [
            'password' => 'short1!',
            'passwordConfirmation' => 'short1!',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);

        $this->putJson('/api/v1/admin/profile/password', [
            'password' => 'ThisPasswordIsWayTooLong!',
            'passwordConfirmation' => 'ThisPasswordIsWayTooLong!',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);
    }

    #[Test]
    public function super_admin_can_create_user_and_manage_subscription(): void
    {
        Sanctum::actingAs($this->admin);

        $response = $this->postJson('/api/v1/admin/users', [
            'name' => 'Cliente Amigo',
            'email' => 'amigo@novuspos.com',
            'password' => 'Secreto123!',
            'businessName' => 'Comercio Amigo',
            'businessType' => 'Bodega',
        ]);

        $response->assertCreated()
            ->assertJsonPath('email', 'amigo@novuspos.com')
            ->assertJsonPath('businessName', 'Comercio Amigo');

        $userId = $response->json('id');
        $this->assertDatabaseHas('users', ['email' => 'amigo@novuspos.com']);

        $this->patchJson("/api/v1/admin/users/{$userId}/subscription", [
            'planId' => 'novus-mensual',
            'active' => true,
        ])->assertOk()
            ->assertJsonPath('subscriptionStatus', 'active')
            ->assertJsonPath('planId', 'novus-mensual');

        // Test updating user info and password
        $this->patchJson("/api/v1/admin/users/{$userId}", [
            'name' => 'Cliente Amigo Editado',
            'businessName' => 'Comercio Amigo Pro',
            'password' => 'NuevoPassword123!',
        ])->assertOk()
            ->assertJsonPath('name', 'Cliente Amigo Editado')
            ->assertJsonPath('businessName', 'Comercio Amigo Pro');

        // Test deleting user
        $this->deleteJson("/api/v1/admin/users/{$userId}")
            ->assertOk()
            ->assertJsonPath('deleted', true);

        $this->assertDatabaseMissing('users', ['id' => $userId]);
    }

    #[Test]
    public function user_directory_distinguishes_trial_without_payment_from_no_plan_and_paid_plan(): void
    {
        Sanctum::actingAs($this->admin);
        $settings = AdminSetting::query()->create([
            'company_name' => 'NovusPOS',
            'contact_email' => 'soporte@novuspos.com',
            'trial_days' => 14,
        ]);

        $trialUser = User::factory()->create(['email' => 'prueba@novuspos.com']);
        $trialUser->subscriptions()->create([
            'plan_slug' => 'novus-mensual',
            'status' => 'active',
            'started_at' => now()->toDateString(),
            'renews_at' => now()->addDays(14)->toDateString(),
            'amount' => 4.99,
            'currency' => 'USD',
        ]);

        $settings->update(['trial_days' => 0]);
        $noPlanUser = User::factory()->create(['email' => 'sinplan@novuspos.com']);
        $noPlanUser->subscriptions()->create([
            'plan_slug' => 'novus-mensual',
            'status' => 'expired',
            'started_at' => now()->toDateString(),
            'renews_at' => now()->toDateString(),
            'amount' => 4.99,
            'currency' => 'USD',
        ]);

        $paidUser = User::factory()->create(['email' => 'pagado@novuspos.com']);
        $paidSubscription = $paidUser->subscriptions()->create([
            'plan_slug' => 'novus-mensual',
            'status' => 'active',
            'started_at' => now()->toDateString(),
            'renews_at' => now()->addMonth()->toDateString(),
            'amount' => 4.99,
            'currency' => 'USD',
        ]);
        Payment::query()->create([
            'subscription_id' => $paidSubscription->id,
            'user_id' => $paidUser->id,
            'plan_slug' => 'novus-mensual',
            'reference' => 'PAGO-APROBADO-001',
            'method' => 'transferencia',
            'bank' => 'Banesco',
            'paid_at' => now()->toDateString(),
            'amount' => 4.99,
            'currency' => 'USD',
            'status' => 'approved',
        ]);

        $items = $this->getJson('/api/v1/admin/users')
            ->assertOk()
            ->json('items');

        $usersById = collect($items)->keyBy('id');
        $this->assertSame('Plan de prueba', $usersById[(string) $trialUser->id]['planName']);
        $this->assertSame('Sin plan', $usersById[(string) $noPlanUser->id]['planName']);
        $this->assertSame('NovusPOS Mensual', $usersById[(string) $paidUser->id]['planName']);
    }

    #[Test]
    public function super_admin_can_register_payment_for_user(): void
    {
        Sanctum::actingAs($this->admin);

        $user = User::factory()->create(['email' => 'cliente@novuspos.com']);
        $user->assignRole('client');

        $response = $this->postJson('/api/v1/admin/payments', [
            'userId' => $user->id,
            'planId' => 'novus-mensual',
            'amount' => 4.99,
            'currency' => 'USD',
            'method' => 'transferencia',
            'reference' => 'REF-ADMIN-001',
            'bank' => 'Banesco',
            'paidAt' => now()->toDateString(),
            'status' => 'approved',
            'note' => 'Pago registrado por admin',
        ]);

        $response->assertCreated()
            ->assertJsonPath('status', 'approved')
            ->assertJsonPath('userId', (string) $user->id)
            ->assertJsonPath('planId', 'novus-mensual');

        $this->assertDatabaseHas('payments', [
            'user_id' => $user->id,
            'reference' => 'REF-ADMIN-001',
            'status' => 'approved',
        ]);

        $this->assertDatabaseHas('subscriptions', [
            'user_id' => $user->id,
            'plan_slug' => 'novus-mensual',
            'status' => 'active',
        ]);
    }
}
