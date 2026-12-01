import { useState } from 'react'
import { MS } from '@/shared/ui/MS'
import type { AdminPayment } from '../types'
import { formatPaymentMoney } from '@/features/admin/core/lib/adminFormatters'
import { adminInput, adminPrimaryButton, adminSecondaryButton } from '@/features/admin/core/lib/adminStyles'
import { AdminBadge, AdminModal } from '@/features/admin/core/ui/AdminUi'
import { PaymentLegacyDetails } from './PaymentLegacyDetails'
import { PaymentPartsReview } from './PaymentPartsReview'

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
  const hasSplitParts = Boolean(payment.parts?.length)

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
                {payment.amountBsTotal !== null && payment.amountBsTotal !== undefined && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-3">
                    <span className="text-xs font-semibold text-on-surface-variant">
                      Total en bolívares{payment.exchangeRate ? ` · tasa ${payment.exchangeRate}` : ''}
                    </span>
                    <span className="font-mono text-lg font-bold text-on-surface">
                      {formatPaymentMoney(payment.amountBsTotal, 'VES')}
                    </span>
                  </div>
                )}
                {hasSplitParts && <PaymentPartsReview parts={payment.parts ?? []} />}

                {!hasSplitParts && <PaymentLegacyDetails payment={payment} methodLabel={methodLabel} />}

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

    </>
  )
}
