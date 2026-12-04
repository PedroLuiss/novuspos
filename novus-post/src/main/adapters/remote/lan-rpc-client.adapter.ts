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

  async findMaster(
    accountId: string,
    activationKey: string,
    knownAddress?: string | null,
    candidateAddresses: string[] = []
  ): Promise<string | null> {
    if (knownAddress?.trim()) {
      let address: string | null = null
      try {
        address = this.normalizeAddress(knownAddress)
      } catch {
        address = null
      }
      if (address && (await this.probeMaster(address, accountId, activationKey))) return address
    }

    for (const candidate of candidateAddresses) {
      try {
        const address = this.normalizeAddress(candidate)
        if (!this.isPrivateIpv4Url(address)) continue
        if (await this.probeMaster(address, accountId, activationKey)) return address
      } catch {
        continue
      }
    }

    try {
      return await this.discoverMaster(accountId, activationKey)
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('No se encontró la Caja Maestra')) {
        return null
      }
      throw error
    }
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

    const discovered = await new Promise<string | null>((resolve) => {
      const socket = dgram.createSocket('udp4')
      let bound = false
      let settled = false
      let timer: ReturnType<typeof setTimeout> | null = null
      const finish = (address: string | null): void => {
        if (settled) return
        settled = true
        if (timer) clearTimeout(timer)
        if (bound) socket.close()
        resolve(address)
      }

      socket.on('error', (error) => {
        console.warn(
          `[lan] No se pudo usar difusión UDP para descubrir la Caja Maestra: ${error.message}`
        )
        finish(null)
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
        finish(`http://${remote.address}:${port}`)
      })
      socket.bind(0, () => {
        bound = true
        timer = setTimeout(() => finish(null), 1_500)
        try {
          socket.setBroadcast(true)
          for (const address of broadcasts) {
            socket.send(request, DISCOVERY_PORT, address)
          }
        } catch (error) {
          console.warn(
            '[lan] No se pudo enviar difusión UDP para descubrir la Caja Maestra:',
            error
          )
          finish(null)
        }
      })
    })

    if (discovered) return discovered

    const scanned = await this.scanPrivateSubnets(accountId, activationKey)
    if (scanned) return scanned
    throw new Error(
      'No se encontró la Caja Maestra en esta red local. Compruebe que ambas computadoras estén en la misma red y permita NovusPOS en el firewall de Windows para redes privadas; también puede ingresar la IP de la Maestra.'
    )
  }

  private async scanPrivateSubnets(
    accountId: string,
    activationKey: string
  ): Promise<string | null> {
    const candidates = this.privateSubnetHosts()
    if (candidates.length === 0) return null

    const key = deriveLanKey(activationKey, accountId)
    try {
      const batchSize = 32
      for (let index = 0; index < candidates.length; index += batchSize) {
        const batch = candidates.slice(index, index + batchSize)
        const results = await Promise.all(batch.map((host) => this.probeHost(host, accountId, key)))
        const match = results.find((address) => address !== null)
        if (match) return match
      }
      return null
    } finally {
      key.fill(0)
    }
  }

  private async probeMaster(
    address: string,
    accountId: string,
    activationKey: string
  ): Promise<boolean> {
    const key = deriveLanKey(activationKey, accountId)
    try {
      return (await this.probeUrl(address, accountId, key)) !== null
    } finally {
      key.fill(0)
    }
  }

  private async probeHost(host: string, accountId: string, key: Buffer): Promise<string | null> {
    return this.probeUrl(`http://${host}:${DEFAULT_RPC_PORT}`, accountId, key)
  }

  private async probeUrl(url: string, accountId: string, key: Buffer): Promise<string | null> {
    try {
      const response = await fetch(`${url}/rpc`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(encryptLanMessage({ accountId, operation: 'ping' }, key)),
        signal: AbortSignal.timeout(350)
      })
      if (!response.ok) return null
      const result = decryptLanMessage<LanResponse>(
        (await response.json()) as EncryptedLanMessage,
        key
      )
      return result.ok ? url : null
    } catch {
      return null
    }
  }

  private privateSubnetHosts(): string[] {
    const hosts = new Set<string>()
    for (const records of Object.values(os.networkInterfaces())) {
      if (hosts.size >= 512) break
      for (const record of records ?? []) {
        if (record.family !== 'IPv4' || record.internal) continue
        const octets = record.address.split('.').map(Number)
        const maskOctets = record.netmask.split('.').map(Number)
        if (octets.length !== 4 || maskOctets.length !== 4) continue
        const isPrivate =
          octets[0] === 10 ||
          (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
          (octets[0] === 192 && octets[1] === 168)
        if (!isPrivate) continue

        const address = this.ipv4ToInteger(octets)
        const mask = this.ipv4ToInteger(maskOctets)
        if (address === null || mask === null) continue
        const prefixLength = mask.toString(2).replace(/0/g, '').length
        const network = (address & mask) >>> 0
        const broadcast = (network | (~mask >>> 0)) >>> 0
        const hostCount = broadcast - network - 1
        if (prefixLength < 23 || prefixLength > 30 || hostCount > 512) continue

        for (let host = network + 1; host < broadcast && hosts.size < 512; host += 1) {
          const ip = `${(host >>> 24) & 255}.${(host >>> 16) & 255}.${(host >>> 8) & 255}.${host & 255}`
          if (ip !== record.address) hosts.add(ip)
        }
      }
    }
    return [...hosts]
  }

  private ipv4ToInteger(octets: number[]): number | null {
    if (octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)) {
      return null
    }
    return (((octets[0] << 24) >>> 0) + (octets[1] << 16) + (octets[2] << 8) + octets[3]) >>> 0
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

  private isPrivateIpv4Url(address: string): boolean {
    const hostname = new URL(address).hostname
    const octets = hostname.split('.').map(Number)
    if (
      octets.length !== 4 ||
      octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)
    ) {
      return false
    }
    return (
      octets[0] === 10 ||
      (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
      (octets[0] === 192 && octets[1] === 168)
    )
  }

  private requireAccountId(): string {
    if (!this.accountId) throw new Error('La terminal no está afiliada a una cuenta LAN.')
    return this.accountId
  }
}
