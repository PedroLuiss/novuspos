import { JsonDeviceAccountRepository } from './adapters/persistence/device-account.json'
import { LaravelDesktopPresenceAdapter } from './adapters/remote/laravel-desktop-presence.adapter'
import { DesktopPresenceService } from './domain/presence/desktop-presence.service'

let instance: DesktopPresenceService | null = null

/** Singleton de presencia: sobrevive a la reconstrucción de handlers IPC. */
export function getDesktopPresence(): DesktopPresenceService {
  if (!instance) {
    instance = new DesktopPresenceService(
      new JsonDeviceAccountRepository(),
      new LaravelDesktopPresenceAdapter()
    )
  }
  return instance
}
