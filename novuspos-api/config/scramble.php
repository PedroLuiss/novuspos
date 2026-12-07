<?php

return [
    'api_path' => 'api/v1',
    'info' => [
        'version' => env('API_VERSION', '1.0.0'),
        'description' => <<<'MARKDOWN'
Documentación OpenAPI de NovusPOS. Las etiquetas separan operaciones consumidas por la aplicación de escritorio, la web y los endpoints compartidos. La interfaz se restringe a entorno local por defecto.
MARKDOWN,
    ],
    'ui' => [
        'title' => 'NovusPOS API',
    ],
    'security_strategy' => \Dedoc\Scramble\SecurityDocumentation\MiddlewareAuthSecurityStrategy::class,
];
