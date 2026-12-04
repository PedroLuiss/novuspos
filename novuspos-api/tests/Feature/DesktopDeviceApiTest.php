<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DesktopDeviceApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_returns_a_disconnected_summary_when_no_device_reported(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/v1/panel/desktop-device')
            ->assertOk()
            ->assertJsonPath('connected', false)
            ->assertJsonPath('status', 'disconnected')
            ->assertJsonPath('hostname', null);
    }

    public function test_heartbeat_registers_and_updates_the_desktop_device(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $payload = [
            'device_id' => 'device-abc',
            'hostname' => 'CAJA-01-PC',
            'platform' => 'win32',
            'os_name' => 'Windows 11 Pro',
            'os_version' => '10.0.22631',
            'arch' => 'x64',
            'cpu_model' => 'Intel Core i5',
            'cpu_cores' => 8,
            'total_memory_bytes' => 17179869184,
            'app_version' => '1.0.0',
            'packaged' => true,
            'locale' => 'es-VE',
            'timezone' => 'America/Caracas',
            'branch' => 'Sucursal Centro',
            'station' => 'CAJA-01',
        ];

        $this->postJson('/api/v1/desktop-devices/heartbeat', $payload)
            ->assertOk()
            ->assertJsonPath('connected', true)
            ->assertJsonPath('hostname', 'CAJA-01-PC')
            ->assertJsonPath('branch', 'Sucursal Centro')
            ->assertJsonPath('country', 'Red local');

        $this->assertDatabaseCount('desktop_devices', 1);
        $this->assertDatabaseHas('desktop_devices', [
            'user_id' => $user->id,
            'device_id' => 'device-abc',
            'hostname' => 'CAJA-01-PC',
        ]);

        $this->postJson('/api/v1/desktop-devices/heartbeat', [...$payload, 'hostname' => 'CAJA-01-RENOMBRADA'])
            ->assertOk()
            ->assertJsonPath('hostname', 'CAJA-01-RENOMBRADA');

        $this->assertDatabaseCount('desktop_devices', 1);
    }

    public function test_disconnect_marks_the_device_as_offline(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/v1/desktop-devices/heartbeat', [
            'device_id' => 'device-abc',
            'hostname' => 'CAJA-01-PC',
        ])->assertJsonPath('connected', true);

        $this->postJson('/api/v1/desktop-devices/disconnect', ['device_id' => 'device-abc'])
            ->assertOk()
            ->assertJsonPath('disconnected', true);

        $this->getJson('/api/v1/panel/desktop-device')
            ->assertOk()
            ->assertJsonPath('connected', false)
            ->assertJsonPath('status', 'disconnected');
    }

    public function test_devices_are_isolated_between_accounts(): void
    {
        $owner = User::factory()->create();
        Sanctum::actingAs($owner);
        $this->postJson('/api/v1/desktop-devices/heartbeat', [
            'device_id' => 'device-abc',
            'hostname' => 'CAJA-01-PC',
        ])->assertJsonPath('connected', true);

        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/v1/panel/desktop-device')
            ->assertOk()
            ->assertJsonPath('connected', false)
            ->assertJsonPath('hostname', null);
    }

    public function test_lan_discovery_returns_only_private_addresses_of_online_devices_for_the_account(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $payload = ['device_id' => 'master-device', 'hostname' => 'MASTER'];
        $this->withServerVariables(['REMOTE_ADDR' => '192.168.0.20'])
            ->postJson('/api/v1/desktop-devices/heartbeat', $payload)
            ->assertOk();
        DB::table('desktop_devices')->insert([
            'user_id' => $user->id,
            'device_id' => 'remote-device',
            'ip_address' => '8.8.8.8',
            'last_seen_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->getJson('/api/v1/panel/desktop-devices/lan')
            ->assertOk()
            ->assertExactJson(['addresses' => ['192.168.0.20']]);
    }

    public function test_lan_discovery_does_not_expose_another_accounts_devices(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $this->withServerVariables(['REMOTE_ADDR' => '192.168.0.20'])
            ->postJson('/api/v1/desktop-devices/heartbeat', [
                'device_id' => 'other-account-device',
                'hostname' => 'MASTER',
            ])
            ->assertOk();

        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/v1/panel/desktop-devices/lan')
            ->assertOk()
            ->assertExactJson(['addresses' => []]);
    }

    public function test_the_panel_overview_includes_the_desktop_state(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/v1/panel/overview')
            ->assertOk()
            ->assertJsonPath('desktop.connected', false)
            ->assertJsonPath('desktop.status', 'disconnected');
    }
}
