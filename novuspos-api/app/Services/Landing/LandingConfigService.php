<?php

namespace App\Services\Landing;

use App\Contracts\Repositories\LandingConfigRepositoryInterface;
use App\Support\LandingDefaults;
use Illuminate\Http\UploadedFile;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Symfony\Component\Yaml\Yaml;

class LandingConfigService
{
    private const DOWNLOAD_DIR = 'landing';

    private const DOWNLOAD_NAME = 'novuspos-desktop-setup.exe';

    private const FEATURE_CATALOG_VERSION = 2;

    private const FEATURE_CATALOG_ADDITIONS = ['multicaja-lan', 'monitoreo-cajeros', 'tickets-pdf'];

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
            'Cobra, controla tu inventario y cierra tu caja desde una sola aplicación. Todo queda registrado al momento y sigue disponible cuando vuelves a abrir el programa, incluso sin conexión. Además: básculas conectadas, tickets listos para imprimir o descargar y productos que encuentras al instante.' => 'Cobra, controla tu inventario y cierra tu caja desde una sola aplicación. Con una suscripción activa, la Caja Maestra mantiene sus operaciones locales aunque se interrumpa internet; las terminales Satélite necesitan conexión LAN con ella. Además: venta por peso con cantidades que ingresas manualmente, tickets listos para descargar y búsqueda por nombre, código o código de barras.',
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
            '✓ Encuentra productos al instante en tu computadora' => '✓ Busca por nombre, código o código de barras en el catálogo local',
            '× Depende de la velocidad de la red' => 'La disponibilidad puede depender de la conexión y del servicio',
            '$29 a $79 USD / mes + cobros por terminal' => 'Depende del proveedor y del plan seleccionado',
            'Mensual .99 USD o anual .99 USD (1er mes gratis)' => 'Consulta los planes disponibles en la sección de precios.',
            'Para Windows 10 o Windows 11' => 'Para Windows',
            'NovusPOS funciona en Windows 10 y Windows 11 (en computadoras de 64 bits), así que no necesitas la versión más reciente para empezar. Solo necesitas internet para descargar el instalador e iniciar sesión la primera vez; después puedes trabajar sin conexión. El programa se abre maximizado y funciona cómodamente desde 960 × 600 px.' => 'NovusPOS se ejecuta en computadoras con Windows. Solo necesitas internet para descargar el instalador e iniciar sesión la primera vez; después puedes trabajar sin conexión. El programa se abre maximizado y funciona cómodamente desde 960 × 600 px. Por ahora, está disponible únicamente para comercios en Venezuela; más adelante ampliaremos el servicio a otros países.',
            'NovusPOS se ejecuta en computadoras con Windows. Solo necesitas internet para descargar el instalador e iniciar sesión la primera vez; después puedes trabajar sin conexión. El programa se abre maximizado y funciona cómodamente desde 960 × 600 px.' => 'NovusPOS se ejecuta en computadoras con Windows. Solo necesitas internet para descargar el instalador e iniciar sesión la primera vez; después puedes trabajar sin conexión. El programa se abre maximizado y funciona cómodamente desde 960 × 600 px. Por ahora, está disponible únicamente para comercios en Venezuela; más adelante ampliaremos el servicio a otros países.',
            'Sin límites de artículos, costos ocultos ni comisiones sobre tus ventas.' => 'Elige un plan mensual o anual según las opciones vigentes. Consulta sus condiciones antes de pagar; NovusPOS no cobra comisiones sobre tus ventas.',
            ' y siempre disponible' => ' para el trabajo diario',
            'Planes mensuales y anuales disponibles' => 'Disponible después de iniciar sesión',
            'Tu información siempre disponible' => 'Datos locales en tu equipo',
            'Condiciones de acceso transparentes' => 'Requiere suscripción activa',
            'Olvídate de páginas lentas y de depender de la conexión para cobrar. NovusPOS trabaja desde tu computadora y te acompaña incluso cuando no hay internet.' => 'La Caja Maestra puede continuar las operaciones locales cuando se interrumpe internet con una suscripción activa. Las terminales Satélite requieren conexión con ella.',
            'NovusPOS trabaja desde tu computadora. Con una suscripción activa, puedes continuar las operaciones locales cuando se interrumpe internet.' => 'La Caja Maestra puede continuar las operaciones locales cuando se interrumpe internet con una suscripción activa. Las terminales Satélite requieren conexión con ella.',
            'Cobra, controla tu inventario y cierra tu caja desde una sola aplicación. Todo queda registrado al momento y sigue disponible cuando vuelves a abrir el programa, incluso sin conexión. Además: venta por peso con cantidades que ingresas manualmente, tickets listos para imprimir o descargar y productos que encuentras al instante.' => 'Cobra, controla tu inventario y cierra tu caja desde una sola aplicación. Con una suscripción activa, la Caja Maestra mantiene sus operaciones locales aunque se interrumpa internet; las terminales Satélite necesitan conexión LAN con ella. Además: venta por peso con cantidades que ingresas manualmente, tickets listos para descargar y búsqueda por nombre, código o código de barras.',
            'Cobra, controla tu inventario y cierra tu caja desde una sola aplicación. Con una suscripción activa, tus datos locales y el trabajo diario siguen disponibles aunque se interrumpa internet. Además: venta por peso con cantidades que ingresas manualmente, tickets listos para descargar y búsqueda por nombre, código o código de barras.' => 'Cobra, controla tu inventario y cierra tu caja desde una sola aplicación. Con una suscripción activa, la Caja Maestra mantiene sus operaciones locales aunque se interrumpa internet; las terminales Satélite necesitan conexión LAN con ella. Además: venta por peso con cantidades que ingresas manualmente, tickets listos para descargar y búsqueda por nombre, código o código de barras.',
            'Trabaja sin internet' => 'Operación local con licencia activa',
            '✓ Cobra y consulta tu catálogo aunque no haya conexión' => '✓ Con licencia activa, la Caja Maestra cobra y consulta su catálogo local aunque se interrumpa internet',
            'Sí. Ventas, cobros y ajustes quedan registrados al momento y siguen disponibles cuando vuelves a abrir el programa. Puedes cobrar, consultar tu inventario y hacer tu corte sin depender de la conexión. Solo el acceso inicial, la recuperación de clave y las tasas de cambio necesitan internet.' => 'Sí. Con una suscripción activa, la Caja Maestra puede continuar las operaciones locales si se interrumpe internet. Las terminales Satélite necesitan conexión local con la Maestra y no tienen cola de operaciones sin conexión. También necesitas internet para afiliar o renovar la cuenta, verificar la licencia, recuperar la contraseña, enviar reportes de soporte y consultar la tasa BCV.',
            'Sí. Con una suscripción activa, las ventas, el inventario y la caja local siguen funcionando si se interrumpe internet. Necesitas conexión para afiliar o renovar la cuenta, verificar la licencia, recuperar la contraseña, enviar reportes de soporte y consultar la tasa BCV.' => 'Sí. Con una suscripción activa, la Caja Maestra puede continuar las operaciones locales si se interrumpe internet. Las terminales Satélite necesitan conexión local con la Maestra y no tienen cola de operaciones sin conexión. También necesitas internet para afiliar o renovar la cuenta, verificar la licencia, recuperar la contraseña, enviar reportes de soporte y consultar la tasa BCV.',
            'COMIENZA HOY MISMO EN MENOS DE 2 MINUTOS' => 'EMPIEZA CUANDO ESTÉS LISTO',
            '© 2026 NovusPOS Technologies Ltd. Todos los derechos reservados.' => '© 2026 NovusPOS. Todos los derechos reservados.',
            'Tu negocio, siempre disponible' => 'Tu operación local, bajo tu control',
            'Moneda: USD' => 'Moneda según cada plan',
            'Moneda: USD (.99/mes)' => 'Moneda según cada plan',
            'Queso panela' => 'Queso blanco',
            'Frijol 1 kg' => 'Caraotas 1 kg',
            'Galletas Marías' => 'Galletas',
            'Cacahuates' => 'Maní tostado',
            'Medias noches' => 'Pan canilla',
            'Plátano' => 'Cambur',
            'Jitomate' => 'Tomate',
            'Rastrillos' => 'Afeitadoras',
            'Frutas y verduras' => 'Frutas y hortalizas',
        ];

        array_walk_recursive($config, static function (&$value) use ($legacyCopy): void {
            if (! is_string($value)) {
                return;
            }

            $value = preg_replace('/\b(NovusPOS)\s+Desktop\b/i', '$1', $value) ?? $value;
            $value = preg_replace('/\bNovusPOS\s+Enterprise\b/i', 'NovusPOS', $value) ?? $value;

            if (array_key_exists($value, $legacyCopy)) {
                $value = $legacyCopy[$value];
            }
        });

        $faqItems = data_get($config, 'copy.faq.items');
        if (is_array($faqItems)) {
            $faqIds = array_column($faqItems, 'id');
            $legacyFaqIds = ['sin-internet', 'venta-por-peso', 'requisitos'];
            if (
                count($faqItems) === count($legacyFaqIds)
                && count(array_intersect($legacyFaqIds, $faqIds)) === count($legacyFaqIds)
            ) {
                $defaultFaqItems = data_get(LandingDefaults::config(), 'copy.faq.items', []);
                $subscriptionFaq = collect($defaultFaqItems)->firstWhere('id', 'suscripcion');
                if (is_array($subscriptionFaq)) {
                    $config['copy']['faq']['items'][] = $subscriptionFaq;
                }
            }
        }

        $features = data_get($config, 'copy.features');
        if (
            is_array($features)
            && (int) ($features['catalogVersion'] ?? 0) < self::FEATURE_CATALOG_VERSION
            && is_array($features['items'] ?? null)
        ) {
            $items = $features['items'];
            $existingIds = array_filter(array_map(
                static fn ($item) => is_array($item) && is_string($item['id'] ?? null) ? $item['id'] : null,
                $items,
            ));
            $defaultFeatures = data_get(LandingDefaults::config(), 'copy.features.items', []);

            foreach (is_array($defaultFeatures) ? $defaultFeatures : [] as $feature) {
                if (
                    is_array($feature)
                    && in_array($feature['id'] ?? null, self::FEATURE_CATALOG_ADDITIONS, true)
                    && ! in_array($feature['id'], $existingIds, true)
                ) {
                    $items[] = $feature;
                    $existingIds[] = $feature['id'];
                }
            }

            $config['copy']['features']['catalogVersion'] = self::FEATURE_CATALOG_VERSION;
            $config['copy']['features']['items'] = array_values($items);
        }

        return $config;
    }

    /**
     * @return array<string, mixed>
     */
    public function uploadDownload(UploadedFile $file, ?string $version = null): array
    {
        Storage::disk('public')->makeDirectory(self::DOWNLOAD_DIR);
        Storage::disk('public')->putFileAs(self::DOWNLOAD_DIR, $file, self::DOWNLOAD_NAME);
        $sha512 = $this->sha512ForPath(self::DOWNLOAD_DIR.'/'.self::DOWNLOAD_NAME);

        $config = $this->getAdminConfig();
        unset($config['updatedAt']);

        $download = [
            'url' => url('/api/v1/landing/download'),
            'fileName' => $file->getClientOriginalName() ?: self::DOWNLOAD_NAME,
            'sizeBytes' => $file->getSize() ?: 0,
            'sha512' => $sha512,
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
        $disk = Storage::disk('public');

        abort_unless($disk->exists($path), 404, 'No hay instalador disponible.');

        $config = $this->getAdminConfig();
        $download = is_array($config['download'] ?? null) ? $config['download'] : [];
        $fileName = is_string($download['fileName'] ?? null) && $download['fileName'] !== ''
            ? $download['fileName']
            : self::DOWNLOAD_NAME;

        return response()->streamDownload(static function () use ($disk, $path): void {
            $stream = $disk->readStream($path);
            if (! is_resource($stream)) {
                throw new \RuntimeException('No se pudo leer el instalador publicado.');
            }

            try {
                fpassthru($stream);
            } finally {
                fclose($stream);
            }
        }, $fileName, [
            'Content-Type' => 'application/vnd.microsoft.portable-executable',
            'Content-Length' => (string) $disk->size($path),
        ]);
    }

    public function publishedUpdateVersion(): ?string
    {
        $download = $this->publishedDownload();
        $version = $download['version'] ?? null;
        if (!is_string($version)) {
            return null;
        }

        $version = trim($version);
        if (!$this->isValidUpdateVersion($version)) {
            return null;
        }

        $path = self::DOWNLOAD_DIR.'/'.self::DOWNLOAD_NAME;

        return Storage::disk('public')->exists($path) && $this->isValidSha512($download['sha512'] ?? null)
            ? $version
            : null;
    }

    public function updateManifestResponse(): Response
    {
        $download = $this->publishedDownload();
        $version = is_string($download['version'] ?? null) ? trim($download['version']) : '';
        $sha512 = $download['sha512'] ?? null;
        abort_unless(
            $this->isValidUpdateVersion($version) && $this->isValidSha512($sha512),
            404,
            'No hay una versión válida publicada para actualizar.',
        );

        $disk = Storage::disk('public');
        $path = self::DOWNLOAD_DIR.'/'.self::DOWNLOAD_NAME;
        abort_unless($disk->exists($path), 404, 'No hay instalador disponible.');

        $downloadUrl = url('/api/v1/landing/download');
        $manifest = [
            'version' => $version,
            'files' => [[
                'url' => $downloadUrl,
                'sha512' => $sha512,
                'size' => $disk->size($path),
            ]],
            'path' => $downloadUrl,
            'sha512' => $sha512,
            'releaseDate' => $download['updatedAt'] ?? now()->toISOString(),
        ];

        return response(Yaml::dump($manifest, 4, 2), 200, [
            'Content-Type' => 'text/yaml; charset=UTF-8',
            'Cache-Control' => 'no-store',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function publishedDownload(): array
    {
        $config = $this->getAdminConfig();

        return is_array($config['download'] ?? null) ? $config['download'] : [];
    }

    private function isValidUpdateVersion(string $version): bool
    {
        return preg_match(
            '/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/D',
            $version,
        ) === 1;
    }

    private function isValidSha512(mixed $digest): bool
    {
        if (!is_string($digest)) {
            return false;
        }

        $decoded = base64_decode($digest, true);

        return is_string($decoded) && strlen($decoded) === 64 && base64_encode($decoded) === $digest;
    }

    private function sha512ForPath(string $path): string
    {
        $stream = Storage::disk('public')->readStream($path);
        abort_unless(is_resource($stream), 500, 'No se pudo leer el instalador publicado.');

        $hashContext = hash_init('sha512');
        $bytesHashed = hash_update_stream($hashContext, $stream);
        fclose($stream);
        abort_if($bytesHashed === false, 500, 'No se pudo verificar el instalador publicado.');

        return base64_encode(hash_final($hashContext, true));
    }
}
