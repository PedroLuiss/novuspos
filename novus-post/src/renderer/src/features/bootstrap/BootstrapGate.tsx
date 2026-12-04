import React from 'react'
import type { BootstrapLoginInput, User } from '@shared/contracts'
import { loginApi } from '../auth/api/auth.api'
import { ActivationGateView } from './ActivationGateView'
import { BootstrapView } from './BootstrapView'
import { useBootstrapState } from './hooks/useBootstrapState'

interface BootstrapGateProps {
  children: (initialUser: User | null) => React.ReactNode
}

/** Impide mostrar el login local hasta que la cuenta afiliada esté configurada y activa. */
export const BootstrapGate: React.FC<BootstrapGateProps> = ({ children }) => {
  const { state, loading, error, reload } = useBootstrapState()
  const [authenticatedUser, setAuthenticatedUser] = React.useState<User | null>(null)

  const handleConfigured = async (
    credentials: BootstrapLoginInput,
    nodeRole: 'master' | 'satellite'
  ): Promise<void> => {
    if (nodeRole === 'satellite') {
      await reload()
      return
    }

    const result = await loginApi({
      emailOrUsername: credentials.email,
      password: credentials.password
    })
    if (!result.success || !result.user) {
      throw new Error(result.error ?? 'No se pudo iniciar la sesión del administrador.')
    }
    setAuthenticatedUser(result.user)
    await reload()
  }

  if (loading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#F3F3F3] text-xs text-[#5C5C5C]">
        Preparando NovusPOS…
      </div>
    )
  }

  if (error || !state || (!state.needsBootstrap && !state.account)) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#F3F3F3] p-6">
        <section
          role="alert"
          className="w-full max-w-md rounded-xl border border-[#F5C2C7] bg-white p-6 shadow-xl"
        >
          <h1 className="text-base font-bold text-[#1B1B1B]">No se pudo verificar el acceso</h1>
          <p className="mt-2 text-xs leading-relaxed text-[#5C5C5C]">
            NovusPOS permanece bloqueado hasta comprobar la cuenta y su suscripción.
          </p>
          {error && <p className="mt-2 text-xs text-[#C42B1C]">{error}</p>}
          <button
            type="button"
            onClick={() => void reload()}
            className="mt-5 h-10 w-full rounded-md bg-[#0067C0] text-xs font-semibold text-white hover:bg-[#005A9E]"
          >
            Reintentar verificación
          </button>
        </section>
      </div>
    )
  }

  if (state.needsBootstrap) {
    return (
      <BootstrapView
        onConfigured={handleConfigured}
        reauthenticationRequired={state.reauthenticationRequired === true}
      />
    )
  }

  if (state.account?.needsReactivation) {
    return <ActivationGateView account={state.account} onActivated={() => void reload()} />
  }

  return <>{children(authenticatedUser)}</>
}
