<?php

namespace Tests\Feature;

use App\Models\Backup;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BackupApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_returns_null_when_the_user_has_no_backup(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $response = $this->getJson('/api/v1/backups/latest');
        $response->assertOk();
        // Laravel serializa `response()->json(null)` como `{}` en esta versión.
        $this->assertSame('{}', $response->getContent());
    }

    public function test_it_stores_the_latest_backup_for_the_authenticated_user(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->post('/api/v1/backups', [
            'database' => UploadedFile::fake()->create('backup.sqlite', 12, 'application/vnd.sqlite3'),
            'created_at' => '2026-11-30T10:00:00.000Z',
            'sha256' => str_repeat('a', 64),
            'source' => 'novuspos-desktop',
        ]);

        $response->assertCreated()
            ->assertJsonPath('createdAt', '2026-11-30T10:00:00.000000Z')
            ->assertJsonPath('sha256', str_repeat('a', 64))
            ->assertJsonPath('source', 'novuspos-desktop');

        $this->assertDatabaseCount('backups', 1);
        $this->assertDatabaseHas('backups', ['user_id' => $user->id, 'checksum' => str_repeat('a', 64)]);

        $this->getJson('/api/v1/backups/latest')
            ->assertOk()
            ->assertJsonPath('sha256', str_repeat('a', 64));
    }

    public function test_a_new_backup_replaces_the_previous_one_for_the_same_user(): void
    {
        Storage::fake('local');
        Sanctum::actingAs(User::factory()->create());

        foreach (['first.sqlite', 'second.sqlite'] as $fileName) {
            $this->post('/api/v1/backups', [
                'database' => UploadedFile::fake()->create($fileName, 4, 'application/vnd.sqlite3'),
                'created_at' => now()->toISOString(),
                'sha256' => null,
            ])->assertCreated();
        }

        $this->assertDatabaseCount('backups', 1);
    }

    public function test_only_the_owner_can_download_the_latest_backup(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        Sanctum::actingAs($owner);

        $this->post('/api/v1/backups', [
            'database' => UploadedFile::fake()->create('backup.sqlite', 8, 'application/vnd.sqlite3'),
            'created_at' => now()->toISOString(),
            'sha256' => str_repeat('b', 64),
        ])->assertCreated();

        $backup = Backup::query()->firstOrFail();
        Storage::disk('local')->put($backup->file_path, 'contenido-de-prueba');

        Sanctum::actingAs($owner);
        $this->get('/api/v1/backups/download')
            ->assertOk()
            ->assertHeader('Content-Type', 'application/vnd.sqlite3');

        Sanctum::actingAs(User::factory()->create());
        $this->get('/api/v1/backups/download')->assertNotFound();
    }
}
