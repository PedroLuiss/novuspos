import type { DeviceAccountRepository } from '../../ports/device-account.repository'
import type { DesktopPresenceService } from '../presence/desktop-presence.service'

/** Bloquea la cuenta local si Laravel revoca su token afiliado, sin borrar datos locales. */
export class AffiliateAuthService {
  constructor(
    private readonly accounts: DeviceAccountRepository,
    private readonly presence: DesktopPresenceService,
    private readonly onReauthenticationRequired: () => void
  ) {}

  handleRejectedToken(token: string): void {
    const config = this.accounts.load()
    const account = config.accounts.find(
      (item) => item.id === config.activeAccountId && item.token === token
    )
    if (!account) return

    this.presence.pauseForRejectedToken(token)
    if (account.requiresReauthentication) return

    account.requiresReauthentication = true
    try {
      this.accounts.save(config)
    } catch (error) {
      console.error('[bootstrap] No se pudo guardar el estado de reautenticación:', error)
    }

    console.warn(
      '[bootstrap] Token de la cuenta afiliada rechazado; se requiere iniciar sesión de nuevo.'
    )
    this.onReauthenticationRequired()
  }
}
