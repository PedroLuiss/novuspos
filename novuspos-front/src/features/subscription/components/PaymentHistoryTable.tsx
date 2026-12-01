import { useState } from 'react'
import { paymentMethodLabel } from '@/shared/services/payment-methods/paymentMethodLabels'
import { MS } from '@/shared/ui/MS'
import { paymentStatusLabels } from '../data/subscription-data'
import { formatBolivares, formatDate, formatMoney } from '../lib/formatters'
import { filterPayments, paymentPeriod, paymentPlanName, type PaymentFilter } from '../lib/paymentPresentation'
import type { PaymentRecord, Plan, Subscription } from '../types'
import { PaymentFilterBar } from './PaymentFilterBar'

interface Props {
  payments: PaymentRecord[]
  plans: Plan[]
  subscription: Subscription
  methodLabels: Record<string, string>
}

const STATUS_STYLE: Record<PaymentRecord['status'], string> = {
  pending_review: 'bg-white text-amber-700 border border-amber-300',
  approved: 'bg-white text-emerald-700 border border-emerald-300',
  rejected: 'bg-white text-rose-700 border border-rose-300',
}

/** Historial de pagos: a qué suscripción corresponden y en qué estado están. */
export function PaymentHistoryTable({ payments, plans, subscription, methodLabels }: Props) {
  const [status, setStatus] = useState<PaymentFilter>('all')
  const [query, setQuery] = useState('')
  const visible = filterPayments(payments, status, query)

  return (
    <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-6 sm:p-7 shadow-sm flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <MS name="history" className="text-[22px]" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-on-surface">Historial de Transacciones y Pagos</h2>
          <span className="text-xs text-on-surface-variant">
            Registro cronológico de todos los comprobantes y pagos reportados para tu comercio.
          </span>
        </div>
      </div>

      <PaymentFilterBar
        status={status}
        query={query}
        visible={visible.length}
        total={payments.length}
        onStatus={setStatus}
        onQuery={setQuery}
      />

      {visible.length === 0 ? (
        <div className="rounded-xl bg-surface-container-low p-8 text-center text-xs text-on-surface-variant border border-outline-variant/30 flex flex-col items-center gap-2">
          <MS name="receipt_long" className="text-[28px] text-outline" />
          <p>
            {payments.length === 0
              ? 'Aún no has reportado pagos en tu cuenta. Al realizar tu primer pago aparecerá listado aquí con su comprobante.'
              : 'No se encontraron pagos con los filtros seleccionados.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-outline-variant/40">
          <table className="w-full text-left min-w-[900px]">
            <thead>
              <tr className="text-on-surface-variant text-[11px] font-bold uppercase tracking-wider bg-surface-container-low/70 border-b border-outline-variant/40">
                <th className="py-3 px-4">Plan / Periodo</th>
                <th className="py-3 px-4">Referencia</th>
                <th className="py-3 px-4">Fecha Pago</th>
                <th className="py-3 px-4">Método</th>
                <th className="py-3 px-4">Banco Emisor</th>
                <th className="py-3 px-4">Monto</th>
                <th className="py-3 px-4">Estado</th>
                <th className="py-3 px-4 text-right">Comprobantes</th>
              </tr>
            </thead>
            <tbody className="text-xs divide-y divide-outline-variant/30">
              {visible.map((payment) => (
                <tr key={payment.id} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="py-3 px-4">
                    <span className="block font-bold text-on-surface">
                      {paymentPlanName(payment, plans, subscription)}
                    </span>
                    <span className="block text-[11px] text-on-surface-variant font-mono">
                      {paymentPeriod(payment.paidAt)}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-on-surface">
                    <span className="bg-surface-container px-2 py-0.5 rounded text-[11px]">
                      {payment.reference}
                    </span>
                    {(payment.parts?.length ?? 0) > 1 && (
                      <span className="block mt-1 text-[10px] font-sans font-semibold text-primary">
                        {payment.parts?.length} pagos parciales
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono text-on-surface-variant">{formatDate(payment.paidAt)}</td>
                  <td className="py-3 px-4 text-on-surface-variant font-medium">
                    {paymentMethodLabel(payment.method, methodLabels)}
                  </td>
                  <td className="py-3 px-4 text-on-surface-variant">
                    {payment.parts?.length
                      ? payment.parts.map((part) => (
                          <span key={part.id} className="block whitespace-nowrap">
                            {part.bankCode} - {part.bankName}
                          </span>
                        ))
                      : payment.bank}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-on-surface">
                    {formatMoney(payment.amount, payment.currency)}
                    {payment.amountBsTotal != null && (
                      <span className="block text-[10px] font-sans font-medium text-on-surface-variant">
                      {formatBolivares(payment.amountBsTotal)}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_STYLE[payment.status]}`}>
                      {paymentStatusLabels[payment.status]}
                    </span>
                    {payment.reviewNote && (
                      <span className="block text-[11px] text-error font-medium mt-1 max-w-[200px]">
                        {payment.reviewNote}
                      </span>
                    )}
                    {payment.status === 'pending_review' && (
                      <span className="block text-[10px] text-on-surface-variant mt-0.5 max-w-[180px]">
                        En verificación bancaria.
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {payment.parts?.length ? (
                      <div className="flex flex-col items-end gap-1">
                        {payment.parts.map((part, index) => (
                          <a
                            key={part.id}
                            href={part.proofDataUrl}
                            download={part.proofName ?? `comprobante-${index + 1}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary font-semibold text-[10px] border border-outline-variant/30 transition"
                          >
                            <MS name="visibility" className="text-[13px]" />
                            Parte {index + 1}
                          </a>
                        ))}
                      </div>
                    ) : payment.proofDataUrl ? (
                      <a
                        href={payment.proofDataUrl}
                        download={payment.proofName ?? 'comprobante'}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary font-semibold text-xs border border-outline-variant/30 transition"
                      >
                        <MS name="visibility" className="text-[15px]" />
                        <span>Ver soporte</span>
                      </a>
                    ) : (
                      <span className="text-outline text-xs">Sin archivo</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
