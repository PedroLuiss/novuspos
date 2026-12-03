import { randomBytes } from 'node:crypto'
import dgram from 'node:dgram'
import os from 'node:os'
import { IPC_CHANNELS, LAN_RPC_CHANNELS, type User } from '@shared/contracts'
import type { LanTerminalPort } from '../../ports/lan-terminal.port'
import {
  decryptLanMessage,
  deriveLanKey,
  encryptLanMessage,
  verifyLanDiscovery,
  type EncryptedLanMessage
} from '../system/lan-crypto'

const DISCOVERY_PORT = 3002
const DEFAULT_RPC_PORT = 3001
const REQUEST_TIMEOUT_MS = 5_000

interface LanRequest {
  accountId: string
  operation: 'ping' | 'rpc'
  channel?: string
  args?: unknown[]
  sessionId?: string
}

interface LanResponse {
  ok: boolean
  data?: unknown
  sessionId?: string
  error?: string
}

interface DiscoveryResponse {
  type?: string
  accountId?: string
  nonce?: string
  port?: number
  signature?: string
}

export class LanRpcClientAdapter implements LanTerminalPort {
  private readonly lanChannels = new Set<string>(LAN_RPC_CHANNELS)
  private accountId: string | null = null
  private activationKey: string | null = null
  private masterUrl: string | null = null
  private sessionId: string | null = null
  private currentUser: User | null = null
  private connected = false

  handles(channel: string): boolean {
    return this.lanChannels.has(channel)
  }

  async invoke(channel: string, args: unknown[]): Promise<unknown> {
    if (channel === IPC_CHANNELS.auth.getCurrentUser) return this.currentUser
    const isLogin = channel === IPC_CHANNELS.auth.login || channel === IPC_CHANNELS.auth.loginPin
    const isLogout = channel === IPC_CHANNELS.auth.logout
    const sessionId = this.sessionId
    if (!isLogin && !sessionId) {
      throw new Error('Inicie sesión con un usuario registrado en la Caja Maestra.')
    }

    if (isLogout) {
      this.sessionId = null
      this.currentUser = null
      try {
        await this.ensureConnected()
        await this.request({
          accountId: this.requireAccountId(),
          operation: 'rpc',
          channel,
          args,
          sessionId: sessionId ?? undefined
        })
      } catch (error) {
        console.warn('[lan] No se pudo revocar la sesión remota al cerrar sesión:', error)
      }
      return
    }

    await this.ensureConnected()

    const result = await this.request({
      accountId: this.requireAccountId(),
      operation: 'rpc',
      channel,
      args,
      sessionId: isLogin ? undefined : (sessionId ?? undefined)
    })

    if (isLogin) {
      const loginResult = result.data as { success?: boolean; user?: User } | undefined
      this.sessionId = result.sessionId ?? null
      this.currentUser = loginResult?.success ? (loginResult.user ?? null) : null
    }
    return result.data
  }

  async connectToMaster(
    accountId: string,
    activationKey: string,
    masterAddress?: string
  ): Promise<string> {
    this.configure(accountId, activationKey, masterAddress)
    await this.ensureConnected()
    if (!this.masterUrl) throw new Error('No se pudo identificar la Caja Maestra.')
    return this.masterUrl
  }

  configure(accountId: string, activationKey: string, masterAddress?: string | null): void {
    this.accountId = accountId
    this.activationKey = activationKey
    this.masterUrl = masterAddress?.trim() ? this.normalizeAddress(masterAddress) : null
    this.connected = false
    this.sessionId = null
    this.currentUser = null
  }

  clear(): void {
    this.accountId = null
    this.activationKey = null
    this.masterUrl = null
    this.connected = false
    this.sessionId = null
    this.currentUser = null
  }

  private async request(request: LanRequest): Promise<LanResponse> {
    const url = this.masterUrl
    const accountId = this.accountId
    const activationKey = this.activationKey
    if (!url || !accountId || !activationKey) {
      throw new Error('No hay una conexión configurada con la Caja Maestra.')
    }

    const key = deriveLanKey(activationKey, accountId)
    try {
      const encrypted = encryptLanMessage(request, key)
      const response = await fetch(`${url}/rpc`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(encrypted),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      })
      const envelope = (await response.json()) as EncryptedLanMessage
      const result = decryptLanMessage<LanResponse>(envelope, key)
      if (!response.ok || !result.ok) {
        throw new Error(result.error ?? `La Caja Maestra respondió HTTP ${response.status}.`)
      }
      this.connected = true
      return result
    } catch (error) {
      this.connected = false
      const failure = error instanceof Error ? error : new Error(String(error))
      if (
        failure.name === 'AbortError' ||
        failure.name === 'TimeoutError' ||
        /fetch failed|ECONNREFUSED|ENOTFOUND/i.test(failure.message)
      ) {
        throw new Error('No se pudo conectar con la Caja Maestra en la red local.')
      }
      throw failure
    } finally {
      key.fill(0)
    }
  }

  private async ensureConnected(): Promise<void> {
    if (this.connected) return
    const accountId = this.requireAccountId()
    const activationKey = this.activationKey
    if (!activationKey) throw new Error('La terminal no tiene una KEY de afiliación LAN.')

    if (this.masterUrl) {
      try {
        await this.request({ accountId, operation: 'ping' })
        return
      } catch (error) {
        if (!(error instanceof Error) || !error.message.startsWith('No se pudo conectar')) {
          throw error
        }
        this.masterUrl = null
      }
    }

    this.masterUrl = await this.discoverMaster(accountId, activationKey)
    await this.request({ accountId, operation: 'ping' })
  }

  private async discoverMaster(accountId: string, activationKey: string): Promise<string> {
    const nonce = randomBytes(16).toString('hex')
    const request = JSON.stringify({ type: 'discover', accountId, nonce })
    const broadcasts = this.broadcastAddresses()

    return new Promise((resolve, reject) => {
      const socket = dgram.createSocket('udp4')
      const timer = setTimeout(() => {
        socket.close()
        reject(
          new Error(
            'No se encontró la Caja Maestra. Revise que ambas computadoras estén en la misma red Wi-Fi o ingrese su dirección IP.'
          )
        )
      }, 2_500)

      socket.on('error', (error) => {
        clearTimeout(timer)
        socket.close()
        reject(new Error(`No se pudo buscar la Caja Maestra: ${error.message}`))
      })
      socket.on('message', (message, remote) => {
        let response: DiscoveryResponse
        try {
          response = JSON.parse(message.toString()) as DiscoveryResponse
        } catch {
          return
        }
        const port = response.port ?? DEFAULT_RPC_PORT
        if (
          response.type !== 'master' ||
          response.accountId !== accountId ||
          response.nonce !== nonce ||
          !response.signature ||
          !verifyLanDiscovery(
            response.signature,
            activationKey,
            accountId,
            nonce,
            remote.address,
            port
          )
        ) {
          return
        }
        clearTimeout(timer)
        socket.close()
        resolve(`http://${remote.address}:${port}`)
      })
      socket.bind(0, () => {
        try {
          socket.setBroadcast(true)
          for (const address of broadcasts) {
            socket.send(request, DISCOVERY_PORT, address)
          }
        } catch (error) {
          clearTimeout(timer)
          socket.close()
          reject(error)
        }
      })
    })
  }

  private broadcastAddresses(): string[] {
    const addresses = new Set<string>(['255.255.255.255'])
    for (const records of Object.values(os.networkInterfaces())) {
      for (const record of records ?? []) {
        if (record.family !== 'IPv4' || record.internal) continue
        const address = record.address.split('.').map(Number)
        const mask = record.netmask.split('.').map(Number)
        if (address.length !== 4 || mask.length !== 4) continue
        const broadcast = address.map((part, index) => part | (~mask[index] & 255))
        addresses.add(broadcast.join('.'))
      }
    }
    return [...addresses]
  }

  private normalizeAddress(address: string): string {
    const input = /^[a-z]+:\/\//i.test(address) ? address : `http://${address}`
    const url = new URL(input)
    if (
      url.protocol !== 'http:' ||
      url.username ||
      url.password ||
      url.pathname !== '/' ||
      url.search ||
      url.hash
    ) {
      throw new Error('Ingrese la dirección local de la Caja Maestra, por ejemplo 192.168.1.10.')
    }
    if (!url.port) url.port = String(DEFAULT_RPC_PORT)
    return url.origin
  }

  private requireAccountId(): string {
    if (!this.accountId) throw new Error('La terminal no está afiliada a una cuenta LAN.')
    return this.accountId
  }
}
