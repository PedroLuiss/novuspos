import { AsyncLocalStorage } from 'node:async_hooks'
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
  private readonly sessionContext = new AsyncLocalStorage<User>()

  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly remoteAuth: RemoteAuthPort | undefined
  ) {}

  /** El login diario solo autentica operadores de la base local de la cuenta afiliada. */
  async login(input: LoginInput): Promise<AuthResponse> {
    const result = await this.authenticateForLan(input)
    if (result.success && result.user) this.currentUser = result.user
    return result
  }

  /** Valida credenciales para una sesión LAN sin cambiar la sesión local de la Maestra. */
  async authenticateForLan(input: LoginInput): Promise<AuthResponse> {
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
    const result = await this.authenticatePinForLan(input)
    if (result.success && result.user) this.currentUser = result.user
    return result
  }

  /** Valida PIN para una sesión LAN aislada de la sesión local de la Maestra. */
  async authenticatePinForLan(input: PinLoginInput): Promise<AuthResponse> {
    if (!/^\d{4}$/.test(input.pin)) {
      return { success: false, error: 'Ingrese un PIN válido de 4 dígitos.' }
    }

    const localUser = this.userRepository.findByPin(input.pin)
    if (localUser) {
      const sessionUser: User = {
        ...localUser,
        station: localUser.station ?? input.station ?? 'CAJA-01'
      }
      return { success: true, user: sessionUser }
    }

    return { success: false, error: 'PIN no reconocido en la cuenta afiliada de este equipo.' }
  }

  /** Sesión en memoria actual (acceso sincrónico para guardias de permisos en IPC). */
  getSessionUser(): User | null {
    return this.sessionContext.getStore() ?? this.currentUser
  }

  getActiveUser(id: string): User | null {
    const user = this.userRepository.findById(id)
    return user?.active ? user : null
  }

  /** Ejecuta una operación como una sesión LAN sin alterar el usuario del escritorio Maestra. */
  withSessionUser<T>(user: User, operation: () => T): T {
    return this.sessionContext.run(user, operation)
  }

  hasPermission(key: PermissionKey): boolean {
    const user = this.getSessionUser()
    if (!user) return false
    if (user.role === 'ADMIN') return true
    const permissions = Array.isArray(user.permissions)
      ? sanitizePermissionKeys(user.permissions)
      : ROLE_DEFAULT_PERMISSIONS[user.role]
    return permissions.includes(key)
  }

  requirePermission(key: PermissionKey, message: string): User {
    const user = this.getSessionUser()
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

    if (!this.findActiveLocalUserByEmail(cleanEmail)) {
      return { success: false, error: 'No existe un usuario local activo con ese correo.' }
    }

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
    const cleanEmail = input.email.trim().toLowerCase()
    if (!this.findActiveLocalUserByEmail(cleanEmail)) {
      return { success: false, error: 'No existe un usuario local activo con ese correo.' }
    }

    if (!this.remoteAuth) {
      return {
        success: false,
        error: 'La verificación del código requiere conexión con el servicio de autenticación.'
      }
    }

    try {
      return await this.remoteAuth.verifyOtp({
        ...input,
        email: cleanEmail,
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

    const localUser = this.findActiveLocalUserByEmail(cleanEmail)
    if (!localUser) {
      return {
        success: false,
        error: 'No existe un usuario local activo con ese correo.'
      }
    }

    if (!this.remoteAuth) {
      return {
        success: false,
        error: 'La recuperación por correo requiere conexión con el servicio de códigos OTP.'
      }
    }

    let otpConsumed: { success: boolean; error?: string }
    try {
      otpConsumed = await this.remoteAuth.consumeOtp({
        email: cleanEmail,
        code: input.code.trim()
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error de red'
      return { success: false, error: `No se pudo confirmar el código OTP: ${message}` }
    }

    if (!otpConsumed.success) {
      return {
        success: false,
        error: otpConsumed.error || 'El código no es válido o ha vencido.'
      }
    }

    try {
      this.userRepository.updatePassword(localUser.id, this.passwordHasher.hash(input.newPassword))
    } catch {
      return {
        success: false,
        error:
          'El código fue consumido, pero no se pudo actualizar la contraseña local. Solicite uno nuevo.'
      }
    }

    const updatedLocalUser = this.userRepository.findByEmail(cleanEmail)
    if (!updatedLocalUser || !updatedLocalUser.active) {
      return {
        success: false,
        error: 'La contraseña se actualizó, pero no se encontró un usuario local activo.'
      }
    }
    this.currentUser = toSessionUser(updatedLocalUser)
    return { success: true, user: this.currentUser }
  }

  private findActiveLocalUserByEmail(email: string): UserWithSecret | null {
    const user = this.userRepository.findByEmail(email)
    if (!user || !user.active || user.email.trim().toLowerCase() !== email) return null
    return user
  }

  /**
   * Obtiene el adaptador de autenticación remota para uso por otros servicios
   */
  getRemoteAuth(): RemoteAuthPort | undefined {
    return this.remoteAuth
  }
}
