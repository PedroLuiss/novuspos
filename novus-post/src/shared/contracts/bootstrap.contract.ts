/**
 * Contrato compartido del arranque de NovusPOS por cuenta de la landing.
 * Fuente única de verdad entre `main`, `preload` y `renderer`.
 * No contiene Electron, SQLite ni React.
 */
import type { CurrencyCode, TaxIdType } from './settings.contract'

/**
 * Datos de empresa/bodega solicitados al configurar una cuenta nueva.
 * Reglas: razón social o nombre comercial, correo válido y PIN de 4 dígitos;
 * el RIF se exige salvo que el tipo sea NONE. El resto de datos es opcional.
 */
export interface BootstrapCompanyInput {
  legalName: string
  tradeName: string
  taxIdType: TaxIdType
  taxId: string
  taxRegime: string
  ownerName: string
  ownerTaxId: string
  address: string
  district: string
  city: string
  state: string
  municipality: string
  parish: string
  country: string
  postalCode: string
  currency: CurrencyCode
  email: string
  phone: string
  mobile: string
  website: string
  branch: string
  station: string
  /** PIN de 4 dígitos para el ADMIN local creado en la SQLite de la cuenta. */
  pin: string
}

export type BootstrapCompanyFieldErrors = Partial<Record<keyof BootstrapCompanyInput, string>>

export interface BootstrapLoginInput {
  email: string
  password: string
}

export interface BootstrapConfigureInput extends BootstrapLoginInput {
  activationKey: string
  company: BootstrapCompanyInput
  nodeRole?: 'master' | 'satellite'
  masterAddress?: string
}

/** Datos de la cuenta devueltos por la API de la landing (respuesta plana de Laravel). */
export interface CloudAccountPreview {
  accountId: string
  email: string
  name: string
  organizationName: string
  planName: string
  subscriptionStatus: string
  dueAt: string | null
  activationKey: string | null
  lastBackupAt: string | null
  online: boolean
  /** `true` si este equipo ya tiene la SQLite de esta cuenta (revinculación). */
  hasLocalDatabase: boolean
  /** Configuración de empresa guardada localmente, para precargar el formulario. */
  existingCompany?: Partial<BootstrapCompanyInput>
  /** Fecha de vencimiento registrada localmente en la última verificación. */
  existingExpiresAt?: string | null
  /** Rol LAN que ya tenía esta instalación, si está configurada. */
  existingNodeRole?: 'master' | 'satellite'
  existingMasterAddress?: string | null
  /** Caja Maestra de esta cuenta encontrada en la red local al iniciar sesión. */
  discoveredMasterAddress?: string | null
}

export type BootstrapLoginResult =
  { success: true; preview: CloudAccountPreview } | { success: false; error: string }

/** Resumen de la cuenta afiliada que ve el renderer antes del login local. */
export interface DeviceAccountSummary {
  accountId: string
  email: string
  name: string
  organizationName: string
  expiresAt: string | null
  subscriptionStatus?: string | null
  activated: boolean
  needsReactivation: boolean
  lastVerifiedAt: string | null
  offline: boolean
  reason?: string
}

export interface BootstrapState {
  needsBootstrap: boolean
  account: DeviceAccountSummary | null
  reauthenticationRequired?: boolean
}

export interface BootstrapResult {
  success: boolean
  error?: string
  fieldErrors?: BootstrapCompanyFieldErrors
}

export interface BootstrapApi {
  getState(): Promise<BootstrapState>
  login(input: BootstrapLoginInput): Promise<BootstrapLoginResult>
  configure(input: BootstrapConfigureInput): Promise<BootstrapResult>
  activate(input: { activationKey: string }): Promise<BootstrapResult>
  closeAccount(): Promise<BootstrapResult>
  onReauthenticationRequired(callback: () => void): () => void
}
