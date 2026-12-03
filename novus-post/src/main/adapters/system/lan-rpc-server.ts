import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import dgram, { type RemoteInfo, type Socket } from 'node:dgram'
import { randomUUID } from 'node:crypto'
import type { LoginInput, PinLoginInput, User } from '@shared/contracts'
import { IPC_CHANNELS, LAN_RPC_CHANNELS } from '@shared/contracts'
import type { AuthService } from '../../domain/auth/auth.service'
import type { DeviceAccount, DeviceAccountRepository } from '../../ports/device-account.repository'
import {
  decryptLanMessage,
  deriveLanKey,
  encryptLanMessage,
  signLanDiscovery,
  type EncryptedLanMessage
} from './lan-crypto'

const RPC_PORT = 3001
const DISCOVERY_PORT = 3002
const MAX_BODY_BYTES = 8_000_000
const SESSION_TTL_MS = 12 * 60 * 60 * 1000
const REPLAY_TTL_MS = 60_000

interface LanRequest {
  accountId?: string
  operation?: 'ping' | 'rpc'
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

interface LanSession {
  userId: string
  expiresAt: number
}

interface DiscoveryRequest {
  type?: string
  accountId?: string
  nonce?: string
}

export class LanRpcServer {
  private httpServer: Server | null = null
  private discoverySocket: Socket | null = null
  private readonly sessions = new Map<string, LanSession>()
  private readonly seenNonces = new Map<string, number>()
  private readonly allowedChannels = new Set<string>(LAN_RPC_CHANNELS)
  private readonly authChannels = new Set<string>([
    IPC_CHANNELS.auth.login,
    IPC_CHANNELS.auth.loginPin,
    IPC_CHANNELS.auth.logout,
    IPC_CHANNELS.auth.getCurrentUser
  ])

  constructor(
    private readonly accounts: DeviceAccountRepository,
    private readonly auth: AuthService,
    private readonly hasSubscriptionAccess: () => boolean,
    private readonly dispatchChannel: (
      channel: string,
      args: unknown[],
      user: User,
      auth: AuthService
    ) => unknown
  ) {}

  async start(): Promise<void> {
    if (this.httpServer) return
    const server = createServer((request, response) => {
      void this.handleHttp(request, response)
    })
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject)
      server.listen(RPC_PORT, '0.0.0.0', () => {
        server.removeListener('error', reject)
        resolve()
      })
    })
    this.httpServer = server

    const socket = dgram.createSocket('udp4')
    socket.on('message', (message, remote) => this.handleDiscovery(message, remote))
    socket.on('error', (error) => {
      console.error('[lan] Falló el servicio de descubrimiento:', error)
    })
    try {
      await new Promise<void>((resolve, reject) => {
        socket.once('error', reject)
        socket.bind(DISCOVERY_PORT, '0.0.0.0', () => {
          socket.removeListener('error', reject)
          resolve()
        })
      })
    } catch (error) {
      socket.close()
      await new Promise<void>((resolve) => server.close(() => resolve()))
      this.httpServer = null
      throw error
    }
    this.discoverySocket = socket
  }

  async stop(): Promise<void> {
    this.sessions.clear()
    this.seenNonces.clear()
    const httpServer = this.httpServer
    const discoverySocket = this.discoverySocket
    this.httpServer = null
    this.discoverySocket = null

    if (discoverySocket) discoverySocket.close()
    if (httpServer?.listening) {
      await new Promise<void>((resolve, reject) => {
        httpServer.close((error) => (error ? reject(error) : resolve()))
      })
    }
  }

  private async handleHttp(request: IncomingMessage, response: ServerResponse): Promise<void> {
    if (request.method !== 'POST' || request.url !== '/rpc') {
      response.writeHead(404).end()
      return
    }

    let envelope: EncryptedLanMessage
    try {
      envelope = await this.readEnvelope(request)
    } catch (error) {
      response
        .writeHead(400)
        .end(error instanceof Error ? error.message : 'La solicitud LAN no es válida.')
      return
    }

    const account = this.activeMasterAccount()
    if (!account?.activationKey) {
      response.writeHead(503).end('La Caja Maestra no tiene acceso activo.')
      return
    }

    const key = deriveLanKey(account.activationKey, account.id)
    try {
      if (!this.hasSubscriptionAccess()) {
        this.sendEncrypted(
          response,
          { ok: false, error: 'La Caja Maestra no tiene acceso activo. Renueve la suscripción.' },
          key,
          503
        )
        return
      }
      this.pruneNonces()
      if (this.seenNonces.has(envelope.nonce)) {
        this.sendEncrypted(response, { ok: false, error: 'Solicitud repetida.' }, key, 409)
        return
      }
      const payload = decryptLanMessage<LanRequest>(envelope, key)
      this.seenNonces.set(envelope.nonce, Date.now())
      if (payload.accountId !== account.id) {
        this.sendEncrypted(
          response,
          { ok: false, error: 'La cuenta afiliada no coincide.' },
          key,
          403
        )
        return
      }
      if (payload.operation === 'ping') {
        this.sendEncrypted(response, { ok: true }, key)
        return
      }
      if (payload.operation !== 'rpc' || !payload.channel || !Array.isArray(payload.args)) {
        this.sendEncrypted(
          response,
          { ok: false, error: 'La operación LAN no es válida.' },
          key,
          400
        )
        return
      }

      const result = await this.dispatch(payload)
      this.sendEncrypted(response, result, key)
    } catch (error) {
      const failure =
        error instanceof Error ? error.message : 'Falló la operación en la Caja Maestra.'
      this.sendEncrypted(response, { ok: false, error: failure }, key, 400)
    } finally {
      key.fill(0)
    }
  }

  private async dispatch(request: LanRequest): Promise<LanResponse> {
    const channel = request.channel
    if (!channel || !this.allowedChannels.has(channel)) {
      return { ok: false, error: 'El canal solicitado no está disponible por LAN.' }
    }

    if (channel === IPC_CHANNELS.auth.login || channel === IPC_CHANNELS.auth.loginPin) {
      const input = request.args?.[0]
      const result =
        channel === IPC_CHANNELS.auth.login
          ? await this.auth.authenticateForLan(this.loginInput(input))
          : await this.auth.authenticatePinForLan(this.pinInput(input))
      if (!result.success || !result.user) return { ok: true, data: result }
      const sessionId = randomUUID()
      this.sessions.set(sessionId, {
        userId: result.user.id,
        expiresAt: Date.now() + SESSION_TTL_MS
      })
      return { ok: true, data: result, sessionId }
    }

    const sessionId = request.sessionId
    const session = sessionId ? this.sessions.get(sessionId) : undefined
    if (!sessionId || !session || session.expiresAt <= Date.now()) {
      if (sessionId) this.sessions.delete(sessionId)
      return { ok: false, error: 'La sesión de caja expiró. Inicie sesión nuevamente.' }
    }
    session.expiresAt = Date.now() + SESSION_TTL_MS

    const user = this.auth.getActiveUser(session.userId)
    if (!user) {
      this.sessions.delete(sessionId)
      return { ok: false, error: 'El usuario fue desactivado. Inicie sesión con otro cajero.' }
    }
    if (channel === IPC_CHANNELS.auth.logout) {
      this.sessions.delete(sessionId as string)
      return { ok: true }
    }
    if (channel === IPC_CHANNELS.auth.getCurrentUser) return { ok: true, data: user }
    if (this.authChannels.has(channel)) {
      return { ok: false, error: 'La operación de autenticación no está disponible por LAN.' }
    }

    const args = request.args ?? []
    const data = await this.dispatchChannel(channel, args, user, this.auth)
    return { ok: true, data }
  }

  private handleDiscovery(message: Buffer, remote: RemoteInfo): void {
    let request: DiscoveryRequest
    try {
      request = JSON.parse(message.toString()) as DiscoveryRequest
    } catch {
      return
    }
    const account = this.activeMasterAccount()
    if (!account) return
    const nonce = request.nonce
    if (
      request.type !== 'discover' ||
      request.accountId !== account.id ||
      !this.hasSubscriptionAccess() ||
      !account.activationKey ||
      !nonce ||
      !/^[a-f0-9]{32}$/i.test(nonce)
    ) {
      return
    }

    const discovery = {
      type: 'master',
      accountId: account.id,
      nonce,
      port: RPC_PORT,
      signature: signLanDiscovery(
        account.activationKey,
        account.id,
        nonce,
        remote.address,
        RPC_PORT
      )
    }
    this.discoverySocket?.send(JSON.stringify(discovery), remote.port, remote.address, (error) => {
      if (error)
        console.warn('[lan] No se pudo responder al descubrimiento de una terminal:', error)
    })
  }

  private activeMasterAccount(): DeviceAccount | null {
    const config = this.accounts.load()
    return (
      config.accounts.find(
        (account) =>
          account.id === config.activeAccountId &&
          Boolean(account.activatedAt) &&
          (account.nodeRole ?? 'master') === 'master'
      ) ?? null
    )
  }

  private loginInput(value: unknown): LoginInput {
    if (
      !value ||
      typeof value !== 'object' ||
      typeof (value as Partial<LoginInput>).emailOrUsername !== 'string' ||
      typeof (value as Partial<LoginInput>).password !== 'string'
    ) {
      throw new Error('Las credenciales del cajero no son válidas.')
    }
    return value as LoginInput
  }

  private pinInput(value: unknown): PinLoginInput {
    if (
      !value ||
      typeof value !== 'object' ||
      typeof (value as Partial<PinLoginInput>).pin !== 'string'
    ) {
      throw new Error('El PIN del cajero no es válido.')
    }
    return value as PinLoginInput
  }

  private async readEnvelope(request: IncomingMessage): Promise<EncryptedLanMessage> {
    const chunks: Buffer[] = []
    let size = 0
    for await (const chunk of request) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      size += buffer.byteLength
      if (size > MAX_BODY_BYTES) throw new Error('La solicitud LAN supera el tamaño permitido.')
      chunks.push(buffer)
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as EncryptedLanMessage
  }

  private sendEncrypted(
    response: ServerResponse,
    payload: LanResponse,
    key: Buffer,
    statusCode = 200
  ): void {
    response.writeHead(statusCode, { 'Content-Type': 'application/json' })
    response.end(JSON.stringify(encryptLanMessage(payload, key)))
  }

  private pruneNonces(): void {
    const cutoff = Date.now() - REPLAY_TTL_MS
    for (const [nonce, seenAt] of this.seenNonces) {
      if (seenAt < cutoff) this.seenNonces.delete(nonce)
    }
  }
}
