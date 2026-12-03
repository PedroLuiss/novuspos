import { useEffect, useState } from 'react'
import { useExchangeRate } from '@/shared/hooks/useExchangeRate'
import { usePaymentMethods } from '@/shared/hooks/usePaymentMethods'
import { IS_DEMO_AUTH } from '@/shared/lib/env'
import { MS } from '@/shared/ui/MS'
import { usePaymentDraft } from '../hooks/usePaymentDraft'
import { usePaymentSubmission } from '../hooks/usePaymentSubmission'
import { formatBolivares, formatDate, formatExchangeRate, formatMoney } from '../lib/formatters'
import { hasErrors, validatePaymentDraft } from '../lib/paymentValidation'
import type { PaymentFieldErrors, PaymentRecord, Plan, Subscription } from '../types'
import { PaymentAccountCard } from './PaymentAccountCard'
import { PaymentMethodSelector } from './PaymentMethodSelector'
import { PaymentPartsEditor } from './PaymentPartsEditor'
import { PaymentRateCard } from './PaymentRateCard'
import { PaymentSteps } from './PaymentSteps'
import { PaymentSummary } from './PaymentSummary'
import { ProvisionalActivationKey } from './ProvisionalActivationKey'

interface Props {
  subscription: Subscription
  plan: Plan
  onClose: () => void
  onPaid: (payment: PaymentRecord) => void
}

/** Modal de tres pasos para reportar el pago de la suscripción. */
export function PaySubscriptionModal({ subscription, plan, onClose, onPaid }: Props) {
  const [step, setStep] = useState(1)
  const [stepErrors, setStepErrors] = useState<PaymentFieldErrors>({})
  const [submitted, setSubmitted] = useState<PaymentRecord | null>(null)
  const { draft, update, clear } = usePaymentDraft(subscription.id)
  const { activeMethods, isLoading: isMethodsLoading } = usePaymentMethods()
  const { rate, isLoading: isRateLoading, error: rateError } = useExchangeRate()
  const { isSubmitting, fieldErrors, formError, submit, clearErrors } = usePaymentSubmission((payment) => {
    clear()
    onPaid(payment)
    setSubmitted(payment)
  })

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const errors = { ...stepErrors, ...fieldErrors }
  const readyMethods = activeMethods.filter((item) => item.rows.length > 0)
  const account = readyMethods.find((item) => item.id === draft.method) ?? null
  const hasIncompleteMethods = activeMethods.some((item) => item.rows.length === 0)
  const amountValue = plan.price
  const amount = formatMoney(amountValue, plan.currency)
  const intervalLabel = plan.interval === 'year' ? 'al año' : 'al mes'
  const rateLabel = rate ? formatExchangeRate(rate.rate) : null
  const totalLabel = rate ? formatBolivares(amountValue * rate.rate) : null
  const totalBsValue = rate && Number.isFinite(rate.rate) && rate.rate > 0
    ? Math.round(amountValue * rate.rate * 100) / 100
    : null
  const sourceLabel = rate?.fallback ? 'Tasa de referencia' : 'Tasa BCV del día'
  const dateLabel = rate?.date ? formatDate(rate.date) : undefined

  const patch = (values: Parameters<typeof update>[0]) => {
    setStepErrors({})
    clearErrors()
    update(values)
  }

  const goNext = () => {
    if (step === 1 && !account && isMethodsLoading) return
    if (step === 1) {
      const relevant: PaymentFieldErrors = {}
      if (!draft.method || !account) relevant.method = 'Elige un método de pago configurado.'
      if (isRateLoading) return
      if (totalBsValue === null) {
        relevant.amountBsTotal = 'La tasa de cambio no está disponible. Inténtalo nuevamente más tarde.'
      }
      setStepErrors(relevant)
      if (Object.keys(relevant).length === 0) setStep(step + 1)
      return
    }

    const found = validatePaymentDraft(draft, totalBsValue ?? undefined)
    const relevant: PaymentFieldErrors = {
      parts: found.parts,
      amountBsTotal: found.amountBsTotal,
      proofGroup: found.proofGroup,
    }
    setStepErrors(relevant)
    if (!hasErrors(relevant)) setStep(step + 1)
  }

  const send = () => {
    const found = validatePaymentDraft(draft, totalBsValue ?? undefined)
    if (hasErrors(found)) {
      setStepErrors(found)
      setStep(!draft.method || !account ? 1 : 2)
      return
    }
    if (!draft.method || !account || !rate || totalBsValue === null) return
    const firstPart = draft.parts[0]
    if (!firstPart) return
    void submit({
      subscriptionId: subscription.id,
      planId: plan.id,
      method: draft.method,
      reference: firstPart.reference,
      paidAt: firstPart.paidAt,
      bank: `${firstPart.bankCode} - ${firstPart.bankName}`,
      exchangeRate: rate.rate,
      amountBsTotal: totalBsValue,
      parts: draft.parts.map((part) => ({
        reference: part.reference,
        paidAt: part.paidAt,
        bankCode: part.bankCode,
        bankName: part.bankName,
        amountBs: Number(part.amountBs),
        proofName: part.proofName ?? '',
        proofDataUrl: part.proofDataUrl ?? '',
      })),
    })
  }

  return (
    <div
      className="fixed inset-0 z-[70] bg-on-surface/40 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-space-md"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pay-subscription-title"
        className="w-full max-w-2xl max-h-[94vh] overflow-y-auto rounded-t-2xl sm:rounded-xl bg-surface-container-lowest shadow-2xl flex flex-col"
      >
        <header className="p-space-lg pb-space-sm flex items-start justify-between gap-space-sm">
          <div>
            <h2 id="pay-subscription-title" className="font-headline-sm text-headline-sm text-on-surface font-bold">
              {submitted ? '¡Recibimos tu pago!' : 'Pagar suscripción'}
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
              {plan.name} · {amount} {intervalLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface-variant flex items-center justify-center shrink-0"
          >
            <MS name="close" className="text-lg" />
          </button>
        </header>

        {submitted ? (
          <div className="px-space-lg pb-space-lg flex flex-col items-center text-center gap-space-sm">
            <div className="w-16 h-16 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <MS name="check_circle" filled className="text-3xl" />
            </div>
            <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">Tu pago está en revisión</h3>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-md">
              Guardamos {submitted.parts?.length ?? 1} comprobante(s) por un total de{' '}
              <strong className="font-mono">{submitted.amountBsTotal ? formatBolivares(submitted.amountBsTotal) : amount}</strong>.
              Tu acceso de escritorio queda habilitado provisionalmente mientras se revisa el pago.
            </p>
            <ProvisionalActivationKey activationKey={submitted.activationKey} />
            {!submitted.activationKey && (
              <p className="max-w-md rounded-lg bg-error-container px-3 py-2 text-left text-xs text-on-error-container" role="alert">
                El servidor recibió el pago, pero no devolvió la KEY provisional. Actualiza el panel y contacta a soporte antes de usar el escritorio.
              </p>
            )}
            <button
              type="button"
              onClick={onClose}
              className="mt-space-sm px-space-lg py-2.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold"
            >
              Entendido
            </button>
          </div>
        ) : (
          <>
            <div className="px-space-lg pb-space-md">
              <PaymentSteps current={step} />
            </div>
            <div className="px-space-lg pb-space-md flex flex-col gap-space-md">
              {formError && (
                <div className="p-space-sm rounded-lg bg-error-container text-on-error-container font-body-sm text-body-sm" role="alert">
                  {formError}
                </div>
              )}
              {errors.proofGroup && (
                <div className="p-space-sm rounded-lg bg-error-container text-on-error-container font-body-sm text-body-sm" role="alert">
                  {errors.proofGroup}
                </div>
              )}

              {step === 1 && (
                <>
                  <div className="rounded-lg bg-primary-fixed/40 p-space-sm flex items-start gap-space-xs">
                    <MS name="info" className="text-primary text-[18px] shrink-0 mt-0.5" />
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      Realiza el pago de {amount} ({intervalLabel}) con los datos de NovusPOS y luego regresa aquí para
                      reportarlo.
                    </p>
                  </div>
                  <PaymentMethodSelector
                    options={readyMethods}
                    value={draft.method}
                    error={errors.method}
                    isLoading={isMethodsLoading}
                    onChange={(method) => patch({ method })}
                  />
                  {!isMethodsLoading && readyMethods.length === 0 && (
                    <p className="rounded-lg bg-error-container px-space-sm py-space-xs font-body-sm text-body-sm text-on-error-container">
                      Todavía no hay métodos de pago disponibles. Vuelve a intentarlo en unos minutos.
                    </p>
                  )}
                  {!isMethodsLoading && hasIncompleteMethods && (
                    <p className="rounded-lg bg-error-container px-space-sm py-space-xs font-body-sm text-body-sm text-on-error-container">
                      Algunos métodos de pago están activos pero no tienen datos de cobro. El administrador debe completarlos antes de usarlos.
                    </p>
                  )}
                  {account ? (
                    <>
                      <PaymentAccountCard account={account} />
                      <PaymentRateCard
                        rateLabel={rateLabel}
                        totalLabel={totalLabel}
                        usdLabel={amount}
                        sourceLabel={sourceLabel}
                        dateLabel={dateLabel}
                        isFallback={Boolean(rate?.fallback)}
                        isLoading={isRateLoading}
                        error={rateError}
                      />
                    </>
                  ) : (
                    <div className="rounded-lg border border-dashed border-outline-variant p-space-lg text-center font-body-sm text-body-sm text-on-surface-variant">
                      {draft.method && !isMethodsLoading
                        ? 'Ese método ya no está disponible. Elige otro para continuar.'
                        : 'Elige un método para ver los datos de pago y el monto en bolívares.'}
                    </div>
                  )}
                  {IS_DEMO_AUTH && (
                    <p className="font-label-sm text-label-sm text-outline">Datos de ejemplo para probar el flujo.</p>
                  )}
                </>
              )}

              {step === 2 && (
                <>
                  <div className="rounded-lg bg-surface-container p-space-sm">
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      <strong className="text-on-surface">Pagos parciales:</strong> registra cada transferencia con su banco,
                      referencia, monto y comprobante. La suma debe coincidir con el total requerido.
                    </p>
                  </div>
                  <PaymentPartsEditor
                    parts={draft.parts}
                    errors={errors.parts}
                    totalError={errors.amountBsTotal}
                    expectedTotal={totalBsValue}
                    onChange={(parts) => patch({ parts })}
                  />
                </>
              )}

              {step === 3 && account && (
                <>
                  <PaymentSummary
                    planName={plan.name}
                    account={account}
                    draft={draft}
                    amount={amount}
                    intervalLabel={intervalLabel}
                    rateLabel={rateLabel}
                    totalLabel={totalLabel}
                    onEditMethod={() => setStep(1)}
                    onEditProof={() => setStep(2)}
                  />
                  <ProvisionalActivationKey />
                </>
              )}
            </div>
          </>
        )}

        {!submitted && (
          <footer className="sticky bottom-0 px-space-lg py-space-md border-t border-outline-variant bg-surface-container-lowest flex items-center justify-between gap-space-sm rounded-b-xl">
            <button
              type="button"
              onClick={() => (step === 1 ? onClose() : setStep(step - 1))}
              className="px-space-md py-2 rounded-lg text-on-surface-variant hover:bg-surface-container font-label-md text-label-md font-semibold"
            >
              {step === 1 ? 'Cancelar' : 'Atrás'}
            </button>
            {step < 3 ? (
              <button
                type="button"
                onClick={goNext}
                className="px-space-lg py-2.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold flex items-center gap-1.5"
              >
                Continuar <MS name="arrow_forward" className="text-[17px]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={send}
                disabled={isSubmitting || !account || !rate}
                className="px-space-lg py-2.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold flex items-center gap-1.5 disabled:opacity-60"
              >
                {isSubmitting ? 'Enviando…' : 'Enviar pago'}
                {!isSubmitting && <MS name="send" className="text-[17px]" />}
              </button>
            )}
          </footer>
        )}
      </div>
    </div>
  )
}
