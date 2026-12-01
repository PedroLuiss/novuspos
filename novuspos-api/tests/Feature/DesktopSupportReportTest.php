<?php

namespace Tests\Feature;

use App\Models\SupportTicket;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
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
            ->assertJsonPath('items.0.userName', 'Abarrotes Don Luis');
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
