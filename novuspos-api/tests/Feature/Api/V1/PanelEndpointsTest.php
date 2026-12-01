<?php

namespace Tests\Feature\Api\V1;

use App\Models\User;
use App\Services\Admin\AdminPaymentService;
use Database\Seeders\PaymentMethodSeeder;
use Database\Seeders\PlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PanelEndpointsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(PlanSeeder::class);
        $this->seed(PaymentMethodSeeder::class);
    }

    public function test_it_lists_active_plans(): void
    {
        $response = $this->getJson('/api/v1/billing/plans');

        $response->assertOk()
            ->assertJsonPath('plans.0.id', 'novus-mensual')
            ->assertJsonPath('plans.1.id', 'novus-anual');
    }

    public function test_it_lists_active_payment_methods(): void
    {
        $response = $this->getJson('/api/v1/billing/payment-methods');

        $response->assertOk()
            ->assertJsonCount(2)
            ->assertJsonPath('0.id', 'mobile');
    }

    public function test_it_returns_dashboard_overview_for_authenticated_user(): void
    {
        Sanctum::actingAs(User::factory()->create(['organization_name' => 'Mi Negocio']));

        $response = $this->getJson('/api/v1/panel/overview');

        $response->assertOk()
            ->assertJsonPath('organizationName', 'Mi Negocio')
            ->assertJsonPath('planName', 'Plan de prueba')
            ->assertJsonStructure(['subscriptionStatus', 'dueAt', 'activationKey', 'activationKeyRenewsAt', 'lastBackupAt']);
    }

    public function test_activation_key_is_secure_unique_stable_and_rotates_after_renewal(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $firstOverview = $this->getJson('/api/v1/panel/overview')->assertOk();
        $firstKey = $firstOverview->json('activationKey');
        $this->assertMatchesRegularExpression('/\ANVUS-(?:[A-F0-9]{4}-){7}[A-F0-9]{4}\z/', $firstKey);

        $subscription = $user->subscriptions()->latest()->firstOrFail();
        $this->assertNotSame($firstKey, $subscription->activation_key);
        $this->assertSame($firstKey, Crypt::decryptString($subscription->activation_key));
        $this->assertSame(hash('sha256', $firstKey), $subscription->activation_key_hash);
        $this->assertSame($firstKey, $this->getJson('/api/v1/panel/overview')->assertOk()->json('activationKey'));

        Sanctum::actingAs(User::factory()->create());
        $otherKey = $this->getJson('/api/v1/panel/overview')->assertOk()->json('activationKey');
        $this->assertNotSame($firstKey, $otherKey);

        Sanctum::actingAs($user);
        $payment = $this->postJson('/api/v1/billing/payments', [
            'subscriptionId' => (string) $subscription->id,
            'planId' => 'novus-mensual',
            'method' => 'mobile',
            'reference' => '12345678',
            'paidAt' => now()->toDateString(),
            'bank' => 'Banco de Venezuela',
        ])->assertCreated();

        app(AdminPaymentService::class)->review((string) $payment->json('id'), true);

        $renewedKey = $this->getJson('/api/v1/panel/overview')->assertOk()->json('activationKey');
        $this->assertMatchesRegularExpression('/\ANVUS-(?:[A-F0-9]{4}-){7}[A-F0-9]{4}\z/', $renewedKey);
        $this->assertNotSame($firstKey, $renewedKey);
    }

    public function test_it_returns_subscription_overview_and_can_submit_payment(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $overview = $this->getJson('/api/v1/billing/subscription');
        $overview->assertOk()->assertJsonStructure(['plans', 'subscription', 'payments']);

        $subscriptionId = $overview->json('subscription.id');

        $submit = $this->postJson('/api/v1/billing/payments', [
            'subscriptionId' => $subscriptionId,
            'planId' => 'novus-mensual',
            'method' => 'mobile',
            'reference' => '123456',
            'paidAt' => '2026-11-27',
            'bank' => 'Banco de Venezuela',
        ]);

        $submit->assertCreated()
            ->assertJsonPath('status', 'pending_review')
            ->assertJsonPath('planId', 'novus-mensual');
    }

    public function test_it_groups_split_payments_and_reviews_them_as_one_subscription_payment(): void
    {
        Cache::put('exchange-rate:bcv', [
            'rate' => 100,
            'currency' => 'USD',
            'date' => now()->toDateString(),
            'source' => 'BCV',
        ], now()->addHours(6));
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $subscriptionId = $this->getJson('/api/v1/billing/subscription')->json('subscription.id');
        $proof = 'data:image/png;base64,'.base64_encode('proof');

        $response = $this->postJson('/api/v1/billing/payments', [
            'subscriptionId' => $subscriptionId,
            'planId' => 'novus-mensual',
            'method' => 'mobile',
            'reference' => '12345678',
            'paidAt' => now()->toDateString(),
            'bank' => '0102 - Banco de Venezuela',
            'exchangeRate' => 100,
            'amountBsTotal' => 499,
            'parts' => [
                [
                    'reference' => '12345678',
                    'paidAt' => now()->toDateString(),
                    'bankCode' => '0102',
                    'bankName' => 'Banco de Venezuela',
                    'amountBs' => 249.5,
                    'proofName' => 'parte-1.png',
                    'proofDataUrl' => $proof,
                ],
                [
                    'reference' => '87654321',
                    'paidAt' => now()->toDateString(),
                    'bankCode' => '0134',
                    'bankName' => 'Banesco',
                    'amountBs' => 249.5,
                    'proofName' => 'parte-2.png',
                    'proofDataUrl' => $proof,
                ],
            ],
        ]);

        $response->assertCreated()
            ->assertJsonPath('amountBsTotal', 499)
            ->assertJsonCount(2, 'parts');
        $this->assertDatabaseCount('payments', 1);
        $this->assertDatabaseCount('payment_parts', 2);

        $adminPayments = app(AdminPaymentService::class);
        $this->assertCount(2, $adminPayments->list([])['items'][0]['parts']);
        $adminPayments->review((string) $response->json('id'), true);

        $this->assertDatabaseHas('subscriptions', [
            'id' => $subscriptionId,
            'status' => 'active',
        ]);
        $this->assertDatabaseCount('payments', 1);
    }

    public function test_it_rejects_split_payments_when_partial_sum_does_not_match_plan_total(): void
    {
        Cache::put('exchange-rate:bcv', [
            'rate' => 100,
            'currency' => 'USD',
            'date' => now()->toDateString(),
        ], now()->addHours(6));
        Sanctum::actingAs(User::factory()->create());
        $subscriptionId = $this->getJson('/api/v1/billing/subscription')->json('subscription.id');
        $proof = 'data:image/png;base64,'.base64_encode('proof');

        $this->postJson('/api/v1/billing/payments', [
            'subscriptionId' => $subscriptionId,
            'planId' => 'novus-mensual',
            'method' => 'mobile',
            'exchangeRate' => 100,
            'amountBsTotal' => 498,
            'parts' => [
                [
                    'reference' => '12345678',
                    'paidAt' => now()->toDateString(),
                    'bankCode' => '0102',
                    'bankName' => 'Banco de Venezuela',
                    'amountBs' => 498,
                    'proofName' => 'parte.png',
                    'proofDataUrl' => $proof,
                ],
            ],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('amountBsTotal');

        $this->assertDatabaseCount('payments', 0);
        $this->assertDatabaseCount('payment_parts', 0);
    }

    public function test_it_rejects_a_client_exchange_rate_that_is_not_the_current_rate(): void
    {
        Cache::put('exchange-rate:bcv', [
            'rate' => 100,
            'currency' => 'USD',
            'date' => now()->toDateString(),
        ], now()->addHours(6));
        Sanctum::actingAs(User::factory()->create());
        $subscriptionId = $this->getJson('/api/v1/billing/subscription')->json('subscription.id');
        $proof = 'data:image/png;base64,'.base64_encode('proof');

        $this->postJson('/api/v1/billing/payments', [
            'subscriptionId' => $subscriptionId,
            'planId' => 'novus-mensual',
            'method' => 'mobile',
            'exchangeRate' => 99,
            'amountBsTotal' => 494.01,
            'parts' => [
                [
                    'reference' => '12345678',
                    'paidAt' => now()->toDateString(),
                    'bankCode' => '0102',
                    'bankName' => 'Banco de Venezuela',
                    'amountBs' => 494.01,
                    'proofName' => 'parte.png',
                    'proofDataUrl' => $proof,
                ],
            ],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('exchangeRate');

        $this->assertDatabaseCount('payments', 0);
        $this->assertDatabaseCount('payment_parts', 0);
    }

    public function test_it_stores_and_returns_latest_backup(): void
    {
        Storage::fake('local');
        Sanctum::actingAs(User::factory()->create());

        $file = UploadedFile::fake()->create('backup.sqlite', 100, 'application/octet-stream');

        $store = $this->post('/api/v1/backups', [
            'database' => $file,
            'created_at' => '2026-11-27T10:00:00Z',
            'sha256' => 'abc123',
            'source' => 'novuspos-desktop',
        ]);

        $store->assertCreated()->assertJsonPath('source', 'novuspos-desktop');

        $latest = $this->getJson('/api/v1/backups/latest');
        $latest->assertOk()->assertJsonPath('id', $store->json('id'));
    }

    public function test_it_submits_support_ticket(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $response = $this->postJson('/api/v1/support/tickets', [
            'email' => 'test@example.com',
            'topic' => 'ventas',
            'subject' => 'Ayuda',
            'description' => 'Necesito ayuda con ventas.',
            'source' => 'web',
        ]);

        $response->assertCreated()
            ->assertJsonStructure(['id', 'reference', 'message']);
    }
}
