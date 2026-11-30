import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type {
  DeviceAccount,
  DeviceAccountConfig,
  DeviceAccountRepository
} from '../../ports/device-account.repository'

const CONFIG_FILE = 'novuspos-device.json'

const EMPTY_CONFIG: DeviceAccountConfig = { activeAccountId: null, accounts: [] }

function isAccount(value: unknown): value is DeviceAccount {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<DeviceAccount>
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.email === 'string' &&
    typeof candidate.dbPath === 'string' &&
    typeof candidate.token === 'string' &&
    !!candidate.company &&
    typeof candidate.company === 'object'
  )
}

/** Guarda la cuenta afiliada y su licencia en un JSON local al usuario del sistema. */
export class JsonDeviceAccountRepository implements DeviceAccountRepository {
  private readonly filePath: string

  constructor() {
    const userData = app.getPath('userData')
    mkdirSync(userData, { recursive: true })
    this.filePath = join(userData, CONFIG_FILE)
  }

  load(): DeviceAccountConfig {
    if (!existsSync(this.filePath)) return { ...EMPTY_CONFIG, accounts: [] }

    try {
      const parsed = JSON.parse(readFileSync(this.filePath, 'utf8')) as Partial<DeviceAccountConfig>
      const accounts = Array.isArray(parsed.accounts) ? parsed.accounts.filter(isAccount) : []
      const activeAccountId =
        typeof parsed.activeAccountId === 'string' &&
        accounts.some((account) => account.id === parsed.activeAccountId)
          ? parsed.activeAccountId
          : null
      return { activeAccountId, accounts }
    } catch {
      return { ...EMPTY_CONFIG, accounts: [] }
    }
  }

  save(config: DeviceAccountConfig): void {
    mkdirSync(app.getPath('userData'), { recursive: true })
    writeFileSync(this.filePath, JSON.stringify(config, null, 2), 'utf8')
  }
}
