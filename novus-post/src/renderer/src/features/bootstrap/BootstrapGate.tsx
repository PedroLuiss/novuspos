import React from 'react'
import { ActivationGateView } from './ActivationGateView'
import { BootstrapView } from './BootstrapView'
import { useBootstrapState } from './hooks/useBootstrapState'

interface BootstrapGateProps {
  children: React.ReactNode
}

/** Impide mostrar el login local hasta que la cuenta afiliada esté configurada y activa. */
export const BootstrapGate: React.FC<BootstrapGateProps> = ({ children }) => {
  const { state, loading, reload } = useBootstrapState()

  if (loading || !state) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#F3F3F3] text-xs text-[#5C5C5C]">
        Preparando NovusPOS…
      </div>
    )
  }

  if (state.needsBootstrap) return <BootstrapView />

  if (state.account?.needsReactivation) {
    return <ActivationGateView account={state.account} onActivated={() => void reload()} />
  }

  return <>{children}</>
}
