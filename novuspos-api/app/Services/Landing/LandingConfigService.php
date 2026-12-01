<?php

namespace App\Services\Landing;

use App\Contracts\Repositories\LandingConfigRepositoryInterface;
use App\Support\LandingDefaults;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LandingConfigService
{
    private const DOWNLOAD_DIR = 'landing';

    private const DOWNLOAD_NAME = 'novuspos-desktop-setup.exe';

    public function __construct(
        private readonly LandingConfigRepositoryInterface $landingConfigRepository,
    ) {}

    /**
     * @return array{config: array<string, mixed>, updatedAt?: string}
     */
    public function getPublicConfig(): array
    {
        $landingConfig = $this->landingConfigRepository->latest();

        if ($landingConfig === null) {
            return [
                'config' => LandingDefaults::config(),
            ];
        }

        $config = is_array($landingConfig->config) ? $landingConfig->config : LandingDefaults::config();
        $config = $this->replaceLegacyCopy($config);

        return [
            'config' => $config,
            'updatedAt' => $landingConfig->updated_at?->toISOString(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getAdminConfig(): array
    {
        $landingConfig = $this->landingConfigRepository->latest();
        $config = $landingConfig && is_array($landingConfig->config)
            ? $landingConfig->config
            : LandingDefaults::config();
        $config = $this->replaceLegacyCopy($config);

        if ($landingConfig?->updated_at) {
            $config['updatedAt'] = $landingConfig->updated_at->toISOString();
        }

        return $config;
    }

    /**
     * @param  array<string, mixed>  $config
     * @return array<string, mixed>
     */
    public function save(array $config): array
    {
        $config = $this->replaceLegacyCopy($config);
        $landingConfig = $this->landingConfigRepository->save($config);
        $saved = is_array($landingConfig->config) ? $landingConfig->config : $config;
        $saved = $this->replaceLegacyCopy($saved);
        $saved['updatedAt'] = $landingConfig->updated_at?->toISOString();

        return $saved;
    }

    /**
     * @param  array<string, mixed>  $config
     * @return array<string, mixed>
     */
    private function replaceLegacyCopy(array $config): array
    {
        $legacyCopy = [
            '30 días gratis • sin tarjeta' => 'El periodo de prueba depende de la configuración vigente.',
            'No requerimos tarjeta de crédito para iniciar tu período de prueba en Windows.' => 'Consulta las condiciones de activación disponibles para tu cuenta.',
            'Primer mes $0 USD' => 'Condiciones de acceso transparentes',
            'Primer mes  USD' => 'Condiciones de acceso transparentes',
            'Terminal de ventas NovusPOS: catálogo, carrito, báscula conectada y cobro rápido' => 'Terminal de ventas NovusPOS: catálogo, carrito con cantidad por peso ingresada manualmente y cobro rápido',
            'Cobra, controla tu inventario y cierra tu caja desde una sola aplicación. Todo queda registrado al momento y sigue disponible cuando vuelves a abrir el programa, incluso sin conexión. Además: básculas conectadas, tickets listos para imprimir o descargar y productos que encuentras al instante.' => 'Cobra, controla tu inventario y cierra tu caja desde una sola aplicación. Todo queda registrado al momento y sigue disponible cuando vuelves a abrir el programa, incluso sin conexión. Además: venta por peso con cantidades que ingresas manualmente, tickets listos para imprimir o descargar y productos que encuentras al instante.',
            'basculas' => 'venta-por-peso',
            'Básculas conectadas' => 'Venta por peso',
            'Toma el peso directamente en la venta, sin digitar los gramos. Compatible con básculas Torrey, Rhino y Dibal; la conexión se configura una sola vez y queda lista para cada venta por kilo.' => 'Ingresa manualmente la cantidad al vender por kilo o litro. El sistema admite fracciones para que cobres cada producto con precisión.',
            '⚖ Peso automático para ventas por kilo' => 'Cantidades fraccionarias en la venta',
            'Hay artículos que se cuentan y otros que se pesan. Trabajas con piezas, cajas y paquetes, o con kilogramos y litros cuando vendes a granel. En esos casos la cantidad admite fracciones: 1,450 kg se cobra por 1,450 kg, no por dos.' => 'Hay artículos que se cuentan y otros que se venden por peso. Trabajas con piezas, cajas y paquetes, o con kilogramos y litros cuando vendes a granel. En esos casos ingresas manualmente la cantidad y se admiten fracciones: 1,450 kg se cobra por 1,450 kg, no por dos.',
            'Toma el peso de tu báscula sin digitarlo' => 'Ingresa manualmente cantidades fraccionarias',
            '✗ Requiere equipos adicionales o no es compatible' => 'Depende de las funciones de cada sistema',
            'y tickets en 80/58 mm listos para imprimir o descargar.' => 'con cantidades fraccionarias ingresadas manualmente.',
            'bascula-tickets' => 'venta-por-peso',
            '¿Puedo conectar mi báscula y tener mis tickets listos?' => '¿Puedo vender productos por peso?',
            'Sí. Puedes tomar el peso de básculas Torrey, Rhino y Dibal directamente en la venta, y descargar tus tickets en 80 mm, 58 mm o tamaño carta. Todo se configura desde la propia aplicación.' => 'Sí. Al agregar el producto, escribe la cantidad en el carrito. Se admiten fracciones para artículos vendidos por kilo o litro, y puedes descargar el ticket en 80 mm, 58 mm o tamaño carta.',
            'Básculas y periféricos' => 'Venta por peso',
        ];

        array_walk_recursive($config, static function (&$value) use ($legacyCopy): void {
            if (! is_string($value)) {
                return;
            }

            $value = preg_replace('/\b(NovusPOS)\s+Desktop\b/i', '$1', $value) ?? $value;
            $value = preg_replace('/\bNovusPOS\s+Enterprise\b/i', 'NovusPOS', $value) ?? $value;

            if (array_key_exists($value, $legacyCopy)) {
                $value = $legacyCopy[$value];
            } elseif (preg_match('/\b(?:b[aá]scula(?:s)?|balanza(?:s)?|RS[\s-]?232|COM[1-9])\b/iu', $value)) {
                $value = 'Cantidad por peso ingresada manualmente.';
            }
        });

        return $config;
    }

    /**
     * @return array<string, mixed>
     */
    public function uploadDownload(UploadedFile $file, ?string $version = null): array
    {
        Storage::disk('public')->makeDirectory(self::DOWNLOAD_DIR);
        Storage::disk('public')->putFileAs(self::DOWNLOAD_DIR, $file, self::DOWNLOAD_NAME);

        $config = $this->getAdminConfig();
        unset($config['updatedAt']);

        $download = [
            'url' => url('/api/v1/landing/download'),
            'fileName' => $file->getClientOriginalName() ?: self::DOWNLOAD_NAME,
            'sizeBytes' => $file->getSize() ?: 0,
            'updatedAt' => now()->toISOString(),
        ];

        $version = is_string($version) ? trim($version) : '';
        if ($version !== '') {
            $download['version'] = $version;
        }

        $config['download'] = $download;
        $this->save($config);

        return $download;
    }

    /**
     * @return array<string, mixed>
     */
    public function deleteDownload(): array
    {
        Storage::disk('public')->delete(self::DOWNLOAD_DIR.'/'.self::DOWNLOAD_NAME);

        $config = $this->getAdminConfig();
        unset($config['updatedAt']);
        $config['download'] = null;
        $this->save($config);

        return ['download' => null];
    }

    public function downloadResponse(): StreamedResponse
    {
        $path = self::DOWNLOAD_DIR.'/'.self::DOWNLOAD_NAME;

        abort_unless(Storage::disk('public')->exists($path), 404, 'No hay instalador disponible.');

        $config = $this->getAdminConfig();
        $download = is_array($config['download'] ?? null) ? $config['download'] : [];
        $fileName = is_string($download['fileName'] ?? null) && $download['fileName'] !== ''
            ? $download['fileName']
            : self::DOWNLOAD_NAME;

        return Storage::disk('public')->download($path, $fileName, [
            'Content-Type' => 'application/vnd.microsoft.portable-executable',
        ]);
    }
}
