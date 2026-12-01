import type {
  BootstrapCompanyInput,
  BootstrapCompanyFieldErrors,
  BootstrapConfigureInput,
  BootstrapLoginInput,
  BootstrapLoginResult,
  BootstrapResult,
  BootstrapState,
  DeviceAccountSummary
} from '@shared/contracts'
import { CURRENCY_OPTIONS, TAX_ID_TYPE_OPTIONS } from '@shared/contracts'
import type { AccountDatabasePort } from '../../ports/account-database.port'
import type { BootstrapEnvironmentPort } from '../../ports/bootstrap-environment.port'
import type { CloudAccountPort, CloudIdentity, CloudOverview } from '../../ports/cloud-account.port'
import type { DeviceAccount, DeviceAccountRepository } from '../../ports/device-account.repository'
import type { DesktopPresenceService } from '../presence/desktop-presence.service'

interface PendingLogin {
  identity: CloudIdentity
  overview: CloudOverview
}

/** Orquesta el arranque por cuenta: login remoto, licencia, SQLite aislada y cierre con respaldo. */
export class BootstrapService {
  private pending: PendingLogin | null = null

  constructor(
    private readonly accounts: DeviceAccountRepository,
    private readonly cloud: CloudAccountPort,
    private readonly database: AccountDatabasePort,
    private readonly environment: BootstrapEnvironmentPort,
    private readonly presence: DesktopPresenceService
  ) {}

  async getState(): Promise<BootstrapState> {
    const config = this.accounts.load()
    const account = config.accounts.find((item) => item.id === config.activeAccountId)
    if (!account) {
      this.presence.setEnabled(false)
      return { needsBootstrap: true, account: null }
    }

    let remote: Awaited<ReturnType<CloudAccountPort['getOverview']>>
    try {
      remote = await this.cloud.getOverview(account.token)
    } catch (error) {
      this.presence.setEnabled(false)
      throw error
    }
    const now = new Date()
    let offline = false
    let remoteAccessDenied = false
    let reason: string | undefined

    if (remote.ok) {
      account.activationKey = remote.data.activationKey
      account.expiresAt = remote.data.dueAt
      account.planName = remote.data.planName
      account.organizationName = remote.data.organizationName || account.organizationName
      account.lastVerifiedAt = now.toISOString()
      if (remote.data.subscriptionStatus !== 'active') {
        reason = 'La suscripción no está activa en la landing.'
      }
    } else {
      offline = remote.isNetworkError === true
      remoteAccessDenied = !offline
      reason = remote.error
    }
    this.accounts.save(config)

    const expired = !account.expiresAt || new Date(`${account.expiresAt}T23:59:59`) < now
    const remotelyInactive = remote.ok && remote.data.subscriptionStatus !== 'active'
    const neverVerified = !account.lastVerifiedAt
    const needsReactivation =
      expired ||
      remotelyInactive ||
      remoteAccessDenied ||
      neverVerified ||
      (offline && !account.activationKey)
    this.presence.setEnabled(!needsReactivation)

    return {
      needsBootstrap: false,
      account: this.toSummary(
        account,
        offline,
        needsReactivation,
        remotelyInactive || remoteAccessDenied ? reason : undefined
      )
    }
  }

  async login(input: BootstrapLoginInput): Promise<BootstrapLoginResult> {
    const email = input.email.trim().toLowerCase()
    if (!email || !input.password) {
      return { success: false, error: 'Ingrese el correo y la contraseña de la landing.' }
    }

    const identity = await this.cloud.login(email, input.password)
    if (!identity.ok) return { success: false, error: identity.error }

    const overview = await this.cloud.getOverview(identity.data.token)
    if (!overview.ok) return { success: false, error: overview.error }

    this.pending = { identity: identity.data, overview: overview.data }

    const config = this.accounts.load()
    const existing = config.accounts.find((item) => item.id === identity.data.id)
    const hasLocalDatabase = Boolean(existing && this.database.exists(existing.dbPath))

    return {
      success: true,
      preview: {
        accountId: identity.data.id,
        email: identity.data.email,
        name: identity.data.name,
        organizationName: overview.data.organizationName || identity.data.organizationName,
        planName: overview.data.planName,
        subscriptionStatus: overview.data.subscriptionStatus,
        dueAt: overview.data.dueAt,
        activationKey: overview.data.activationKey,
        lastBackupAt: overview.data.lastBackupAt ?? null,
        online: true,
        hasLocalDatabase,
        existingCompany: hasLocalDatabase ? existing?.company : undefined,
        existingExpiresAt: hasLocalDatabase ? existing?.expiresAt : undefined
      }
    }
  }

  async configure(input: BootstrapConfigureInput): Promise<BootstrapResult> {
    const companyErrors = this.validateCompany(input.company)
    if (companyErrors) {
      return {
        success: false,
        error: 'Revise los campos marcados antes de continuar.',
        fieldErrors: companyErrors
      }
    }

    const pending =
      this.pending && this.pending.identity.email === input.email.trim().toLowerCase()
        ? this.pending
        : await this.resolveRemote(input)

    if (!pending) return { success: false, error: 'No se pudo validar la cuenta con la landing.' }

    const licenseError = this.validateLicense(pending.overview, input.activationKey)
    if (licenseError) return { success: false, error: licenseError }

    try {
      const setup = this.database.setup(
        pending.identity.id,
        {
          email: pending.identity.email,
          name: pending.identity.name,
          password: input.password
        },
        input.company
      )

      // Un equipo nuevo arranca vacío salvo que la cuenta ya tenga un respaldo
      // en la nube; en ese caso se restaura antes de mostrar el login local.
      if (setup.created) {
        await this.restoreCloudBackup(pending.identity, input.password, input.company, setup.dbPath)
      }
      this.database.syncAdminCredentials(
        setup.dbPath,
        {
          email: pending.identity.email,
          name: pending.identity.name,
          password: input.password
        },
        input.company
      )

      const config = this.accounts.load()
      const now = new Date().toISOString()
      const account: DeviceAccount = {
        id: pending.identity.id,
        email: pending.identity.email,
        name: pending.identity.name,
        organizationName: pending.overview.organizationName || pending.identity.organizationName,
        planName: pending.overview.planName,
        dbPath: setup.dbPath,
        token: pending.identity.token,
        activationKey: input.activationKey.trim().toUpperCase(),
        expiresAt: pending.overview.dueAt,
        activatedAt: now,
        lastVerifiedAt: now,
        company: input.company
      }
      const accounts = [...config.accounts.filter((item) => item.id !== account.id), account]
      this.accounts.save({ activeAccountId: account.id, accounts })

      // Dejar siempre una copia vigente en la API, asociada a esta cuenta.
      await this.publishBackup(account)
      this.presence.setEnabled(true)

      this.pending = null
      this.environment.switchAccountDatabase(setup.dbPath, false)
      return { success: true }
    } catch (error) {
      return { success: false, error: this.message(error) }
    }
  }

  async activate(input: { activationKey: string }): Promise<BootstrapResult> {
    const config = this.accounts.load()
    const account = config.accounts.find((item) => item.id === config.activeAccountId)
    if (!account) return { success: false, error: 'No hay una cuenta afiliada para activar.' }

    const remote = await this.cloud.getOverview(account.token)
    if (!remote.ok) {
      return { success: false, error: `Se requiere internet para activar: ${remote.error}` }
    }

    const licenseError = this.validateLicense(remote.data, input.activationKey)
    if (licenseError) return { success: false, error: licenseError }

    const now = new Date().toISOString()
    account.activationKey = input.activationKey.trim().toUpperCase()
    account.expiresAt = remote.data.dueAt
    account.planName = remote.data.planName
    account.activatedAt = now
    account.lastVerifiedAt = now
    this.accounts.save(config)
    this.presence.setEnabled(true)
    return { success: true }
  }

  async closeAccount(): Promise<BootstrapResult> {
    const config = this.accounts.load()
    const account = config.accounts.find((item) => item.id === config.activeAccountId)
    if (!account) return { success: false, error: 'No hay una cuenta afiliada para cerrar.' }
    this.presence.setEnabled(false)

    try {
      const backup = await this.environment.createAccountBackup(account)
      await this.cloud.uploadBackup(account.token, backup, backup.filePath).catch((error) => {
        console.warn('[bootstrap] No se pudo subir el respaldo al cerrar la cuenta:', error)
      })
    } catch (error) {
      return { success: false, error: `No se pudo generar el respaldo: ${this.message(error)}` }
    }

    await this.presence.disconnect(account)
    this.accounts.save({ ...config, activeAccountId: null })
    this.environment.switchAccountDatabase(null)
    return { success: true }
  }

  /**
   * Restaura el respaldo de la cuenta desde la API cuando la SQLite local es nueva.
   * Cualquier fallo (sin internet, 404, copia incompatible) deja la base vacía lista para usar.
   */
  private async restoreCloudBackup(
    identity: CloudIdentity,
    password: string,
    company: BootstrapCompanyInput,
    dbPath: string
  ): Promise<boolean> {
    const latest = await this.cloud.getLatestBackup(identity.token)
    if (!latest.ok || !latest.data) return false

    const destination = this.environment.getCloudBackupPath(dbPath)
    const downloaded = await this.cloud.downloadBackup(
      identity.token,
      destination,
      latest.data.sha256
    )
    if (!downloaded.ok) {
      console.warn('[bootstrap] No se pudo descargar el respaldo de la cuenta:', downloaded.error)
      return false
    }

    try {
      await this.environment.restoreAccountBackup(dbPath, downloaded.data.filePath)
      const localIdentity = { email: identity.email, name: identity.name, password }
      // Migraciones y datos de empresa de la configuración actual sobre la copia restaurada.
      this.database.setup(identity.id, localIdentity, company)
      return true
    } catch (error) {
      console.warn('[bootstrap] El respaldo remoto no se pudo restaurar:', error)
      return false
    }
  }

  /** Publica una copia local en la API con el token de la cuenta afiliada. */
  private async publishBackup(account: DeviceAccount): Promise<void> {
    try {
      const backup = await this.environment.createAccountBackup(account)
      await this.cloud.uploadBackup(account.token, backup, backup.filePath)
    } catch (error) {
      console.warn('[bootstrap] No se pudo publicar el respaldo de la cuenta:', error)
    }
  }

  private async resolveRemote(input: BootstrapConfigureInput): Promise<PendingLogin | null> {
    const identity = await this.cloud.login(input.email.trim().toLowerCase(), input.password)
    if (!identity.ok) return null
    const overview = await this.cloud.getOverview(identity.data.token)
    return overview.ok ? { identity: identity.data, overview: overview.data } : null
  }

  private validateCompany(company: BootstrapCompanyInput): BootstrapCompanyFieldErrors | null {
    const errors: BootstrapCompanyFieldErrors = {}

    if (!company.legalName.trim() && !company.tradeName.trim()) {
      errors.legalName = 'Ingrese la razón social o el nombre comercial.'
      errors.tradeName = 'Ingrese la razón social o el nombre comercial.'
    }
    if (!TAX_ID_TYPE_OPTIONS.some((option) => option.value === company.taxIdType)) {
      errors.taxIdType = 'Seleccione un tipo de identificación válido.'
    } else if (company.taxIdType !== 'NONE' && !company.taxId.trim()) {
      errors.taxId = 'El RIF es obligatorio para este tipo de identificación.'
    }
    if (!CURRENCY_OPTIONS.some((option) => option.code === company.currency)) {
      errors.currency = 'Seleccione una moneda soportada.'
    }
    if (!/^\d{4}$/.test(company.pin.trim())) {
      errors.pin = 'El PIN debe contener exactamente 4 dígitos.'
    }
    if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(company.email.trim())) {
      errors.email = 'Ingrese un correo de contacto válido.'
    }
    return Object.keys(errors).length ? errors : null
  }

  private validateLicense(overview: CloudOverview, enteredKey: string): string | null {
    const expected = overview.activationKey.trim().toUpperCase()
    const actual = enteredKey.trim().toUpperCase()
    if (!actual) return 'Ingrese la clave de activación.'
    if (actual !== expected) return 'La clave de activación no pertenece a esta suscripción.'
    if (overview.subscriptionStatus !== 'active') {
      return 'La suscripción no está activa. Regularícela en la landing e intente nuevamente.'
    }
    if (!overview.dueAt || new Date(`${overview.dueAt}T23:59:59`) < new Date()) {
      return 'La suscripción está vencida. Renuévela en la landing para continuar.'
    }
    return null
  }

  private toSummary(
    account: DeviceAccount,
    offline: boolean,
    needsReactivation: boolean,
    reason?: string
  ): DeviceAccountSummary {
    return {
      accountId: account.id,
      email: account.email,
      name: account.name,
      organizationName: account.organizationName,
      expiresAt: account.expiresAt,
      activated: Boolean(account.activatedAt),
      needsReactivation,
      lastVerifiedAt: account.lastVerifiedAt,
      offline,
      reason
    }
  }

  private message(error: unknown): string {
    return error instanceof Error ? error.message : 'Error inesperado al configurar la cuenta.'
  }
}
