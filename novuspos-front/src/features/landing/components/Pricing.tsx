import { Skeleton, SkeletonLines } from '@/shared/ui/Skeleton'
import type { PlanOption } from '@/shared/services/plans/types'
import { formatPlanPrice } from '@/shared/services/plans/formatPlanPrice'
import type { LandingCopy } from '@/shared/services/landing/types'
import { MS } from './HeroHeader'

type PlanBenefits = LandingCopy['pricing']['benefits']

interface PlanPriceProps {
  name: string
  price: string
  period: string
  note: string
  ribbon?: string
  onSale?: boolean
  compatibility: string
  benefits: PlanBenefits
  purchaseHref?: string
  purchaseLabel: string
}

/** Tarjeta de precio reutilizable; los planes vienen del catálogo del dueño. */
function PlanPriceCard({
  name,
  price,
  period,
  note,
  ribbon,
  onSale,
  compatibility,
  benefits,
  purchaseHref,
  purchaseLabel
}: PlanPriceProps) {
  return (
    <article
      className={`w-full rounded-2xl bg-surface-container-lowest p-space-xl shadow-xl relative overflow-hidden ${
        onSale ? 'ring-2 ring-primary' : 'ring-1 ring-outline-variant'
      }`}
    >
      {ribbon && (
        <div className="absolute -right-12 top-7 rotate-45 bg-secondary text-on-secondary font-label-sm text-label-sm font-bold py-1 px-14 shadow-sm">
          {ribbon}
        </div>
      )}
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-space-sm mb-space-md">
        <div>
          <span className="font-headline-sm text-headline-sm text-on-surface font-bold block">{name}</span>
          <span className="font-body-sm text-body-sm text-on-surface-variant">{compatibility}</span>
        </div>
        <div className="text-left sm:text-right">
          <div className="flex items-baseline gap-1">
            <span className="font-display text-display text-primary font-extrabold font-numeric-total">{price}</span>
            <span className="font-body-md text-body-md text-on-surface-variant font-medium">USD / {period}</span>
          </div>
          <span className="font-label-sm text-label-sm text-secondary font-bold block">{note}</span>
        </div>
      </div>

      <div className="flex flex-col gap-space-sm">
        {benefits.map((item, index) => (
          <div key={`${item.strong}-${index}`} className="flex items-start gap-space-sm">
            <MS name="check_circle" className="text-secondary text-[20px] shrink-0 mt-0.5" />
            <span className="font-body-md text-body-md text-on-surface">
              <strong>{item.strong}</strong>
              {item.rest}
            </span>
          </div>
        ))}
      </div>

      {purchaseHref && (
        <a
          href={purchaseHref}
          className="mt-space-lg inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-space-md py-2.5 font-label-md text-label-md font-semibold text-white shadow-sm transition hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <MS name="payments" className="text-[20px]" />
          {purchaseLabel}
        </a>
      )}
    </article>
  )
}

interface PricingProps {
  section: LandingCopy['pricing']
  plans: PlanOption[]
  isLoading: boolean
  error: string | null
  onRetryPlans: () => void
  getPurchaseHref?: (planId: string) => string
  purchaseLabel?: string
  purchaseStatusMessage?: string
  onRetrySubscription?: () => void
}

function LoadingPlanCards() {
  return (
    <div className="grid w-full grid-cols-1 md:grid-cols-2 gap-space-md" role="status" aria-label="Cargando planes">
      {Array.from({ length: 2 }, (_, index) => (
        <article key={index} className="flex flex-col gap-space-md rounded-2xl bg-surface-container-lowest p-space-xl ring-1 ring-outline-variant">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-10 w-32" />
          <SkeletonLines widths={['92%', '80%', '86%', '74%']} />
          <Skeleton className="mt-space-sm h-11 w-full rounded-xl" />
        </article>
      ))}
    </div>
  )
}

/** Sección de precios con los planes publicados desde el panel administrativo. */
export function Pricing({
  section,
  plans,
  isLoading,
  error,
  onRetryPlans,
  getPurchaseHref,
  purchaseLabel = 'Adquirir plan',
  purchaseStatusMessage,
  onRetrySubscription,
}: PricingProps) {
  return (
    <section id="precios" className="w-full bg-surface-container-low py-space-xl">
      <div className="px-margin max-w-6xl mx-auto flex flex-col items-center">
        <div className="text-center max-w-2xl mb-space-xl">
          <span className="font-label-sm text-label-sm text-secondary uppercase font-bold tracking-widest block mb-space-xs">
            {section.eyebrow}
          </span>
          <h2 className="font-headline-lg text-headline-lg text-on-surface font-bold tracking-tight mb-space-xs">{section.title}</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">{section.description}</p>
        </div>

        {isLoading ? (
          <LoadingPlanCards />
        ) : plans.length > 0 ? (
          <div className="grid w-full grid-cols-1 md:grid-cols-2 gap-space-md items-stretch">
            {plans.map((plan) => {
              const monthly = plan.interval === 'month'
              return (
                <PlanPriceCard
                  key={plan.id}
                  name={plan.name}
                  price={formatPlanPrice(plan)}
                  period={monthly ? 'mes' : 'año'}
                  note={monthly ? plan.description : 'Un solo pago al año, sin mensualidades'}
                  ribbon={plan.highlighted ? 'RECOMENDADO' : undefined}
                  onSale={plan.highlighted === true}
                  compatibility={section.compatibility}
                  benefits={section.benefits}
                  purchaseHref={getPurchaseHref?.(plan.id)}
                  purchaseLabel={purchaseLabel}
                />
              )
            })}
          </div>
        ) : (
          <div className="w-full rounded-2xl border border-outline-variant bg-surface-container-lowest p-space-lg text-center">
            <p className="font-body-md text-body-md text-on-surface-variant">
              {error ?? 'No hay planes disponibles en este momento.'}
            </p>
            {error && (
              <button
                type="button"
                onClick={onRetryPlans}
                className="mt-space-sm rounded-lg px-space-md py-2 font-label-md text-label-md font-semibold text-primary hover:bg-primary/5"
              >
                Reintentar
              </button>
            )}
          </div>
        )}

        {error && plans.length > 0 && (
          <p role="status" className="mt-space-sm font-body-sm text-body-sm text-on-surface-variant">
            {error}
          </p>
        )}
        {purchaseStatusMessage && (
          <div role={onRetrySubscription ? 'alert' : 'status'} className="mt-space-sm text-center font-body-sm text-body-sm text-on-surface-variant">
            <span>{purchaseStatusMessage}</span>
            {onRetrySubscription && (
              <button
                type="button"
                onClick={onRetrySubscription}
                className="ml-2 font-semibold text-primary hover:underline"
              >
                Reintentar
              </button>
            )}
          </div>
        )}

        <p className="font-body-sm text-body-sm text-on-surface-variant text-center mt-space-md">{section.footnote}</p>
      </div>
    </section>
  )
}
