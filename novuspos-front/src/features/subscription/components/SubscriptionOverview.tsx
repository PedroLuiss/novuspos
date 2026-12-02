import { useMemo, useState } from 'react'
import { usePaymentMethods } from '@/shared/hooks/usePaymentMethods'
import { navigate } from '@/shared/router/navigation'
import { useSearch } from '@/shared/router/useRouter'
import { paymentMethodLabels } from '@/shared/services/payment-methods/paymentMethodLabels'
import { MS } from '@/shared/ui/MS'
import { useSubscriptionOverview } from '../hooks/useSubscriptionOverview'
import { canSwitchPlan, isSubscriptionExpired, isTrialSubscription, selectedPlanId } from '../lib/subscriptionStatus'
import type { Plan } from '../types'
import { PaymentHistoryTable } from './PaymentHistoryTable'
import { PaySubscriptionModal } from './PaySubscriptionModal'
import { PlanCatalog } from './PlanCatalog'
import { SubscriptionCard } from './SubscriptionCard'
import { SubscriptionSkeleton } from './SubscriptionSkeleton'

/** Contenedor del módulo de suscripciones: coordina catálogo, tarjeta de estado y pagos. */
export function SubscriptionOverview() {
  const { overview, isLoading, error, refresh } = useSubscriptionOverview()
  const search = useSearch()
  const requestedPlanId = new URLSearchParams(search).get('plan')
  const { methods } = usePaymentMethods()
  const methodLabels = useMemo(() => paymentMethodLabels(methods), [methods])
  const [isPayOpen, setIsPayOpen] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)

  const canSwitch = overview ? canSwitchPlan(overview.subscription) : false
  const isTrial = overview ? isTrialSubscription(overview.subscription) : false
  const isExpired = overview ? isSubscriptionExpired(overview.subscription) : false
  const isPendingReview = overview?.subscription.status === 'pending_review'
  const hasApprovedPayment = overview?.payments.some((payment) => payment.status === 'approved') ?? false
  const needsSubscription = Boolean(overview && !isTrial && !isPendingReview && !hasApprovedPayment)
  const currentPlanId = overview
    ? needsSubscription
      ? ''
      : selectedPlanId(overview.subscription, overview.payments)
    : ''
  const requestedPlan = overview?.plans.find((item) => item.id === requestedPlanId)
  const autoSelectedPlan = canSwitch ? requestedPlan : undefined
  const isPaymentOpen = isPayOpen || Boolean(autoSelectedPlan)

  const openPayment = (plan: Plan) => {
    if (!overview || !canSwitch) return
    setSelectedPlan(plan)
    setIsPayOpen(true)
  }
  const closePayment = () => {
    setIsPayOpen(false)
    setSelectedPlan(null)
    if (requestedPlanId) navigate('/panel/suscripcion', { replace: true })
  }
  const handleSubscriptionAction = () => {
    if (isTrial) {
      document.getElementById('subscription-plan-catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    if (plan) openPayment(plan)
  }

  if (isLoading && !overview) {
    return <SubscriptionSkeleton />
  }

  if (!overview) {
    return (
      <div className="rounded-2xl bg-surface-container-lowest border border-error/20 p-8 shadow-sm flex flex-col gap-4 max-w-lg mx-auto text-center items-center">
        <div className="w-12 h-12 rounded-full bg-error/10 text-error flex items-center justify-center">
          <MS name="error_outline" className="text-[26px]" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-on-surface">No pudimos cargar tu suscripción</h2>
          <p className="text-xs text-on-surface-variant mt-1">{error ?? 'Ocurrió un error al contactar con el servidor de pagos.'}</p>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition shadow-xs cursor-pointer"
        >
          Reintentar
        </button>
      </div>
    )
  }

  const plan = overview.plans.find((item) => item.id === currentPlanId) ?? overview.plans[0]

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <MS name="credit_card" className="text-[24px]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-on-surface">Gestión de Suscripción y Pagos</h1>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Consulta tu plan activo, historial de transacciones y opciones de renovación.
              {isLoading && <span className="text-primary font-medium"> Actualizando…</span>}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          className="self-start sm:self-auto px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-semibold text-xs flex items-center gap-2 transition cursor-pointer border border-outline-variant/40"
        >
          <MS name="sync" className={`text-[17px] ${isLoading ? 'animate-spin text-primary' : ''}`} />
          <span>Actualizar datos</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50/90 dark:bg-rose-950/30 border border-rose-200/90 dark:border-rose-800/60 text-rose-900 dark:text-rose-100 text-xs font-medium flex items-center gap-2.5 shadow-xs" role="alert">
          <MS name="error" className="text-rose-600 dark:text-rose-400 text-[20px] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {needsSubscription && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-primary/20 bg-primary/[0.04] p-5 sm:p-6 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <MS name="workspace_premium" className="text-[22px]" />
            </div>
            <div>
              <h2 className="font-bold text-on-surface">Activa NovusPOS para tu negocio</h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-on-surface-variant">
                Aún no tienes una suscripción activa. Elige el plan que mejor se adapte a tu comercio para habilitar tu licencia y operar sin interrupciones.
              </p>
            </div>
          </div>
          <a
            href="#subscription-plan-catalog"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-primary/90"
          >
            <MS name="payments" className="text-[18px]" />
            <span>Ver planes disponibles</span>
          </a>
        </div>
      )}

      {plan && !needsSubscription && (
        <SubscriptionCard
          subscription={overview.subscription}
          plan={plan}
          isTrial={isTrial}
          canPay={canSwitch}
          onPay={handleSubscriptionAction}
        />
      )}

      <PlanCatalog
        plans={overview.plans}
        currentPlanId={currentPlanId}
        canSwitch={canSwitch}
        isTrial={isTrial}
        isExpired={isExpired}
        isPendingReview={isPendingReview}
        needsSubscription={needsSubscription}
        renewsAt={overview.subscription.renewsAt}
        isLoading={isLoading && overview.plans.length === 0}
        onSelect={openPayment}
      />

      <PaymentHistoryTable
        payments={overview.payments}
        plans={overview.plans}
        subscription={overview.subscription}
        methodLabels={methodLabels}
      />

      {isPaymentOpen && (selectedPlan ?? autoSelectedPlan ?? plan) && (
        <PaySubscriptionModal
          subscription={overview.subscription}
          plan={(selectedPlan ?? autoSelectedPlan ?? plan)!}
          onClose={closePayment}
          onPaid={() => void refresh()}
        />
      )}
    </div>
  )
}
