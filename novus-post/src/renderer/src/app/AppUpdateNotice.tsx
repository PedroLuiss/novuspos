import { useEffect, useState } from 'react'
import type { DesktopAppUpdateState } from '@shared/contracts'
import { Download, RefreshCw, X } from '../shared/icons/Icons'

function getVersion(state: DesktopAppUpdateState): string | null {
  return state.status === 'idle' ? null : (state.version ?? null)
}

export function AppUpdateNotice(): React.JSX.Element | null {
  const [state, setState] = useState<DesktopAppUpdateState>({ status: 'idle' })
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const unsubscribe = window.api.appUpdate.onState(setState)
    void window.api.appUpdate
      .getState()
      .then((currentState) => {
        if (active) setState(currentState)
      })
      .catch((error: unknown) => {
        console.error('[updater] No se pudo obtener el estado de actualización:', error)
      })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const version = getVersion(state)
  if (state.status === 'idle' || (version && version === dismissedVersion)) return null

  const handleInstall = async (): Promise<void> => {
    setActionError(null)
    try {
      await window.api.appUpdate.install()
    } catch (error) {
      console.error('[updater] No se pudo iniciar la actualización:', error)
      setActionError('No se pudo iniciar la actualización. Inténtalo de nuevo más tarde.')
    }
  }

  const isBusy = state.status === 'downloading' || state.status === 'installing'
  const title =
    state.status === 'available'
      ? 'Actualización disponible'
      : state.status === 'downloading'
        ? 'Descargando actualización'
        : state.status === 'downloaded' || state.status === 'installing'
          ? 'Instalando actualización'
          : 'No se pudo actualizar'

  return (
    <aside
      aria-live="polite"
      className="fixed bottom-6 right-6 z-[90] w-[min(390px,calc(100vw-2rem))] rounded-xl border border-[#D5D5D5] bg-white p-4 shadow-xl"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F2FC] text-[#0067C0]">
          {isBusy ? <RefreshCw size={17} className="animate-spin" /> : <Download size={17} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-[#1B1B1B]">{title}</p>
              <p className="mt-1 text-xs text-[#5C5C5C]">
                {version ? `Versión ${version}` : 'NovusPOS Desktop'}
              </p>
            </div>
            {!isBusy && state.status !== 'downloaded' && (
              <button
                type="button"
                aria-label="Posponer actualización"
                className="rounded p-1 text-[#5C5C5C] hover:bg-[#F3F3F3]"
                onClick={() => setDismissedVersion(version)}
              >
                <X size={15} />
              </button>
            )}
          </div>

          {state.status === 'available' && (
            <div className="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                className="rounded-md px-3 py-1.5 text-xs font-medium text-[#5C5C5C] hover:bg-[#F3F3F3]"
                onClick={() => setDismissedVersion(version)}
              >
                Más tarde
              </button>
              <button
                type="button"
                className="rounded-md bg-[#0067C0] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#005A9E]"
                onClick={() => void handleInstall()}
              >
                Actualizar ahora
              </button>
            </div>
          )}

          {state.status === 'downloading' && (
            <div className="mt-3">
              <div
                role="progressbar"
                aria-label="Progreso de actualización"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(state.percent)}
                className="h-1.5 overflow-hidden rounded-full bg-[#E5E5E5]"
              >
                <div
                  className="h-full rounded-full bg-[#0067C0] transition-[width]"
                  style={{ width: `${state.percent}%` }}
                />
              </div>
              <p className="mt-1.5 text-right text-xs text-[#5C5C5C]">
                {Math.round(state.percent)}%
              </p>
            </div>
          )}

          {(state.status === 'error' || actionError) && (
            <p role="alert" className="mt-2 text-xs text-[#C42B1C]">
              {actionError ?? (state.status === 'error' ? state.message : '')}
            </p>
          )}

          {state.status === 'error' && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                className="rounded-md bg-[#0067C0] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#005A9E]"
                onClick={() => void handleInstall()}
              >
                Reintentar
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
