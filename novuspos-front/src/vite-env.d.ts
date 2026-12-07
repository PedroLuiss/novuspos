/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string
  readonly VITE_AUTH_MODE?: 'demo' | 'api'
  /** URL Laravel que inicia OAuth con Google y devuelve al portal con sesión válida. */
  readonly VITE_GOOGLE_AUTH_URL?: string
  /** Ruta opcional de Laravel para la tasa; vacío usa la API pública del BCV. */
  readonly VITE_EXCHANGE_RATE_API_URL?: string
  /** Activa la conexión WebSocket con Reverb (solo en entornos con servidor real). */
  readonly VITE_REVERB_ENABLED?: string
  readonly VITE_REVERB_APP_KEY?: string
  readonly VITE_REVERB_HOST?: string
  readonly VITE_REVERB_PORT?: string
  readonly VITE_REVERB_SCHEME?: 'http' | 'https'
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
