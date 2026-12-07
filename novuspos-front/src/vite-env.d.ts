/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string
  readonly VITE_AUTH_MODE?: 'demo' | 'api'
  /** URL Laravel que inicia OAuth con Google y devuelve al portal con sesión válida. */
  readonly VITE_GOOGLE_AUTH_URL?: string
  /** Ruta opcional de Laravel para la tasa; vacío usa la API pública del BCV. */
  readonly VITE_EXCHANGE_RATE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
