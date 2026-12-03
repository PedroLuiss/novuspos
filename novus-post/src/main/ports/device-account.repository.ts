import type { BootstrapCompanyInput } from '@shared/contracts'

/** Cuenta afiliada persistida en el equipo (configuración de arranque). */
export interface DeviceAccount {
  id: string
  email: string
  name: string
  organizationName: string
  planName: string
  dbPath: string
  token: string
  activationKey: string | null
  expiresAt: string | null
  subscriptionStatus?: string | null
  activatedAt: string | null
  lastVerifiedAt: string | null
  requiresReauthentication?: boolean
  nodeRole?: 'master' | 'satellite'
  masterAddress?: string | null
  company: BootstrapCompanyInput
}

export interface DeviceAccountConfig {
  activeAccountId: string | null
  accounts: DeviceAccount[]
}

/** Persistencia de la configuración de arranque (JSON bajo `userData`). */
export interface DeviceAccountRepository {
  load(): DeviceAccountConfig
  save(config: DeviceAccountConfig): void
}
