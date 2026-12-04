import React, { useState } from 'react'
import type { DeviceAccountSummary } from '@shared/contracts'
import { AlertCircle, KeyRound, LockKeyhole, LogOut, Store } from '../../shared/icons/Icons'
import { useConfirmDialog } from '../../shared/hooks/useConfirmDialog'
import { bootstrapApi } from './api/bootstrap.api'

interface ActivationGateViewProps {
  account: DeviceAccountSummary
  onActivated: () => void
}

/** Pantalla bloqueante cuando la suscripción no está activa o venció. */
export const ActivationGateView: React.FC<ActivationGateViewProps> = ({ account, onActivated }) => {
  const [key, setKey] = useState('')
  const [loading, setLoading] = useState(false)
  const [closing, setClosing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const confirmation = useConfirmDialog()

  const handleActivate = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const result = await bootstrapApi.activate(key)
      if (!result.success) {
        setError(result.error ?? 'No se pudo activar la cuenta.')
        return
      }
      onActivated()
    } catch (activationError) {
      setError(
        activationError instanceof Error
          ? activationError.message
          : 'No se pudo validar la clave con el servicio oficial.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleClose = async (): Promise<void> => {
    if (closing) return
    const confirmed = await confirmation.confirm({
      title: 'Desvincular cuenta afiliada',
      message: (
        <div className="space-y-3">
          <p>
            NovusPOS intentará crear y subir un respaldo actualizado antes de desvincular esta
            cuenta.
          </p>
          <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            Después se eliminarán de este equipo la base de datos y los respaldos locales de esta
            cuenta. Esta acción no se puede deshacer desde la aplicación.
          </div>
          <p>Continúe solo si desea afiliar otra cuenta en este equipo.</p>
        </div>
      ),
      confirmLabel: 'Respaldar y desvincular',
      cancelLabel: 'Conservar cuenta',
      intent: 'danger'
    })
    if (!confirmed) return
    setClosing(true)
    setError(null)
    try {
      const result = await bootstrapApi.closeAccount()
      if (!result.success) {
        setError(result.error ?? 'No se pudo cerrar la cuenta afiliada.')
      }
    } catch (closeError) {
      setError(
        closeError instanceof Error ? closeError.message : 'No se pudo cerrar la cuenta afiliada.'
      )
    } finally {
      setClosing(false)
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#F3F3F3] p-6 select-none">
      <div className="w-full max-w-[430px] bg-white rounded-xl shadow-xl border border-[#E5E5E5] overflow-hidden animate-modal">
        <div className="h-1.5 w-full bg-[#C42B1C]" />
        <div className="p-6 flex flex-col gap-4">
          <div className="flex flex-col items-center text-center gap-2">
            <div className="w-14 h-14 rounded-xl bg-[#FDE8E8] flex items-center justify-center text-[#C42B1C]">
              <LockKeyhole size={28} />
            </div>
            <h1 className="text-lg font-bold tracking-tight">Acceso bloqueado</h1>
            <p className="text-xs text-[#5C5C5C]">
              La cuenta <strong>{account.email}</strong> necesita reactivación para usar el sistema.
            </p>
          </div>

          <div className="rounded-md bg-[#F8F9FA] border border-[#E5E5E5] p-3 text-[11px] flex flex-col gap-1">
            <div className="flex items-center gap-2 text-[#1B1B1B]">
              <Store size={14} /> {account.organizationName}
            </div>
            <div>
              Vencimiento registrado: <strong>{account.expiresAt ?? 'Sin fecha registrada'}</strong>
            </div>
            {account.offline && (
              <div className="flex items-start gap-1.5 text-[#C42B1C]">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>
                  {account.subscriptionStatus === 'pending_review'
                    ? 'Conéctese a internet para validar la KEY provisional; el acceso durante la revisión requiere conexión.'
                    : 'Conéctese a internet para validar la clave y renovar la fecha.'}
                </span>
              </div>
            )}
            {account.reason && !account.offline && (
              <div className="text-[#C42B1C]">{account.reason}</div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 bg-[#FDE8E8] border border-[#F5C2C7] rounded-md text-[#C42B1C] text-xs"
            >
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={(event) => void handleActivate(event)} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Clave de activación
              <div className="relative flex items-center">
                <KeyRound size={16} className="absolute left-3 text-[#717783]" />
                <input
                  required
                  value={key}
                  onChange={(event) => setKey(event.target.value.toUpperCase())}
                  placeholder="NVUS-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
                  className="w-full h-10 pl-9 pr-3 rounded-md bg-[#F3F3F3] text-xs font-mono outline-none focus:shadow-[0_0_0_2px_#0067C0]"
                />
              </div>
            </label>
            <button
              type="submit"
              disabled={loading}
              className="h-10 rounded-md bg-[#0067C0] text-white text-xs font-semibold hover:bg-[#005A9E] disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Validando con la landing…' : 'Activar acceso'}
            </button>
          </form>
          <p className="text-[10px] text-[#717783] text-center">
            {account.subscriptionStatus === 'pending_review'
              ? 'La KEY provisional activa NovusPOS mientras se revisa el comprobante. Si el pago es rechazado, el sistema se bloqueará hasta registrar un pago válido. Se requiere internet para verificarla.'
              : 'Renueve la suscripción desde el sitio oficial e ingrese la KEY disponible en el panel. Las claves se verifican en línea.'}
          </p>
          <button
            type="button"
            disabled={closing}
            onClick={() => void handleClose()}
            className="w-full h-9 rounded-md border border-[#D1D5DB] bg-white text-[11px] font-semibold text-[#5C5C5C] hover:text-[#C42B1C] hover:border-[#F5C2C7] disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut size={14} />
            {closing ? 'Respaldando y cerrando cuenta…' : 'Cerrar cuenta afiliada y usar otra'}
          </button>
        </div>
      </div>
      {confirmation.dialog}
    </div>
  )
}
