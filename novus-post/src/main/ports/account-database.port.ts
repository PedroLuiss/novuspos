import type { BootstrapCompanyInput } from '@shared/contracts'

export interface AccountDatabaseSetupResult {
  dbPath: string
  created: boolean
}

/** Aislamiento de persistencia por cuenta (SQLite local). */
export interface AccountDatabasePort {
  getPath(accountId: string): string
  getCompany(dbPath: string, adminEmail: string): Partial<BootstrapCompanyInput> | null
  setup(
    accountId: string,
    identity: { email: string; name: string; password: string },
    company: BootstrapCompanyInput
  ): AccountDatabaseSetupResult
  exists(dbPath: string): boolean
  /**
   * Alinea el ADMIN local con las credenciales de la landing al restaurar una
   * base que proviene de otro equipo (donde el PIN pudo ser distinto).
   */
  syncAdminCredentials(
    dbPath: string,
    identity: { email: string; name: string; password: string },
    company: BootstrapCompanyInput
  ): void
}
