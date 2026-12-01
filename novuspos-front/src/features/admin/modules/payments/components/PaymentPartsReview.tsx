import { formatAdminDate, formatPaymentMoney } from '@/features/admin/core/lib/adminFormatters'
import type { AdminPaymentPart } from '@/features/admin/core/types'

interface Props {
  parts: AdminPaymentPart[]
}

export function PaymentPartsReview({ parts }: Props) {
  const total = parts.reduce((sum, part) => sum + part.amountBs, 0)

  return (
    <section className="rounded-xl border border-outline-variant/50 bg-surface-container-lowest p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold">
            Comprobantes de pagos parciales
          </h3>
          <p className="mt-0.5 text-xs text-on-surface-variant">
            {parts.length} comprobante(s) · Total transferido {formatPaymentMoney(total, 'VES')}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        {parts.map((part, index) => (
          <article
            key={part.id}
            className="grid grid-cols-1 gap-2 rounded-lg border border-outline-variant/40 bg-surface p-2 sm:grid-cols-[1fr_auto] sm:items-center"
          >
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
              <span className="text-on-surface-variant">Pago parcial</span>
              <span className="text-right font-semibold text-on-surface">{index + 1}</span>
              <span className="text-on-surface-variant">Banco emisor</span>
              <span className="text-right font-semibold text-on-surface">{part.bank}</span>
              <span className="text-on-surface-variant">Referencia</span>
              <span className="text-right font-mono font-bold text-primary">{part.reference}</span>
              <span className="text-on-surface-variant">Fecha</span>
              <span className="text-right font-semibold text-on-surface">{formatAdminDate(part.paidAt)}</span>
              <span className="text-on-surface-variant">Monto</span>
              <span className="text-right font-mono font-bold text-on-surface">{formatPaymentMoney(part.amountBs, 'VES')}</span>
            </div>
            {part.proofUrl ? (
              <a
                href={part.proofUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 text-xs font-semibold text-primary hover:underline"
              >
                <img
                  src={part.proofUrl}
                  alt={`Comprobante parcial ${index + 1}`}
                  className="h-14 w-14 rounded-md border border-outline-variant object-cover"
                />
                Abrir comprobante
              </a>
            ) : (
              <span className="text-xs text-error">Sin comprobante</span>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}
