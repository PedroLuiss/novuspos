import { useState } from 'react'
import { formatAdminDate } from '@/features/admin/core/lib/adminFormatters'
import { adminSecondaryButton } from '@/features/admin/core/lib/adminStyles'
import { AdminModal } from '@/features/admin/core/ui/AdminUi'
import { MS } from '@/shared/ui/MS'
import type { AdminPayment } from '@/features/admin/core/types'

interface Props {
  payment: AdminPayment
  methodLabel: string
}

export function PaymentLegacyDetails({ payment, methodLabel }: Props) {
  const [imgError, setImgError] = useState(false)
  const [copiedRef, setCopiedRef] = useState(false)
  const [zoomProof, setZoomProof] = useState(false)
  const hasProof = Boolean(payment.proofUrl?.trim()) && !imgError
  const rows: Array<[string, string]> = [
    ['Comercio / Usuario', payment.userName],
    ['Suscripción / Plan', payment.planName],
    ['Banco emisor / destino', payment.bank || 'No especificado'],
    ['Método de cobro', methodLabel],
    ['Fecha del pago', formatAdminDate(payment.paidAt)],
    ['Registrado el', formatAdminDate(payment.createdAt)],
  ]

  const copyReference = () => {
    if (!payment.reference) return
    void navigator.clipboard.writeText(payment.reference)
    setCopiedRef(true)
    window.setTimeout(() => setCopiedRef(false), 2000)
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 items-start">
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
                <span className="font-semibold text-on-surface text-right truncate max-w-[200px]">{value}</span>
              </div>
            ))}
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
                {copiedRef && <span className="text-[10px] text-emerald-600 font-bold">¡Copiado!</span>}
              </div>
            </div>
          </div>
        </div>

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
                  {payment.proofUrl?.trim() ? 'No se pudo cargar la imagen del comprobante' : 'Sin comprobante adjunto'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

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
              <button type="button" onClick={() => setZoomProof(false)} className={adminSecondaryButton}>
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
