import { useCallback, useEffect, useState } from 'react'
import type { DatabaseBackupSummary, DatabaseStatusSummary } from '@shared/contracts'
import { ShieldCheck, X } from '../../../shared/icons/Icons'
import { useConfirmDialog } from '../../../shared/hooks/useConfirmDialog'
import { DatabaseBackupHistory, DatabaseStatusPanel } from './DatabaseBackupPanels'
import { DatabaseBackupActions, DatabaseBackupRecoveryActions } from './DatabaseBackupActions'

interface DatabaseBackupModalProps {
  isOpen: boolean
  onClose: () => void
  onFeedback: (message: string, type?: 'success' | 'error') => void
}

export function DatabaseBackupModal({
  isOpen,
  onClose,
  onFeedback
}: DatabaseBackupModalProps): React.JSX.Element | null {
  const [status, setStatus] = useState<DatabaseStatusSummary | null>(null)
  const [backups, setBackups] = useState<DatabaseBackupSummary[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { confirm, dialog } = useConfirmDialog()

  const refresh = useCallback(async (): Promise<void> => {
    setIsLoading(true)
    setError(null)
    try {
      const [currentStatus, recentBackups] = await Promise.all([
        window.api.database.getStatus(),
        window.api.database.listBackups()
      ])
      setStatus(currentStatus)
      setBackups(recentBackups)
    } catch (reason) {
      console.error('Database maintenance status request failed', reason)
      setError('No se pudo consultar el estado de los respaldos. Inténtelo de nuevo.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!isOpen) return
    const timerId = window.setTimeout(() => void refresh(), 0)
    return () => window.clearTimeout(timerId)
  }, [isOpen, refresh])

  if (!isOpen) return null

  const runAction = async (
    action: string,
    operation: () => Promise<DatabaseStatusSummary | DatabaseBackupSummary | void>,
    successMessage: (result: DatabaseStatusSummary | DatabaseBackupSummary | void) => string
  ): Promise<void> => {
    setBusyAction(action)
    setError(null)
    try {
      const result = await operation()
      if (result && 'integrity' in result) setStatus(result)
      if (result && 'remoteStatus' in result) {
        setBackups((current) => [result, ...current].slice(0, 20))
        setStatus((current) => (current ? { ...current, lastBackupAt: result.createdAt } : current))
      } else {
        await refresh()
      }
      const feedbackType =
        result && 'remoteStatus' in result && result.remoteStatus === 'failed' ? 'error' : 'success'
      onFeedback(successMessage(result), feedbackType)
    } catch (reason) {
      console.error(`Database maintenance action failed (${action})`, reason)
      const message =
        'No se pudo completar la operación. Inténtelo de nuevo o contacte al administrador.'
      setError(message)
      onFeedback(message, 'error')
    } finally {
      setBusyAction(null)
    }
  }

  const createBackup = async (): Promise<void> => {
    await runAction(
      'backup',
      () => window.api.database.createBackup(),
      (result) => {
        if (!result || !('remoteStatus' in result)) return 'Respaldo local creado.'
        if (result.remoteStatus === 'uploaded') {
          return 'Copia local y copia de la cuenta creadas correctamente.'
        }
        if (result.remoteStatus === 'failed') {
          return 'La copia local está guardada, pero no se pudo actualizar la copia de la cuenta.'
        }
        return 'Copia local creada. Vincule una cuenta para conservar una copia adicional.'
      }
    )
  }

  const exportLatestBackup = async (): Promise<void> => {
    setBusyAction('export')
    setError(null)
    try {
      const exported = await window.api.database.exportLatestBackup()
      if (exported) {
        onFeedback('La copia más reciente se guardó en la ubicación seleccionada.', 'success')
      }
    } catch (reason) {
      console.error('Database backup export failed', reason)
      const message =
        'No se pudo guardar la copia. Revise la ubicación seleccionada e inténtelo de nuevo.'
      setError(message)
      onFeedback(message, 'error')
    } finally {
      setBusyAction(null)
    }
  }

  const verify = async (): Promise<void> => {
    await runAction(
      'verify',
      () => window.api.database.verifyIntegrity(),
      (result) =>
        result && 'integrity' in result
          ? result.integrity === 'ok'
            ? 'La verificación terminó correctamente.'
            : 'Se detectaron incidencias. Contacte al administrador del sistema.'
          : 'Verificación terminada.'
    )
  }

  const optimize = async (): Promise<void> => {
    const confirmed = await confirm({
      title: 'Optimizar base de datos',
      message: 'Antes de optimizar se creará un respaldo local automático. ¿Desea continuar?',
      confirmLabel: 'Optimizar',
      intent: 'primary'
    })
    if (!confirmed) return
    await runAction(
      'optimize',
      () => window.api.database.optimize(),
      () => 'Base optimizada. Se creó un respaldo local preventivo.'
    )
  }

  const restore = async (): Promise<void> => {
    setBusyAction('restore')
    setError(null)
    try {
      await window.api.database.restoreBackup()
    } catch (reason) {
      console.error('Database restore failed', reason)
      const message =
        'No se pudo restaurar la copia. Verifique que el archivo sea válido e inténtelo de nuevo.'
      setError(message)
      onFeedback(message, 'error')
    } finally {
      setBusyAction(null)
    }
  }

  const restoreAccountBackup = async (): Promise<void> => {
    setBusyAction('restore-account')
    setError(null)
    try {
      const restored = await window.api.database.downloadCloudBackup()
      if (restored) {
        onFeedback('Se recuperó correctamente la copia asociada a su cuenta.', 'success')
      }
    } catch (reason) {
      console.error('Account backup restore failed', reason)
      const message =
        'No se pudo recuperar la copia de su cuenta. Compruebe la conexión y que haya una copia disponible.'
      setError(message)
      onFeedback(message, 'error')
    } finally {
      setBusyAction(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="database-maintenance-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[6px] border border-[#D1D1D1] bg-white shadow-[0_16px_32px_rgba(0,0,0,0.12)]"
      >
        <header className="flex items-center justify-between border-b border-[#E5E5E5] bg-[#F9F9F9] px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded bg-blue-50 text-[#0067C0]">
              <ShieldCheck size={18} />
            </span>
            <div>
              <h3 id="database-maintenance-title" className="text-sm font-bold text-[#1B1B1B]">
                Respaldo y recuperación
              </h3>
              <p className="mt-1 text-[11px] text-[#5C5C5C]">
                Proteja la información del negocio con copias verificadas.
              </p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="rounded p-1 hover:bg-[#EBEBEB]">
            <X size={16} />
          </button>
        </header>

        <div className="space-y-4 overflow-y-auto p-5 text-xs">
          {error && (
            <div role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-red-800">
              {error}
            </div>
          )}

          <DatabaseStatusPanel
            status={status}
            isLoading={isLoading}
            isBusy={busyAction !== null}
            onRefresh={() => void refresh()}
          />

          <DatabaseBackupActions
            busyAction={busyAction}
            onCreateBackup={() => void createBackup()}
            onVerify={() => void verify()}
            onOptimize={() => void optimize()}
          />

          <DatabaseBackupHistory
            backups={backups}
            isExporting={busyAction === 'export'}
            isBusy={busyAction !== null}
            onExport={() => void exportLatestBackup()}
          />

          <DatabaseBackupRecoveryActions
            busyAction={busyAction}
            onRestoreLocal={() => void restore()}
            onRestoreAccount={() => void restoreAccountBackup()}
          />
        </div>

        <footer className="flex justify-end border-t border-[#E5E5E5] bg-[#F9F9F9] px-5 py-3">
          <button
            onClick={onClose}
            className="rounded border border-[#D1D1D1] bg-white px-3.5 py-1.5 font-semibold hover:bg-slate-50"
          >
            Cerrar
          </button>
        </footer>
      </section>
      {dialog}
    </div>
  )
}

export default DatabaseBackupModal
