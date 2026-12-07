<?php

namespace Tests\Feature\Api\V1;

use App\Models\LandingConfig;
use App\Models\User;
use App\Services\Landing\LandingConfigService;
use App\Support\LandingDefaults;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Symfony\Component\Yaml\Yaml;
use Tests\TestCase;

class LandingConfigTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_returns_default_landing_config_when_no_record_exists(): void
    {
        $response = $this->getJson('/api/v1/landing/config');

        $response->assertOk()
            ->assertJsonPath('config.copy.header.login', 'Iniciar Sesión')
            ->assertJsonPath('config.theme.primary', '#003ec7')
            ->assertJsonPath('config.sections.0.id', 'features')
            ->assertJsonCount(5, 'config.screenshots')
            ->assertJsonPath('config.copy.comparison.rows.4.web', 'Depende del proveedor y del plan seleccionado')
            ->assertJsonPath('config.copy.products.varieties.2.items.1', 'Caraotas 1 kg')
            ->assertJsonPath('config.copy.faq.items.3.id', 'suscripcion')
            ->assertJsonPath('config.copy.faq.items.2.answer', 'NovusPOS se ejecuta en computadoras con Windows. Solo necesitas internet para descargar el instalador e iniciar sesión la primera vez; después puedes trabajar sin conexión. El programa se abre maximizado y funciona cómodamente desde 960 × 600 px. Por ahora, está disponible únicamente para comercios en Venezuela; más adelante ampliaremos el servicio a otros países.')
            ->assertJsonCount(9, 'config.copy.features.items')
            ->assertJsonPath('config.copy.features.items.8.id', 'tickets-pdf')
            ->assertJsonPath('config.copy.footer.columns.2.links.0.href', '/privacidad')
            ->assertJsonPath('config.copy.footer.columns.2.links.1.href', '/terminos');
    }

    public function test_it_returns_the_latest_stored_landing_config(): void
    {
        $config = LandingDefaults::config();
        $config['copy']['hero']['headlineAccent'] = 'rápido y confiable';

        LandingConfig::query()->create([
            'config' => $config,
        ]);

        $response = $this->getJson('/api/v1/landing/config');

        $response->assertOk()
            ->assertJsonPath('config.copy.hero.headlineAccent', 'rápido y confiable')
            ->assertJsonStructure([
                'config' => ['theme', 'sections', 'screenshots', 'logos', 'copy'],
                'updatedAt',
            ]);
    }

    public function test_super_admin_publication_is_persisted_and_returned_by_the_public_endpoint(): void
    {
        $this->seed(RolePermissionSeeder::class);
        $admin = User::query()->where('email', 'admin@novuspos.com')->firstOrFail();
        Sanctum::actingAs($admin);

        $config = LandingDefaults::config();
        $config['copy']['hero']['headlineAccent'] = 'Publicación verificada desde la base de datos';

        $this->putJson('/api/v1/admin/landing', ['config' => $config])
            ->assertOk()
            ->assertJsonPath('copy.hero.headlineAccent', 'Publicación verificada desde la base de datos');

        $stored = LandingConfig::query()->latest('id')->firstOrFail();
        $this->assertSame(
            'Publicación verificada desde la base de datos',
            $stored->config['copy']['hero']['headlineAccent'],
        );

        $this->getJson('/api/v1/landing/config')
            ->assertOk()
            ->assertJsonPath('config.copy.hero.headlineAccent', 'Publicación verificada desde la base de datos');
    }

    public function test_it_adds_subscription_policy_to_the_previous_default_faq(): void
    {
        $config = LandingDefaults::config();
        array_pop($config['copy']['faq']['items']);
        LandingConfig::query()->create(['config' => $config]);

        $this->getJson('/api/v1/landing/config')
            ->assertOk()
            ->assertJsonPath('config.copy.faq.items.3.id', 'suscripcion')
            ->assertJsonPath('config.copy.faq.items.3.question', '¿Qué pasa si vence la suscripción o rechazan mi pago?');
    }

    public function test_it_upgrades_legacy_feature_cards_without_overwriting_custom_copy(): void
    {
        $config = LandingDefaults::config();
        $config['copy']['features']['items'] = array_slice($config['copy']['features']['items'], 0, 6);
        $config['copy']['features']['catalogVersion'] = 1;
        $config['copy']['features']['items'][0]['title'] = 'Caja personalizada';

        LandingConfig::query()->create(['config' => $config]);

        $response = $this->getJson('/api/v1/landing/config')->assertOk();
        $features = $response->json('config.copy.features');

        $this->assertCount(9, $features['items']);
        $this->assertSame('Caja personalizada', $features['items'][0]['title']);
        $this->assertSame(2, $features['catalogVersion']);
        $this->assertSame('monitoreo-cajeros', $features['items'][7]['id']);
    }

    public function test_it_does_not_restore_feature_cards_removed_after_catalog_upgrade(): void
    {
        $config = LandingDefaults::config();
        $config['copy']['features']['items'] = array_values(array_filter(
            $config['copy']['features']['items'],
            static fn (array $feature): bool => $feature['id'] !== 'multicaja-lan',
        ));

        LandingConfig::query()->create(['config' => $config]);

        $features = $this->getJson('/api/v1/landing/config')
            ->assertOk()
            ->json('config.copy.features');

        $this->assertCount(8, $features['items']);
        $this->assertNotContains('multicaja-lan', array_column($features['items'], 'id'));
    }

    public function test_it_replaces_legacy_public_copy_without_changing_custom_copy(): void
    {
        $legacyDesktopName = implode(' ', ['NovusPOS', 'Desktop']);

        LandingConfig::query()->create([
            'config' => [
                'brandCopy' => $legacyDesktopName,
                'legacyEnterpriseName' => $legacyDesktopName.' Enterprise',
                'copy' => [
                    'hero' => [
                        'primaryCtaNote' => '30 días gratis • sin tarjeta',
                        'headline' => 'Prueba especial para tu negocio',
                        'description' => 'Cobra, controla tu inventario y cierra tu caja desde una sola aplicación. Todo queda registrado al momento y sigue disponible cuando vuelves a abrir el programa, incluso sin conexión. Además: básculas conectadas, tickets listos para imprimir o descargar y productos que encuentras al instante.',
                        'customNote' => 'Compatible con báscula Torrey y puerto COM3.',
                    ],
                    'pricing' => [
                        'compatibility' => 'Para Windows 10 o Windows 11',
                        'footnote' => 'No requerimos tarjeta de crédito para iniciar tu período de prueba en Windows.',
                    ],
                    'faq' => [
                        'items' => [
                            [
                                'id' => 'requisitos',
                                'question' => '¿Qué necesito para empezar?',
                                'answer' => 'NovusPOS funciona en Windows 10 y Windows 11 (en computadoras de 64 bits), así que no necesitas la versión más reciente para empezar. Solo necesitas internet para descargar el instalador e iniciar sesión la primera vez; después puedes trabajar sin conexión. El programa se abre maximizado y funciona cómodamente desde 960 × 600 px.',
                            ],
                            [
                                'id' => 'requisitos-genericos',
                                'question' => '¿Qué necesito para empezar?',
                                'answer' => 'NovusPOS se ejecuta en computadoras con Windows. Solo necesitas internet para descargar el instalador e iniciar sesión la primera vez; después puedes trabajar sin conexión. El programa se abre maximizado y funciona cómodamente desde 960 × 600 px.',
                            ],
                        ],
                    ],
                    'finalCta' => [
                        'note' => 'Primer mes $0 USD',
                    ],
                ],
                'features' => [
                    ['id' => 'basculas', 'title' => 'Básculas conectadas'],
                ],
            ],
        ]);

        $this->getJson('/api/v1/landing/config')
            ->assertOk()
            ->assertJsonPath('config.brandCopy', 'NovusPOS')
            ->assertJsonPath('config.legacyEnterpriseName', 'NovusPOS')
            ->assertJsonPath('config.copy.hero.primaryCtaNote', 'El periodo de prueba depende de la configuración vigente.')
            ->assertJsonPath('config.copy.hero.headline', 'Prueba especial para tu negocio')
            ->assertJsonPath('config.copy.hero.description', 'Cobra, controla tu inventario y cierra tu caja desde una sola aplicación. Con una suscripción activa, la Caja Maestra mantiene sus operaciones locales aunque se interrumpa internet; las terminales Satélite necesitan conexión LAN con ella. Además: venta por peso con cantidades que ingresas manualmente, tickets listos para descargar y búsqueda por nombre, código o código de barras.')
            ->assertJsonPath('config.copy.hero.customNote', 'Compatible con báscula Torrey y puerto COM3.')
            ->assertJsonPath('config.features.0.id', 'venta-por-peso')
            ->assertJsonPath('config.features.0.title', 'Venta por peso')
            ->assertJsonPath('config.copy.pricing.footnote', 'Consulta las condiciones de activación disponibles para tu cuenta.')
            ->assertJsonPath('config.copy.pricing.compatibility', 'Para Windows')
            ->assertJsonPath('config.copy.faq.items.0.answer', 'NovusPOS se ejecuta en computadoras con Windows. Solo necesitas internet para descargar el instalador e iniciar sesión la primera vez; después puedes trabajar sin conexión. El programa se abre maximizado y funciona cómodamente desde 960 × 600 px. Por ahora, está disponible únicamente para comercios en Venezuela; más adelante ampliaremos el servicio a otros países.')
            ->assertJsonPath('config.copy.faq.items.1.answer', 'NovusPOS se ejecuta en computadoras con Windows. Solo necesitas internet para descargar el instalador e iniciar sesión la primera vez; después puedes trabajar sin conexión. El programa se abre maximizado y funciona cómodamente desde 960 × 600 px. Por ahora, está disponible únicamente para comercios en Venezuela; más adelante ampliaremos el servicio a otros países.')
            ->assertJsonPath('config.copy.finalCta.note', 'Condiciones de acceso transparentes');
    }

    public function test_landing_download_requires_authentication(): void
    {
        $response = $this->getJson('/api/v1/landing/download');

        $response->assertUnauthorized();
    }

    public function test_authenticated_user_can_download_published_installer(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('landing/novuspos-desktop-setup.exe', 'fake-installer');

        $user = User::factory()->create();

        $response = $this->actingAs($user)->get('/api/v1/landing/download');

        $response->assertOk();
        $response->assertDownload('novuspos-desktop-setup.exe');
        $this->assertSame('fake-installer', $response->streamedContent());
    }

    public function test_update_version_is_available_for_a_versioned_published_installer(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('landing/novuspos-desktop-setup.exe', 'fake-installer');

        $config = LandingDefaults::config();
        $config['download'] = [
            'version' => '1.2.0',
            'fileName' => 'NovusPOS-Setup-1.2.0-x64.exe',
            'sizeBytes' => 14,
            'sha512' => base64_encode(hash('sha512', 'fake-installer', true)),
            'updatedAt' => '2026-12-01T10:00:00.000000Z',
        ];
        LandingConfig::query()->create(['config' => $config]);

        $this->getJson('/api/v1/landing/update/version')
            ->assertOk()
            ->assertJsonPath('version', '1.2.0')
            ->assertHeaderContains('Cache-Control', 'no-store');
    }

    public function test_update_manifest_contains_installer_digest_and_authenticated_download_url(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('landing/novuspos-desktop-setup.exe', 'fake-installer');

        $config = LandingDefaults::config();
        $config['download'] = [
            'version' => '1.2.0',
            'fileName' => 'NovusPOS-Setup-1.2.0-x64.exe',
            'sizeBytes' => 14,
            'sha512' => base64_encode(hash('sha512', 'fake-installer', true)),
            'updatedAt' => '2026-12-01T10:00:00.000000Z',
        ];
        LandingConfig::query()->create(['config' => $config]);

        $response = $this->get('/api/v1/landing/update/latest.yml');
        $response->assertOk();
        $this->assertStringContainsString('text/yaml', (string) $response->headers->get('Content-Type'));

        $manifest = Yaml::parse($response->getContent());
        $expectedSha512 = base64_encode(hash('sha512', 'fake-installer', true));

        $this->assertSame('1.2.0', $manifest['version']);
        $this->assertSame($expectedSha512, $manifest['sha512']);
        $this->assertSame($expectedSha512, $manifest['files'][0]['sha512']);
        $this->assertSame(url('/api/v1/landing/download'), $manifest['files'][0]['url']);
    }

    public function test_upload_stores_the_installer_sha512_for_later_update_checks(): void
    {
        Storage::fake('public');

        $download = app(LandingConfigService::class)->uploadDownload(
            UploadedFile::fake()->createWithContent('NovusPOS-Setup-1.2.0-x64.exe', 'fake-installer'),
            '1.2.0',
        );

        $this->assertSame(
            base64_encode(hash('sha512', 'fake-installer', true)),
            $download['sha512'],
        );
        $this->assertSame('1.2.0', $download['version']);
    }

    public function test_update_version_is_null_when_no_versioned_installer_is_published(): void
    {
        Storage::fake('public');

        $config = LandingDefaults::config();
        $config['download'] = [
            'version' => '1.2.0',
            'fileName' => 'NovusPOS-Setup-1.2.0-x64.exe',
            'sizeBytes' => 14,
            'sha512' => base64_encode(hash('sha512', 'fake-installer', true)),
        ];
        LandingConfig::query()->create(['config' => $config]);

        $this->getJson('/api/v1/landing/update/version')
            ->assertOk()
            ->assertJsonPath('version', null);

        $this->get('/api/v1/landing/update/latest.yml')->assertNotFound();
    }

    public function test_invalid_semver_is_not_offered_for_desktop_updates(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('landing/novuspos-desktop-setup.exe', 'fake-installer');

        $config = LandingDefaults::config();
        $config['download'] = [
            'version' => '1.2',
            'fileName' => 'NovusPOS-Setup.exe',
            'sha512' => base64_encode(hash('sha512', 'fake-installer', true)),
        ];
        LandingConfig::query()->create(['config' => $config]);

        $this->getJson('/api/v1/landing/update/version')
            ->assertOk()
            ->assertJsonPath('version', null);

        $this->get('/api/v1/landing/update/latest.yml')->assertNotFound();
    }
}
