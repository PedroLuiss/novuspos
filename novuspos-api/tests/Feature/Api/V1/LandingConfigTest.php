<?php

namespace Tests\Feature\Api\V1;

use App\Models\LandingConfig;
use App\Models\User;
use App\Support\LandingDefaults;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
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
            ->assertJsonCount(5, 'config.screenshots');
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
                        'footnote' => 'No requerimos tarjeta de crédito para iniciar tu período de prueba en Windows.',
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
            ->assertJsonPath('config.copy.hero.description', 'Cobra, controla tu inventario y cierra tu caja desde una sola aplicación. Todo queda registrado al momento y sigue disponible cuando vuelves a abrir el programa, incluso sin conexión. Además: venta por peso con cantidades que ingresas manualmente, tickets listos para imprimir o descargar y productos que encuentras al instante.')
            ->assertJsonPath('config.copy.hero.customNote', 'Cantidad por peso ingresada manualmente.')
            ->assertJsonPath('config.features.0.id', 'venta-por-peso')
            ->assertJsonPath('config.features.0.title', 'Venta por peso')
            ->assertJsonPath('config.copy.pricing.footnote', 'Consulta las condiciones de activación disponibles para tu cuenta.')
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
    }
}
