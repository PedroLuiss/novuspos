import type {
  User,
  LoginInput,
  PinLoginInput,
  AuthResponse,
  VerifyOtpInput,
  ResetPasswordInput,
  PermissionKey
} from '@shared/contracts'
import { ROLE_DEFAULT_PERMISSIONS, sanitizePermissionKeys } from '@shared/contracts'
import type { UserRepository, UserWithSecret } from '../../ports/user.repository'
import type { PasswordHasher } from '../../ports/password-hasher.port'
import type { RemoteAuthPort } from '../../ports/remote-auth.port'
import type { DeviceAccountRepository } from '../../ports/device-account.repository'

/**
 * Convierte el registro persistido (que incluye el secreto) en un usuario de sesión
 * apto para renderer: elimina `passwordHash` sin exponerlo nunca por IPC.
 */
function toSessionUser(source: UserWithSecret): User {
  const user: User = { ...source }
  delete (user as Partial<UserWithSecret>).passwordHash
  return user
}

export class AuthService {
  private currentUser: User | null = null

  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly remoteAuth: RemoteAuthPort | undefined,
    private readonly deviceAccounts: DeviceAccountRepository
  ) {}

  /** El login diario solo autentica operadores de la base local de la cuenta afiliada. */
  async login(input: LoginInput): Promise<AuthResponse> {
    if (!input.emailOrUsername || !input.password) {
      return { success: false, error: 'Debe ingresar su usuario/correo y contraseña.' }
    }

    const localUserWithSecret = this.userRepository.findByEmailOrUsername(input.emailOrUsername)

    if (localUserWithSecret) {
      if (!this.passwordHasher.verify(input.password, localUserWithSecret.passwordHash)) {
        return { success: false, error: 'Contraseña incorrecta. Verifique sus credenciales.' }
      }
      if (this.passwordHasher.needsRehash(localUserWithSecret.passwordHash)) {
        try {
          this.userRepository.updatePassword(
            localUserWithSecret.id,
            this.passwordHasher.hash(input.password)
          )
        } catch {
          return {
            success: false,
            error: 'No se pudo proteger la contraseña local. Intente nuevamente.'
          }
        }
      }

      const user = toSessionUser(localUserWithSecret)
      const sessionUser: User = {
        ...user,
        branch: input.branch ?? user.branch,
        station: user.station ?? input.station
      }

      this.currentUser = sessionUser
      return {
        success: true,
        user: sessionUser
      }
    }

    return {
      success: false,
      error: 'Este usuario no está registrado en la cuenta afiliada de este equipo.'
    }
  }

  /** El PIN también se valida exclusivamente contra los operadores locales de la cuenta afiliada. */
  async loginWithPin(input: PinLoginInput): Promise<AuthResponse> {
    if (!/^\d{4}$/.test(input.pin)) {
      return { success: false, error: 'Ingrese un PIN válido de 4 dígitos.' }
    }

    const localUser = this.userRepository.findByPin(input.pin)
    if (localUser) {
      const sessionUser: User = {
        ...localUser,
        station: localUser.station ?? input.station ?? 'CAJA-01'
      }
      this.currentUser = sessionUser
      return { success: true, user: sessionUser }
    }

    return { success: false, error: 'PIN no reconocido en la cuenta afiliada de este equipo.' }
  }

  /** Sesión en memoria actual (acceso sincrónico para guardias de permisos en IPC). */
  getSessionUser(): User | null {
    return this.currentUser
  }

  hasPermission(key: PermissionKey): boolean {
    const user = this.currentUser
    if (!user) return false
    if (user.role === 'ADMIN') return true
    const permissions = Array.isArray(user.permissions)
      ? sanitizePermissionKeys(user.permissions)
      : ROLE_DEFAULT_PERMISSIONS[user.role]
    return permissions.includes(key)
  }

  requirePermission(key: PermissionKey, message: string): User {
    const user = this.currentUser
    if (!user) throw new Error('Debe iniciar sesión para realizar esta acción.')
    if (!this.hasPermission(key)) throw new Error(message)
    return user
  }

  async logout(): Promise<void> {
    if (this.remoteAuth) {
      await this.remoteAuth.logout().catch(() => {})
    }
    this.currentUser = null
  }

  async getCurrentUser(): Promise<User | null> {
    return this.currentUser
  }

  async sendOtp(email: string): Promise<{ success: boolean; error?: string }> {
    const cleanEmail = email.trim().toLowerCase()

    if (!this.remoteAuth) {
      return {
        success: false,
        error: 'La recuperación por correo requiere conexión con el servicio de autenticación.'
      }
    }

    try {
      return await this.remoteAuth.sendOtp(cleanEmail)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error de red'
      return { success: false, error: `No se pudo enviar el código de recuperación: ${message}` }
    }
  }

  async verifyOtp(input: VerifyOtpInput): Promise<{ success: boolean; error?: string }> {
    if (!this.remoteAuth) {
      return {
        success: false,
        error: 'La verificación del código requiere conexión con el servicio de autenticación.'
      }
    }

    try {
      return await this.remoteAuth.verifyOtp({
        ...input,
        email: input.email.trim().toLowerCase(),
        code: input.code.trim()
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error de red'
      return { success: false, error: `No se pudo verificar el código: ${message}` }
    }
  }

  async resetPassword(input: ResetPasswordInput): Promise<AuthResponse> {
    const cleanEmail = input.email.trim().toLowerCase()
    if (!input.newPassword || input.newPassword.length < 8) {
      return { success: false, error: 'La contraseña debe tener al menos 8 caracteres.' }
    }

    if (!this.remoteAuth) {
      return {
        success: false,
        error: 'La recuperación de contraseña requiere conexión con el servicio de autenticación.'
      }
    }

    const config = this.deviceAccounts.load()
    const affiliatedAccount = config.accounts.find(
      (account) => account.id === config.activeAccountId
    )
    if (!affiliatedAccount || cleanEmail !== affiliatedAccount.email.trim().toLowerCase()) {
      return {
        success: false,
        error:
          'La recuperación por correo solo está disponible para la cuenta afiliada a este equipo.'
      }
    }

    const localUser = this.userRepository.findByEmailOrUsername(cleanEmail)
    if (!localUser || !localUser.active) {
      return {
        success: false,
        error: 'La cuenta no pertenece a los usuarios locales de la afiliación activa.'
      }
    }

    let remoteResponse: AuthResponse
    try {
      remoteResponse = await this.remoteAuth.resetPassword({
        ...input,
        email: cleanEmail
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error de red'
      return { success: false, error: `No se pudo restablecer la contraseña: ${message}` }
    }

    if (remoteResponse.success && remoteResponse.user) {
      if (remoteResponse.user.email.trim().toLowerCase() !== cleanEmail) {
        await this.remoteAuth.logout().catch(() => {})
        return {
          success: false,
          error: 'La cuenta autenticada no coincide con el usuario local de esta afiliación.'
        }
      }

      try {
        this.userRepository.updatePassword(
          localUser.id,
          this.passwordHasher.hash(input.newPassword)
        )
      } catch {
        await this.remoteAuth.logout().catch(() => {})
        return {
          success: false,
          error: 'La contraseña remota se actualizó, pero no se pudo sincronizar en este equipo.'
        }
      }
      const updatedLocalUser = this.userRepository.findByEmailOrUsername(cleanEmail)
      if (!updatedLocalUser) {
        await this.remoteAuth.logout().catch(() => {})
        return {
          success: false,
          error:
            'La contraseña se actualizó, pero no se encontró el usuario local para iniciar sesión.'
        }
      }
      await this.remoteAuth.logout().catch(() => {})
      this.currentUser = toSessionUser(updatedLocalUser)
      return { success: true, user: this.currentUser }
    }

    return remoteResponse.success
      ? {
          success: false,
          error: 'El servicio de autenticación respondió sin los datos de sesión esperados.'
        }
      : remoteResponse
  }

  /**
   * Obtiene el adaptador de autenticación remota para uso por otros servicios
   */
  getRemoteAuth(): RemoteAuthPort | undefined {
    return this.remoteAuth
  }
}
