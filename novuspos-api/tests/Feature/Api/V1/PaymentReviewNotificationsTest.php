<?php

namespace Tests\Feature\Api\V1;

use App\Events\UserNotificationCreated;
use App\Mail\PaymentReviewNotification;
use App\Models\AdminNotification;
use App\Models\User;
use App\Support\PaymentNotificationTemplates;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PaymentReviewNotificationsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
        $this->seed(PlanSeeder::class);
    }

    public function test_approving_payment_notifies_user_by_push_and_email(): void
    {
        $user = User::factory()->create();
        $paymentId = $this->pendingPayment($user);

        Event::fake([UserNotificationCreated::class]);
        Mail::fake();
        Sanctum::actingAs($this->admin());

        $this->patchJson("/api/v1/admin/payments/{$paymentId}/review", ['approved' => true])
            ->assertOk()
            ->assertJsonPath('status', 'approved');

        $this->assertDatabaseHas('admin_notifications', [
            'audience' => (string) $user->id,
            'title' => 'Tu pago fue aprobado',
            'type' => 'success',
        ]);

        Event::assertDispatched(UserNotificationCreated::class, function (UserNotificationCreated $event) use ($user): bool {
            return $event->broadcastOn()[0]?->name === 'private-notifications.'.$user->id
                && $event->broadcastAs() === 'notification.created';
        });

        Mail::assertSent(PaymentReviewNotification::class, fn (PaymentReviewNotification $mail): bool => $mail->hasTo($user->email)
            && str_contains($mail->subjectLine, 'Pago aprobado'));
    }

    public function test_rejecting_payment_includes_reason_in_push_and_email(): void
    {
        $user = User::factory()->create();
        $paymentId = $this->pendingPayment($user);

        Event::fake([UserNotificationCreated::class]);
        Mail::fake();
        Sanctum::actingAs($this->admin());

        $this->patchJson("/api/v1/admin/payments/{$paymentId}/review", [
            'approved' => false,
            'note' => 'El comprobante no coincide con la transferencia.',
        ])->assertOk()->assertJsonPath('status', 'rejected');

        $notification = AdminNotification::query()->where('audience', (string) $user->id)->firstOrFail();
        $this->assertStringContainsString('El comprobante no coincide con la transferencia.', $notification->description);
        $this->assertSame('warning', $notification->type);

        Mail::assertSent(PaymentReviewNotification::class, function (PaymentReviewNotification $mail): bool {
            return str_contains($mail->subjectLine, 'Pago rechazado')
                && str_contains($mail->emailBody, 'El comprobante no coincide con la transferencia.');
        });
    }

    public function test_disabling_templates_stops_both_channels(): void
    {
        $admin = $this->admin();
        Sanctum::actingAs($admin);

        $templates = $this->getJson('/api/v1/admin/notification-templates')->assertOk()->json('templates');
        $disabled = array_map(static fn (array $item): array => [
            'key' => $item['key'],
            'enabled' => false,
            'pushEnabled' => $item['pushEnabled'],
            'pushTitle' => $item['pushTitle'],
            'pushDescription' => $item['pushDescription'],
            'emailEnabled' => $item['emailEnabled'],
            'emailSubject' => $item['emailSubject'],
            'emailBody' => $item['emailBody'],
        ], $templates);

        $this->putJson('/api/v1/admin/notification-templates', ['templates' => $disabled])
            ->assertOk()
            ->assertJsonPath('templates.0.enabled', false);

        $user = User::factory()->create();
        $paymentId = $this->pendingPayment($user);

        Event::fake([UserNotificationCreated::class]);
        Mail::fake();
        Sanctum::actingAs($admin);
        $this->patchJson("/api/v1/admin/payments/{$paymentId}/review", ['approved' => true])->assertOk();

        $this->assertDatabaseMissing('admin_notifications', ['audience' => (string) $user->id]);
        Event::assertNotDispatched(UserNotificationCreated::class);
        Mail::assertNothingSent();
    }

    public function test_customized_templates_are_used_for_delivery(): void
    {
        Sanctum::actingAs($this->admin());

        $templates = $this->getJson('/api/v1/admin/notification-templates')->assertOk()->json('templates');
        $customized = array_map(static function (array $item): array {
            if ($item['key'] === PaymentNotificationTemplates::PAYMENT_APPROVED) {
                $item['pushTitle'] = 'Aprobado a tu medida';
                $item['emailSubject'] = 'Tu pago está listo';
            }

            return $item;
        }, $templates);

        $this->putJson('/api/v1/admin/notification-templates', ['templates' => $customized])->assertOk();

        $user = User::factory()->create();
        $paymentId = $this->pendingPayment($user);

        Mail::fake();
        Sanctum::actingAs($this->admin());
        $this->patchJson("/api/v1/admin/payments/{$paymentId}/review", ['approved' => true])->assertOk();

        $this->assertDatabaseHas('admin_notifications', [
            'audience' => (string) $user->id,
            'title' => 'Aprobado a tu medida',
        ]);
        Mail::assertSent(PaymentReviewNotification::class, fn (PaymentReviewNotification $mail): bool => $mail->subjectLine === 'Tu pago está listo');
    }

    public function test_only_super_admin_can_manage_templates(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/v1/admin/notification-templates')->assertForbidden();
        $this->putJson('/api/v1/admin/notification-templates', ['templates' => []])->assertForbidden();
    }

    public function test_default_templates_cover_approval_and_rejection(): void
    {
        Sanctum::actingAs($this->admin());

        $this->getJson('/api/v1/admin/notification-templates')
            ->assertOk()
            ->assertJsonPath('templates.0.key', PaymentNotificationTemplates::PAYMENT_APPROVED)
            ->assertJsonPath('templates.1.key', PaymentNotificationTemplates::PAYMENT_REJECTED)
            ->assertJsonPath('templates.0.enabled', true)
            ->assertJsonPath('templates.0.emailEnabled', true);
    }

    public function test_admin_can_re_evaluate_or_update_note_on_reviewed_payment(): void
    {
        $user = User::factory()->create();
        $paymentId = $this->pendingPayment($user);

        Sanctum::actingAs($this->admin());

        // First reject
        $this->patchJson("/api/v1/admin/payments/{$paymentId}/review", [
            'approved' => false,
            'note' => 'Pendiente por verificar',
        ])->assertOk()->assertJsonPath('status', 'rejected');

        // Then reverse and approve
        $this->patchJson("/api/v1/admin/payments/{$paymentId}/review", [
            'approved' => true,
            'note' => 'Acreditación confirmada posteriormente',
        ])->assertOk()->assertJsonPath('status', 'approved');

        // Update note without changing status
        $this->patchJson("/api/v1/admin/payments/{$paymentId}/review", [
            'approved' => true,
            'note' => 'Nota actualizada con referencia bancaria',
        ])->assertOk()
            ->assertJsonPath('status', 'approved')
            ->assertJsonPath('reviewNote', 'Nota actualizada con referencia bancaria');
    }

    private function pendingPayment(User $user): string
    {
        Sanctum::actingAs($user);
        $subscriptionId = $this->getJson('/api/v1/billing/subscription')->assertOk()->json('subscription.id');

        return $this->postJson('/api/v1/billing/payments', [
            'subscriptionId' => $subscriptionId,
            'planId' => 'novus-anual',
            'method' => 'mobile',
            'reference' => 'REF-REVIEW-'.fake()->unique()->numerify('#####'),
            'paidAt' => now()->toDateString(),
            'bank' => 'Banesco',
            'proofName' => 'comprobante.jpg',
            'proofDataUrl' => 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA==',
        ])->assertCreated()->json('id');
    }

    private function admin(): User
    {
        return User::query()->where('email', 'admin@novuspos.com')->firstOrFail();
    }
}
