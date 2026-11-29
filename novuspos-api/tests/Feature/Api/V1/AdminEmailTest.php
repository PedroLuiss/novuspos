<?php

namespace Tests\Feature\Api\V1;

use App\Mail\AdminCustomEmail;
use App\Models\AdminEmail;
use App\Models\User;
use Database\Seeders\PaymentMethodSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class AdminEmailTest extends TestCase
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
    public function super_admin_can_list_emails_with_stats(): void
    {
        Sanctum::actingAs($this->admin);

        AdminEmail::query()->create([
            'subject' => 'Aviso de prueba',
            'body' => '<p>Hola</p>',
            'body_text' => 'Hola',
            'audience' => 'all',
            'audience_label' => 'Todos los usuarios',
            'status' => 'sent',
            'recipients_count' => 5,
        ]);

        $response = $this->getJson('/api/v1/admin/emails');

        $response->assertOk()
            ->assertJsonStructure([
                'items' => [
                    '*' => ['id', 'subject', 'body', 'bodyText', 'audience', 'audienceLabel', 'status', 'recipientsCount', 'createdAt'],
                ],
                'total',
                'page',
                'pageSize',
                'stats' => ['totalEmails', 'totalRecipients', 'lastSentAt', 'lastAudienceLabel'],
            ]);

        $this->assertSame(1, $response->json('total'));
        $this->assertSame(5, $response->json('stats.totalRecipients'));
    }

    #[Test]
    public function super_admin_can_send_broadcast_email(): void
    {
        Mail::fake();
        Sanctum::actingAs($this->admin);

        User::factory()->create(['email' => 'tenant1@example.com', 'name' => 'Tenant 1']);
        User::factory()->create(['email' => 'tenant2@example.com', 'name' => 'Tenant 2']);

        $response = $this->postJson('/api/v1/admin/emails', [
            'subject' => 'Actualización de Plataforma {year}',
            'body' => '<p>Hola {nombre}, tenemos novedades para {empresa}.</p>',
            'audience' => 'all',
            'audienceLabel' => 'Todos los usuarios',
        ]);

        $response->assertCreated()
            ->assertJsonStructure(['id', 'subject', 'body', 'audience', 'status', 'recipientsCount']);

        $this->assertSame('sent', $response->json('status'));
        $this->assertGreaterThanOrEqual(2, $response->json('recipientsCount'));

        Mail::assertSent(AdminCustomEmail::class);
    }

    #[Test]
    public function super_admin_can_send_test_email(): void
    {
        Mail::fake();
        Sanctum::actingAs($this->admin);

        $response = $this->postJson('/api/v1/admin/emails/test', [
            'testEmail' => 'qa@novuspos.com',
            'subject' => 'Prueba de diseño',
            'body' => '<p>Contenido de prueba</p>',
        ]);

        $response->assertOk()
            ->assertJson(['success' => true]);

        Mail::assertSent(AdminCustomEmail::class, function (AdminCustomEmail $mail) {
            return $mail->hasTo('qa@novuspos.com');
        });
    }

    #[Test]
    public function super_admin_can_delete_email(): void
    {
        Sanctum::actingAs($this->admin);

        $email = AdminEmail::query()->create([
            'subject' => 'Para borrar',
            'body' => '<p>Borrar</p>',
            'audience' => 'all',
            'audience_label' => 'Todos',
        ]);

        $this->deleteJson("/api/v1/admin/emails/{$email->id}")->assertOk();
        $this->assertDatabaseMissing('admin_emails', ['id' => $email->id]);
    }
}
