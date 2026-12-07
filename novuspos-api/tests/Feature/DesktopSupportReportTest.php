<?php

namespace Tests\Feature;

use App\Models\SupportTicket;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DesktopSupportReportTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
    }

    public function test_a_desktop_report_is_stored_and_listed_for_the_super_admin(): void
    {
        $user = User::factory()->create(['organization_name' => 'Abarrotes Don Luis']);
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/v1/support/tickets', [
            'email' => $user->email,
            'topic' => 'caja',
            'subject' => 'La gaveta no se abre',
            'description' => 'Al cobrar en efectivo la gaveta no se abre desde el escritorio.',
            'source' => 'desktop',
        ]);

        $response->assertCreated()
            ->assertJsonStructure(['id', 'reference', 'message']);

        $this->assertDatabaseHas('support_tickets', [
            'user_id' => $user->id,
            'topic' => 'caja',
            'source' => 'desktop',
            'status' => 'open',
        ]);

        Sanctum::actingAs(User::query()->where('email', 'admin@novuspos.com')->firstOrFail());

        $this->getJson('/api/v1/admin/reports?source=desktop')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('summary.desktop', 1)
            ->assertJsonPath('summary.open', 1)
            ->assertJsonPath('items.0.source', 'desktop')
            ->assertJsonPath('items.0.subject', 'La gaveta no se abre')
            ->assertJsonPath('items.0.userName', 'Abarrotes Don Luis')
            ->assertJsonPath('items.0.hasImage', false);
    }

    public function test_a_report_image_is_private_and_only_available_to_the_super_admin(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->post('/api/v1/support/tickets', [
            'email' => $user->email,
            'topic' => 'otro',
            'subject' => 'Imagen adjunta al reporte',
            'description' => 'Se adjunta una captura del problema que aparece al guardar.',
            'source' => 'desktop',
            'image' => UploadedFile::fake()->image('captura.png', 32, 32),
        ])->assertCreated();

        $ticket = SupportTicket::query()->firstOrFail();
        $this->assertNotNull($ticket->image_path);
        Storage::disk('local')->assertExists($ticket->image_path);

        $this->getJson("/api/v1/admin/reports/{$ticket->id}/image")
            ->assertForbidden();

        Sanctum::actingAs(User::query()->where('email', 'admin@novuspos.com')->firstOrFail());

        $this->getJson('/api/v1/admin/reports?source=desktop')
            ->assertOk()
            ->assertJsonPath('items.0.hasImage', true);

        $imageResponse = $this->get("/api/v1/admin/reports/{$ticket->id}/image");
        $imageResponse
            ->assertOk()
            ->assertHeader('content-type', 'image/png')
            ->assertHeader('cache-control', 'no-store, private')
            ->assertHeader('x-content-type-options', 'nosniff');
        $this->assertSame(
            Storage::disk('local')->path($ticket->image_path),
            $imageResponse->baseResponse->getFile()->getPathname(),
        );
    }

    public function test_it_rejects_non_image_attachments_without_creating_a_report(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->post('/api/v1/support/tickets', [
            'email' => $user->email,
            'topic' => 'otro',
            'subject' => 'Adjunto con tipo inválido',
            'description' => 'Este reporte no debe guardar un archivo que no sea imagen.',
            'source' => 'desktop',
            'image' => UploadedFile::fake()->create('notas.txt', 10, 'text/plain'),
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('image');

        $this->assertSame(0, SupportTicket::query()->count());
    }

    public function test_it_rejects_a_report_without_an_active_account(): void
    {
        $this->postJson('/api/v1/support/tickets', [
            'email' => 'sin-cuenta@example.com',
            'topic' => 'otro',
            'subject' => 'Reporte sin sesión',
            'description' => 'Este reporte no debe registrarse porque no hay token.',
            'source' => 'desktop',
        ])->assertUnauthorized();

        $this->assertSame(0, SupportTicket::query()->count());
    }
}
