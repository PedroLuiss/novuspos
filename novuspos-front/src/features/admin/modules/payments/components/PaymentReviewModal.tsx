import { useState } from 'react'
import { MS } from '@/shared/ui/MS'
import type { AdminPayment } from '../types'
import { formatAdminDate, formatPaymentMoney } from '@/features/admin/core/lib/adminFormatters'
import { adminInput, adminPrimaryButton, adminSecondaryButton } from '@/features/admin/core/lib/adminStyles'
import { AdminBadge, AdminModal } from '@/features/admin/core/ui/AdminUi'

interface Props {
  payment: AdminPayment
  methodLabel: string
  busy: boolean
  onClose: () => void
  onReview: (approved: boolean, note?: string) => void
}

const QUICK_NOTES = [
  { label: 'Pago confirmado en banco', note: 'Acreditación confirmada exitosamente en cuenta bancaria.' },
  { label: 'Referencia no encontrada', note: 'La referencia indicada no aparece en los movimientos bancarios.' },
  { label: 'Monto incompleto', note: 'El monto transferido no coincide con el total del plan seleccionado.' },
  { label: 'Comprobante no legible', note: 'La captura o comprobante enviado no es legible o está cortado.' },
]

export function PaymentReviewModal({ payment, methodLabel, busy, onClose, onReview }: Props) {
  const [note, setNote] = useState(payment.reviewNote ?? '')
  const [imgError, setImgError] = useState(false)
  const [copiedRef, setCopiedRef] = useState(false)
  const [zoomProof, setZoomProof] = useState(false)

  const hasProof = Boolean(payment.proofUrl?.trim()) && !imgError

  const copyReference = () => {
    if (!payment.reference) return
    navigator.clipboard.writeText(payment.reference)
    setCopiedRef(true)
    setTimeout(() => setCopiedRef(false), 2000)
  }

  const rows = [
    ['Comercio / Usuario', payment.userName],
    ['Suscripción / Plan', payment.planName],
    ['Banco emisor / destino', payment.bank || 'No especificado'],
    ['Método de cobro', methodLabel],
    ['Fecha del pago', formatAdminDate(payment.paidAt)],
    ['Registrado el', formatAdminDate(payment.createdAt)],
  ]

  const isPending = payment.status === 'pending'
  const isApproved = payment.status === 'approved'
  const isRejected = payment.status === 'rejected'

  return (
    <>
      <AdminModal
        wide
        title={isPending ? 'Evaluar comprobante de pago' : 'Detalles de la transacción'}
        subtitle="Verifica la acreditación bancaria antes de confirmar o modificar el estado."
        onClose={() => {
          if (!busy) onClose()
        }}
        footer={
          <div className="flex flex-wrap items-center justify-between w-full gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className={adminSecondaryButton}
            >
              Cerrar
            </button>

            <div className="flex items-center gap-2">
              {/* Reject Button */}
              {(!isRejected || isPending) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    onReview(
                      false,
                      note.trim() || 'No pudimos confirmar el pago en la cuenta bancaria.'
                    )
                  }
                  className={`${adminSecondaryButton} border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400`}
                >
                  <MS name="cancel" className="text-[17px]" />
                  <span>{isApproved ? 'Cambiar a Rechazado' : 'Rechazar pago'}</span>
                </button>
              )}

              {/* Approve Button */}
              {(!isApproved || isPending) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onReview(true, note.trim() || undefined)}
                  className={`${adminPrimaryButton} bg-[#107C41] hover:bg-[#0E6C38] border-[#107C41] text-white`}
                >
                  <MS name="check_circle" className="text-[18px]" />
                  <span>
                    {busy
                      ? 'Actualizando…'
                      : isRejected
                        ? 'Revertir y Aprobar'
                        : 'Aprobar y activar suscripción'}
                  </span>
                </button>
              )}

              {/* If already in state, allow just saving note */}
              {!isPending && note !== (payment.reviewNote ?? '') && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onReview(isApproved, note.trim() || undefined)}
                  className={adminPrimaryButton}
                >
                  <MS name="save" className="text-[17px]" />
                  <span>Actualizar nota</span>
                </button>
              )}
            </div>
          </div>
        }
      >
        <div className="flex flex-col gap-3 py-1">
          {/* Status Alert Banner */}
          {isPending && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 flex items-start gap-2.5 text-xs text-amber-950">
              <span className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
                <MS name="pending_actions" className="text-[17px]" />
              </span>
              <div>
                <p className="font-bold text-sm text-amber-900">Pago pendiente de confirmación</p>
                <p className="mt-0.5 leading-relaxed text-amber-800">
                  Verifica que la referencia y el monto hayan ingresado en el extracto bancario. Al aprobar, se activará
                  automáticamente la suscripción del comercio y se le notificará por push y correo.
                </p>
              </div>
            </div>
          )}

          {isApproved && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 flex items-start gap-2.5 text-xs text-emerald-950">
              <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <MS name="verified" className="text-[17px]" />
              </span>
              <div>
                <p className="font-bold text-sm text-emerald-900">Pago Aprobado y Suscripción Activa</p>
                <p className="mt-0.5 leading-relaxed text-emerald-800">
                  Esta transacción ya fue verificada. El cliente cuenta con acceso activo a su plan NovusPOS.
                </p>
              </div>
            </div>
          )}

          {isRejected && (
                <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3 flex items-start gap-2.5 text-xs text-rose-950">
                  <span className="w-7 h-7 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
                    <MS name="cancel" className="text-[17px]" />
                  </span>
                  <div>
                      <p className="font-bold text-sm text-rose-900">Pago Rechazado</p>
                      <p className="mt-0.5 leading-relaxed text-rose-800">
                        Esta transacción fue rechazada. Si el cliente aclaró el pago, puedes revertir la decisión usando el botón de aprobar.
                      </p>
                  </div>
                </div>
          )}

                {/* Amount Header Banner */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-container p-3 border border-outline-variant/40">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold block">
                      Monto declarado
                    </span>
                    <span className="text-2xl font-bold font-mono text-primary">
                      {formatPaymentMoney(payment.amount, payment.currency)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-on-surface-variant font-medium">Estado actual:</span>
                    <AdminBadge
                      tone={
                        payment.status === 'approved'
                          ? 'success'
                          : payment.status === 'pending'
                            ? 'warning'
                            : 'error'
                      }
                    >
                      {payment.status === 'approved'
                        ? 'Aprobado'
                        : payment.status === 'pending'
                          ? 'Por Aprobar'
                          : 'Rechazado'}
                    </AdminBadge>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 items-start">
                  {/* Payment Details Column */}
                  <div className="flex flex-col gap-2">
                    <span className="text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold">
                      Datos de la operación
                    </span>
                    <div className="rounded-xl border border-outline-variant/50 bg-surface-container-lowest p-3 flex flex-col gap-2 text-xs">
                      {rows.map(([label, value]) => (
                        <div
                          key={label}
                          className="flex items-center justify-between gap-2 border-b border-outline-variant/30 pb-2 last:border-0 last:pb-0"
                        >
                          <span className="text-on-surface-variant">{label}:</span>
                          <span className="font-semibold text-on-surface text-right truncate max-w-[200px]">
                            {value}
                          </span>
                        </div>
                      ))}

                      {/* Reference with 1-click Copy */}
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-outline-variant/40">
                        <span className="text-on-surface-variant font-medium">Nº Referencia:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-primary bg-primary/5 px-2 py-0.5 rounded border border-primary/20 text-xs">
                            {payment.reference}
                          </span>
                          <button
                            type="button"
                            title="Copiar número de referencia"
                            onClick={copyReference}
                            className="p-1 rounded hover:bg-surface-container text-on-surface-variant hover:text-primary transition cursor-pointer"
                          >
                            <MS name={copiedRef ? 'done' : 'content_copy'} className="text-[16px]" />
                          </button>
                          {copiedRef && (
                            <span className="text-[10px] text-emerald-600 font-bold">¡Copiado!</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Proof of Payment (Comprobante) Column */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold">
                        Comprobante enviado
                      </span>
                      {hasProof && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setZoomProof(true)}
                            className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
                          >
                            <MS name="zoom_in" className="text-[16px]" /> Ampliar
                          </button>
                          <a
                            href={payment.proofUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                          >
                            <MS name="open_in_new" className="text-[14px]" /> Nueva pestaña
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-outline-variant/50 bg-surface-container-low p-2 flex items-center justify-center min-h-[220px]">
                      {hasProof ? (
                        <img
                          src={payment.proofUrl}
                          alt="Comprobante de pago"
                          onClick={() => setZoomProof(true)}
                          className="max-h-56 w-full rounded-lg object-contain cursor-pointer hover:opacity-95 transition"
                          onError={() => setImgError(true)}
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-1.5 py-8 text-on-surface-variant">
                          <MS
                            name={payment.proofUrl?.trim() ? 'broken_image' : 'receipt_long'}
                            className="text-[36px] text-outline"
                          />
                          <span className="text-xs font-medium">
                            {payment.proofUrl?.trim()
                              ? 'No se pudo cargar la imagen del comprobante'
                              : 'Sin comprobante adjunto'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Review Note & Quick Presets */}
                <div className="flex flex-col gap-1.5 mt-1">
                  <span className="text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold">
                    Nota u observación de revisión (se adjunta al correo del cliente)
                  </span>

                  {/* Quick chips */}
                  <div className="flex flex-wrap gap-1.5 mb-1">
                    {QUICK_NOTES.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setNote(preset.note)}
                        className="rounded-md border border-outline-variant/40 bg-surface hover:bg-surface-container px-2 py-0.5 text-[11px] text-on-surface-variant transition active:scale-95 cursor-pointer"
                      >
                        + {preset.label}
                      </button>
                    ))}
                  </div>

                  <textarea
                    id="admin-payment-note"
                    rows={2}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Ejemplo: Acreditación confirmada en Banesco a las 14:30..."
                    className={`${adminInput} h-auto py-2 text-xs leading-relaxed`}
                  />
                </div>
            </div>
      </AdminModal>

      {/* Fullscreen Zoom Modal */}
      {zoomProof && hasProof && (
        <AdminModal
          wide
          title="Comprobante de pago (Vista completa)"
          subtitle={`Referencia: ${payment.reference} · ${payment.userName}`}
          onClose={() => setZoomProof(false)}
          footer={
            <div className="flex justify-between items-center w-full">
              <a
                href={payment.proofUrl}
                download={`comprobante-${payment.reference}.png`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <MS name="download" className="text-[16px]" /> Descargar archivo
              </a>
              <button
                type="button"
                onClick={() => setZoomProof(false)}
                className={adminSecondaryButton}
              >
                Cerrar vista
              </button>
            </div>
          }
        >
          <div className="flex items-center justify-center p-2 bg-slate-900/5 rounded-xl max-h-[75vh] overflow-auto">
            <img
              src={payment.proofUrl}
              alt="Comprobante en tamaño completo"
              className="max-h-[70vh] w-auto max-w-full rounded-lg object-contain shadow-md"
            />
          </div>
        </AdminModal>
      )}
    </>
  )
}
