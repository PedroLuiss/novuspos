import { randomInt } from 'node:crypto'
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
import type { LanTerminalPort } from '../../ports/lan-terminal.port'
import type { DesktopPresenceService } from '../presence/desktop-presence.service'

interface PendingLogin {
  identity: CloudIdentity
  overview: CloudOverview
  previewBackupPath?: string
}

/** Orquesta el arranque por cuenta: login remoto, licencia, SQLite aislada y cierre con respaldo. */
export class BootstrapService {
  private pending: PendingLogin | null = null

  constructor(
    private readonly accounts: DeviceAccountRepository,
    private readonly cloud: CloudAccountPort,
    private readonly database: AccountDatabasePort,
    private readonly environment: BootstrapEnvironmentPort,
    private readonly presence: DesktopPresenceService,
    private readonly lanTerminal: LanTerminalPort
  ) {}

  async getState(): Promise<BootstrapState> {
    const config = this.accounts.load()
    const account = config.accounts.find((item) => item.id === config.activeAccountId)
    if (!account) {
      this.presence.setEnabled(false)
      return { needsBootstrap: true, account: null }
    }
    if (account.requiresReauthentication) {
      this.presence.setEnabled(false)
      return {
        needsBootstrap: true,
        account: this.toSummary(account, false, false),
        reauthenticationRequired: true
      }
    }

    let remote: Awaited<ReturnType<CloudAccountPort['getOverview']>>
    try {
      remote = await this.cloud.getOverview(account.token)
    } catch (error) {
      this.presence.setEnabled(false)
      throw error
    }
    if (!remote.ok && remote.authRejected) {
      this.presence.setEnabled(false)
      return {
        needsBootstrap: true,
        account: this.toSummary(account, false, false, remote.error),
        reauthenticationRequired: true
      }
    }
    const now = new Date()
    let offline = false
    let remoteAccessDenied = false
    let reason: string | undefined

    if (remote.ok) {
      this.presence.allowToken(account.token)
      account.activationKey = remote.data.activationKey
      account.expiresAt = remote.data.dueAt
      account.subscriptionStatus = remote.data.subscriptionStatus
      account.planName = remote.data.planName
      account.organizationName = remote.data.organizationName || account.organizationName
      account.lastVerifiedAt = now.toISOString()
      if (!['active', 'pending_review'].includes(remote.data.subscriptionStatus)) {
        reason = 'La suscripción no está activa en la landing.'
      }
    } else {
      offline = remote.isNetworkError === true
      remoteAccessDenied = !offline
      reason = remote.error
    }
    this.accounts.save(config)

    const pendingReview = remote.ok && remote.data.subscriptionStatus === 'pending_review'
    const expired =
      !pendingReview && (!account.expiresAt || new Date(`${account.expiresAt}T23:59:59`) < now)
    const remotelyInactive =
      remote.ok && !['active', 'pending_review'].includes(remote.data.subscriptionStatus)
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

    const config = this.accounts.load()
    const existing = config.accounts.find((item) => item.id === identity.data.id)
    const dbPath = this.database.getPath(identity.data.id)
    const hasLocalDatabase = this.database.exists(dbPath)
    const databaseCompany = hasLocalDatabase
      ? this.database.getCompany(dbPath, identity.data.email)
      : null
    let existingCompany: Partial<BootstrapCompanyInput> | undefined = {
      ...existing?.company,
      ...databaseCompany
    }
    if (Object.keys(existingCompany).length === 0) existingCompany = undefined

    const shouldSearchForMaster = !existing || existing.nodeRole === 'satellite'
    const activationKey = overview.data.activationKey
    let discoveredMasterAddress: string | null = null
    if (
      shouldSearchForMaster &&
      activationKey &&
      !this.validateLicense(overview.data, activationKey)
    ) {
      const onlineDevices = await this.cloud.getOnlineDesktopAddresses(identity.data.token)
      if (onlineDevices.ok) {
        discoveredMasterAddress = await this.lanTerminal.findMaster(
          identity.data.id,
          activationKey,
          existing?.masterAddress,
          onlineDevices.data
        )
      } else if (onlineDevices.authRejected) {
        return { success: false, error: onlineDevices.error }
      } else {
        console.warn(
          '[bootstrap] No se pudieron consultar equipos LAN afiliados:',
          onlineDevices.error
        )
        discoveredMasterAddress = await this.lanTerminal.findMaster(identity.data.id, activationKey)
      }
    }

    let previewBackupPath: string | undefined
    if (!hasLocalDatabase && !discoveredMasterAddress) {
      try {
        previewBackupPath =
          (await this.downloadCloudBackupForPreview(identity.data, dbPath)) ?? undefined
        if (previewBackupPath) {
          const backupCompany = this.database.getCompany(previewBackupPath, identity.data.email)
          existingCompany = { ...existingCompany, ...backupCompany }
        }
      } catch (error) {
        return {
          success: false,
          error: `No se pudieron cargar los datos empresariales del respaldo de la cuenta. ${this.message(error)}`
        }
      }
    }

    this.pending = { identity: identity.data, overview: overview.data, previewBackupPath }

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
        existingCompany,
        existingExpiresAt: hasLocalDatabase ? existing?.expiresAt : undefined,
        existingNodeRole: existing?.nodeRole ?? 'master',
        existingMasterAddress: existing?.masterAddress ?? null,
        discoveredMasterAddress
      }
    }
  }

  async configure(input: BootstrapConfigureInput): Promise<BootstrapResult> {
    let pending: PendingLogin | null
    if (this.pending && this.pending.identity.email === input.email.trim().toLowerCase()) {
      const overview = await this.cloud.getOverview(this.pending.identity.token)
      if (!overview.ok) return { success: false, error: overview.error }
      pending = {
        identity: this.pending.identity,
        overview: overview.data,
        previewBackupPath: this.pending.previewBackupPath
      }
    } else {
      pending = await this.resolveRemote(input)
    }

    if (!pending) return { success: false, error: 'No se pudo validar la cuenta con la landing.' }
    this.pending = pending

    const config = this.accounts.load()
    const existing = config.accounts.find((item) => item.id === pending.identity.id)
    const nodeRole = input.nodeRole ?? existing?.nodeRole ?? 'master'
    if (nodeRole !== 'master' && nodeRole !== 'satellite') {
      return { success: false, error: 'Seleccione un tipo de caja válido.' }
    }

    const company =
      nodeRole === 'satellite'
        ? this.completeSatelliteCompany(input.company, pending)
        : input.company
    const companyErrors = this.validateCompany(company)
    if (companyErrors) {
      return {
        success: false,
        error: 'Revise los campos marcados antes de continuar.',
        fieldErrors: companyErrors
      }
    }

    const activationKey =
      pending.overview.subscriptionStatus === 'pending_review'
        ? (pending.overview.activationKey ?? '')
        : input.activationKey
    const licenseError = this.validateLicense(pending.overview, activationKey)
    if (licenseError) return { success: false, error: licenseError }

    let masterAddress: string | null = null
    if (nodeRole === 'satellite') {
      try {
        masterAddress = await this.lanTerminal.connectToMaster(
          pending.identity.id,
          activationKey,
          input.masterAddress ?? existing?.masterAddress ?? undefined
        )
      } catch (error) {
        return {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : 'No se pudo verificar la conexión con la Caja Maestra.'
        }
      }
    } else {
      this.lanTerminal.clear()
    }
    const dbPath = this.database.getPath(pending.identity.id)
    const hasLocalDatabase = this.database.exists(dbPath)

    try {
      if (!hasLocalDatabase) {
        if (nodeRole === 'master' && pending.previewBackupPath) {
          await this.environment.restoreAccountBackup(dbPath, pending.previewBackupPath)
        } else {
          this.environment.removeAccountDatabase(dbPath)
          if (nodeRole === 'master') await this.restoreCloudBackup(pending.identity, dbPath)
        }
      }

      const setup = this.database.setup(
        pending.identity.id,
        {
          email: pending.identity.email,
          name: pending.identity.name,
          password: input.password
        },
        company
      )
      this.database.syncAdminCredentials(
        setup.dbPath,
        {
          email: pending.identity.email,
          name: pending.identity.name,
          password: input.password
        },
        company
      )

      const now = new Date().toISOString()
      const account: DeviceAccount = {
        id: pending.identity.id,
        email: pending.identity.email,
        name: pending.identity.name,
        organizationName: pending.overview.organizationName || pending.identity.organizationName,
        planName: pending.overview.planName,
        dbPath: setup.dbPath,
        token: pending.identity.token,
        activationKey: activationKey.trim().toUpperCase(),
        expiresAt: pending.overview.dueAt,
        subscriptionStatus: pending.overview.subscriptionStatus,
        activatedAt: now,
        lastVerifiedAt: now,
        nodeRole,
        masterAddress,
        company
      }
      if (nodeRole === 'master') await this.publishBackup(account)

      const accounts = [...config.accounts.filter((item) => item.id !== account.id), account]
      this.accounts.save({ activeAccountId: account.id, accounts })
      this.presence.allowToken(account.token)

      this.presence.setEnabled(true)

      this.pending = null
      this.environment.switchAccountDatabase(setup.dbPath, false)
      return { success: true }
    } catch (error) {
      if (!hasLocalDatabase) {
        try {
          this.environment.removeAccountDatabase(dbPath)
        } catch (cleanupError) {
          console.error(
            '[bootstrap] No se pudo limpiar la base parcial de la cuenta:',
            cleanupError
          )
        }
      }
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

    const activationKey =
      remote.data.subscriptionStatus === 'pending_review'
        ? (remote.data.activationKey ?? '')
        : input.activationKey
    const licenseError = this.validateLicense(remote.data, activationKey)
    if (licenseError) return { success: false, error: licenseError }

    const now = new Date().toISOString()
    account.activationKey = activationKey.trim().toUpperCase()
    account.expiresAt = remote.data.dueAt
    account.subscriptionStatus = remote.data.subscriptionStatus
    account.planName = remote.data.planName
    account.activatedAt = now
    account.lastVerifiedAt = now
    this.accounts.save(config)
    this.presence.allowToken(account.token)
    this.presence.setEnabled(true)
    return { success: true }
  }

  async closeAccount(): Promise<BootstrapResult> {
    const config = this.accounts.load()
    const account = config.accounts.find((item) => item.id === config.activeAccountId)
    if (!account) return { success: false, error: 'No hay una cuenta afiliada para cerrar.' }
    this.presence.setEnabled(false)

    if ((account.nodeRole ?? 'master') === 'master') {
      try {
        await this.publishBackup(account)
      } catch (error) {
        this.presence.setEnabled(true)
        return {
          success: false,
          error: `No se pudo asegurar el respaldo en la nube; la afiliación y la base local se conservaron. ${this.message(error)}`
        }
      }
    }

    await this.presence.disconnect(account)
    try {
      this.accounts.save({
        activeAccountId: null,
        accounts: config.accounts.filter((item) => item.id !== account.id)
      })
    } catch (error) {
      this.presence.setEnabled(true)
      return {
        success: false,
        error: `No se pudo cerrar la afiliación; la base local se conservó. ${this.message(error)}`
      }
    }
    this.lanTerminal.clear()

    try {
      this.environment.removeAccountDatabase(account.dbPath)
    } catch (error) {
      let recoveryMessage = ''
      try {
        this.accounts.save(config)
      } catch (restoreError) {
        console.error('[bootstrap] No se pudo restaurar la afiliación local:', restoreError)
        recoveryMessage = ' No se pudo restaurar el vínculo local; vuelva a afiliar la cuenta.'
      }
      if (!recoveryMessage) {
        try {
          this.environment.switchAccountDatabase(account.dbPath, false)
        } catch (rebuildError) {
          console.error('[bootstrap] No se pudo reabrir la base afiliada:', rebuildError)
          recoveryMessage = ' No se pudo reabrir la base; reinicie la aplicación.'
        }
      }
      this.presence.setEnabled(true)
      return {
        success: false,
        error: `No se pudo eliminar la base local; se intentó conservar la afiliación. ${this.message(error)}${recoveryMessage}`
      }
    }
    return { success: true }
  }

  /**
   * Restaura el respaldo de la cuenta cuando no hay una base local afiliada.
   * Solo la ausencia confirmada de respaldos inicia una base limpia; fallos de descarga/restauración bloquean el alta.
   */
  private async restoreCloudBackup(identity: CloudIdentity, dbPath: string): Promise<void> {
    const latest = await this.cloud.getLatestBackup(identity.token)
    if (!latest.ok) throw new Error(latest.error)
    if (!latest.data) return

    const destination = this.environment.getCloudBackupPath(dbPath)
    const downloaded = await this.cloud.downloadBackup(
      identity.token,
      destination,
      latest.data.sha256
    )
    if (!downloaded.ok) {
      throw new Error(downloaded.error)
    }

    await this.environment.restoreAccountBackup(dbPath, downloaded.data.filePath)
  }

  private async downloadCloudBackupForPreview(
    identity: CloudIdentity,
    dbPath: string
  ): Promise<string | null> {
    const latest = await this.cloud.getLatestBackup(identity.token)
    if (!latest.ok) throw new Error(latest.error)
    if (!latest.data) return null

    const destination = this.environment.getCloudBackupPath(dbPath)
    const downloaded = await this.cloud.downloadBackup(
      identity.token,
      destination,
      latest.data.sha256
    )
    if (!downloaded.ok) throw new Error(downloaded.error)
    return downloaded.data.filePath
  }

  /** Publica y confirma una copia local en la API con el token de la cuenta afiliada. */
  private async publishBackup(account: DeviceAccount): Promise<void> {
    const backup = await this.environment.createAccountBackup(account)
    await this.cloud.uploadBackup(account.token, backup, backup.filePath)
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

  private completeSatelliteCompany(
    company: BootstrapCompanyInput,
    pending: PendingLogin
  ): BootstrapCompanyInput {
    const organizationName =
      pending.overview.organizationName ||
      pending.identity.organizationName ||
      pending.identity.name ||
      pending.identity.email
    return {
      ...company,
      legalName: company.legalName.trim() || organizationName,
      tradeName: company.tradeName.trim() || organizationName,
      taxIdType: company.taxIdType === 'RIF' && !company.taxId.trim() ? 'NONE' : company.taxIdType,
      email: company.email.trim() || pending.identity.email,
      pin: /^\d{4}$/.test(company.pin.trim()) ? company.pin.trim() : String(randomInt(1000, 10_000))
    }
  }

  private validateLicense(overview: CloudOverview, enteredKey: string): string | null {
    const expected = overview.activationKey?.trim().toUpperCase()
    const actual = enteredKey.trim().toUpperCase()
    if (!actual) return 'Ingrese la clave de activación.'
    if (!expected)
      return 'La suscripción no tiene una KEY activa. Registre un pago válido en la landing.'
    if (actual !== expected) return 'La clave de activación no pertenece a esta suscripción.'
    if (!['active', 'pending_review'].includes(overview.subscriptionStatus)) {
      return 'La suscripción no está activa. Regularícela en la landing e intente nuevamente.'
    }
    if (
      overview.subscriptionStatus === 'active' &&
      (!overview.dueAt || new Date(`${overview.dueAt}T23:59:59`) < new Date())
    ) {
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
      subscriptionStatus: account.subscriptionStatus ?? null,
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
