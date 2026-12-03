import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual
} from 'node:crypto'

export interface EncryptedLanMessage {
  nonce: string
  iv: string
  tag: string
  data: string
}

export function deriveLanKey(activationKey: string, accountId: string): Buffer {
  if (!activationKey.trim() || !accountId.trim()) {
    throw new Error('La afiliación no tiene los datos necesarios para proteger el enlace LAN.')
  }
  return scryptSync(activationKey.trim().toUpperCase(), accountId, 32)
}

export function encryptLanMessage(value: unknown, key: Buffer): EncryptedLanMessage {
  const iv = randomBytes(12)
  const nonce = randomBytes(16).toString('hex')
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(Buffer.from(nonce, 'utf8'))
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()])
  return {
    nonce,
    iv: iv.toString('hex'),
    tag: cipher.getAuthTag().toString('hex'),
    data: encrypted.toString('base64')
  }
}

export function decryptLanMessage<T>(message: EncryptedLanMessage, key: Buffer): T {
  if (
    !message ||
    !/^[a-f0-9]{32}$/i.test(message.nonce) ||
    !/^[a-f0-9]{24}$/i.test(message.iv) ||
    !/^[a-f0-9]{32}$/i.test(message.tag) ||
    typeof message.data !== 'string' ||
    message.data.length > 8_000_000
  ) {
    throw new Error('La solicitud LAN no tiene un formato válido.')
  }

  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(message.iv, 'hex'))
  decipher.setAAD(Buffer.from(message.nonce, 'utf8'))
  decipher.setAuthTag(Buffer.from(message.tag, 'hex'))
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(message.data, 'base64')),
    decipher.final()
  ])
  return JSON.parse(decrypted.toString('utf8')) as T
}

export function signLanDiscovery(
  activationKey: string,
  accountId: string,
  nonce: string,
  address: string,
  port: number
): string {
  return createHmac('sha256', deriveLanKey(activationKey, accountId))
    .update(`${nonce}|${accountId}|${address}|${port}`)
    .digest('hex')
}

export function verifyLanDiscovery(
  signature: string,
  activationKey: string,
  accountId: string,
  nonce: string,
  address: string,
  port: number
): boolean {
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false
  const expected = Buffer.from(
    signLanDiscovery(activationKey, accountId, nonce, address, port),
    'hex'
  )
  const received = Buffer.from(signature, 'hex')
  return expected.length === received.length && timingSafeEqual(expected, received)
}
