import type {
  BootstrapConfigureInput,
  BootstrapLoginInput,
  BootstrapLoginResult,
  BootstrapResult,
  BootstrapState
} from '@shared/contracts'

export const bootstrapApi = {
  async getState(): Promise<BootstrapState> {
    if (!window.api?.bootstrap?.getState) {
      throw new Error('No se pudo verificar el estado de la cuenta en este entorno.')
    }
    return window.api.bootstrap.getState()
  },
  async login(input: BootstrapLoginInput): Promise<BootstrapLoginResult> {
    if (!window.api?.bootstrap?.login) {
      return { success: false, error: 'El arranque remoto no está disponible en este entorno.' }
    }
    return window.api.bootstrap.login(input)
  },
  async configure(input: BootstrapConfigureInput): Promise<BootstrapResult> {
    if (!window.api?.bootstrap?.configure) {
      return { success: false, error: 'El arranque remoto no está disponible en este entorno.' }
    }
    return window.api.bootstrap.configure(input)
  },
  async activate(activationKey: string): Promise<BootstrapResult> {
    if (!window.api?.bootstrap?.activate) {
      return { success: false, error: 'La activación no está disponible en este entorno.' }
    }
    return window.api.bootstrap.activate({ activationKey })
  },
  async closeAccount(): Promise<BootstrapResult> {
    if (!window.api?.bootstrap?.closeAccount) {
      return { success: false, error: 'El cierre de cuenta no está disponible en este entorno.' }
    }
    return window.api.bootstrap.closeAccount()
  },
  onReauthenticationRequired(callback: () => void): () => void {
    if (!window.api?.bootstrap?.onReauthenticationRequired) {
      throw new Error('La notificación de reautenticación no está disponible en este entorno.')
    }
    return window.api.bootstrap.onReauthenticationRequired(callback)
  }
}
