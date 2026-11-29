<?php

namespace Tests\Feature\Api\V1;

use App\Events\AdminActivityNotificationCreated;
use App\Models\AdminActivityNotification;
use App\Models\User;
use App\Support\AdminNotificationActions;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Event;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminActivityNotificationsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
        $this->seed(PlanSeeder::class);
    }

    public function test_registering_a_user_notifies_the_super_admin_in_real_time(): void
    {
        Event::fake([AdminActivityNotificationCreated::class]);

        $this->postJson('/api/v1/auth/register', [
            'name' => 'Comercio Nuevo',
            'organization_name' => 'Comercio Nuevo C.A.',
            'email' => 'nuevo@example.com',
            'password' => 'NovusPOS123*',
        ])->assertCreated();

        $this->assertDatabaseHas('admin_activity_notifications', [
            'action' => AdminNotificationActions::USER_REGISTERED,
            'title' => 'Nuevo usuario: Comercio Nuevo',
        ]);

        Event::assertDispatched(AdminActivityNotificationCreated::class, function (AdminActivityNotificationCreated $event): bool {
            return $event->broadcastOn()[0]?->name === 'private-admin-notifications'
                && $event->broadcastAs() === 'admin.notification.created';
        });
    }

    public function test_reporting_a_subscription_payment_notifies_the_super_admin(): void
    {
        Event::fake([AdminActivityNotificationCreated::class]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $subscriptionId = $this->getJson('/api/v1/billing/subscription')->assertOk()->json('subscription.id');
        $this->postJson('/api/v1/billing/payments', [
            'subscriptionId' => $subscriptionId,
            'planId' => 'novus-anual',
            'method' => 'mobile',
            'reference' => 'REF-ADMIN-1',
            'paidAt' => now()->toDateString(),
            'bank' => 'Banesco',
            'proofName' => 'comprobante.jpg',
            'proofDataUrl' => 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA==',
        ])->assertCreated();

        $this->assertDatabaseHas('admin_activity_notifications', [
            'action' => AdminNotificationActions::SUBSCRIPTION_PAID,
            'actor_user_id' => $user->id,
        ]);

        Event::assertDispatched(AdminActivityNotificationCreated::class);
    }

    public function test_disabling_an_action_stops_its_notifications(): void
    {
        $admin = $this->admin();
        Sanctum::actingAs($admin);

        $this->putJson('/api/v1/admin/notification-preferences', [
            'actions' => [
                ['action' => AdminNotificationActions::USER_REGISTERED, 'enabled' => false],
                ['action' => AdminNotificationActions::SUBSCRIPTION_PAID, 'enabled' => true],
            ],
        ])->assertOk()
            ->assertJsonPath('actions.0.action', AdminNotificationActions::USER_REGISTERED)
            ->assertJsonPath('actions.0.enabled', false);

        $this->postJson('/api/v1/auth/register', [
            'name' => 'Sin aviso',
            'email' => 'sin-aviso@example.com',
            'password' => 'NovusPOS123*',
        ])->assertCreated();

        $this->assertDatabaseMissing('admin_activity_notifications', [
            'action' => AdminNotificationActions::USER_REGISTERED,
        ]);
    }

    public function test_preferences_expose_every_registered_action(): void
    {
        Sanctum::actingAs($this->admin());

        $response = $this->getJson('/api/v1/admin/notification-preferences')->assertOk();
        $actions = collect($response->json('actions'));

        $this->assertCount(count(AdminNotificationActions::definitions()), $actions);
        $this->assertTrue($actions->every(fn (array $action): bool => $action['enabled'] === true));
        $this->assertTrue($actions->contains(fn (array $action): bool => $action['action'] === AdminNotificationActions::REPORT_RECEIVED));
    }

    public function test_super_admin_can_list_and_mark_activity_notifications_as_read(): void
    {
        AdminActivityNotification::query()->create([
            'action' => AdminNotificationActions::USER_REGISTERED,
            'title' => 'Nuevo usuario: Uno',
            'description' => 'Se registró.',
        ]);
        AdminActivityNotification::query()->create([
            'action' => AdminNotificationActions::SUBSCRIPTION_PAID,
            'title' => 'Pago reportado: Dos',
            'description' => 'Reportó pago.',
        ]);

        Sanctum::actingAs($this->admin());

        $this->getJson('/api/v1/admin/activity-notifications')
            ->assertOk()
            ->assertJsonPath('unreadCount', 2)
            ->assertJsonCount(2, 'items');

        $id = AdminActivityNotification::query()->value('id');
        $this->postJson('/api/v1/admin/activity-notifications/mark-read', ['ids' => [$id]])
            ->assertOk()
            ->assertJsonPath('marked', 1)
            ->assertJsonPath('unreadCount', 1);

        $this->postJson('/api/v1/admin/activity-notifications/mark-read', ['all' => true])
            ->assertOk()
            ->assertJsonPath('unreadCount', 0);
    }

    public function test_submitting_a_support_report_notifies_the_super_admin_in_real_time(): void
    {
        Event::fake([AdminActivityNotificationCreated::class]);

        $user = User::factory()->create([
            'name' => 'Carlos Cliente',
            'email' => 'carlos@example.com',
        ]);
        Sanctum::actingAs($user);

        $this->postJson('/api/v1/support/tickets', [
            'email' => 'carlos@example.com',
            'topic' => 'ventas',
            'subject' => 'No me carga el historial',
            'description' => 'Al abrir ventas el historial queda en blanco.',
            'source' => 'web',
        ])->assertCreated();

        $this->assertDatabaseHas('admin_activity_notifications', [
            'action' => AdminNotificationActions::REPORT_RECEIVED,
            'actor_user_id' => $user->id,
        ]);

        $notification = AdminActivityNotification::query()
            ->where('action', AdminNotificationActions::REPORT_RECEIVED)
            ->firstOrFail();

        $this->assertStringContainsString('Carlos Cliente', $notification->title);
        $this->assertStringContainsString('No me carga el historial', $notification->description);

        Event::assertDispatched(AdminActivityNotificationCreated::class, function (AdminActivityNotificationCreated $event): bool {
            return $event->broadcastOn()[0]?->name === 'private-admin-notifications'
                && $event->broadcastAs() === 'admin.notification.created';
        });
    }

    public function test_disabling_report_received_action_stops_notifications(): void
    {
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/v1/admin/notification-preferences', [
            'actions' => [
                ['action' => AdminNotificationActions::REPORT_RECEIVED, 'enabled' => false],
            ],
        ])->assertOk();

        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/v1/support/tickets', [
            'email' => 'test@example.com',
            'topic' => 'acceso',
            'subject' => 'No puedo entrar',
            'description' => 'Me dice clave incorrecta.',
            'source' => 'web',
        ])->assertCreated();

        $this->assertDatabaseMissing('admin_activity_notifications', [
            'action' => AdminNotificationActions::REPORT_RECEIVED,
        ]);
    }

    public function test_client_cannot_access_admin_activity_notifications(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/v1/admin/activity-notifications')->assertForbidden();
        $this->getJson('/api/v1/admin/notification-preferences')->assertForbidden();
    }

    public function test_admin_channel_only_allows_super_admin(): void
    {
        $callback = Broadcast::getChannels()->get('admin-notifications');
        $handler = is_array($callback) ? ($callback['callback'] ?? null) : $callback;

        $this->assertIsCallable($handler);
        $this->assertTrue($handler($this->admin()));
        $this->assertFalse($handler(User::factory()->create()));
    }

    private function admin(): User
    {
        return User::query()->where('email', 'admin@novuspos.com')->firstOrFail();
    }
}
