import type { BootstrapCompanyInput } from '@shared/contracts'

export interface AccountDatabaseSetupResult {
  dbPath: string
  created: boolean
}

/** Aislamiento de persistencia por cuenta (SQLite local). */
export interface AccountDatabasePort {
  setup(
    accountId: string,
    identity: { email: string; name: string; password: string },
    company: BootstrapCompanyInput
  ): AccountDatabaseSetupResult
  /** Indica si la SQLite de la cuenta ya existe en este equipo. */
  exists(dbPath: string): boolean
}
