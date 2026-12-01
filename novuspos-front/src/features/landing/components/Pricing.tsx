import { usePlans } from '@/shared/hooks/usePlans'
import { plansService } from '@/shared/services/plans/plansService'
import type { PlanOption } from '@/shared/services/plans/types'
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
  benefits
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
    </article>
  )
}

function priceLabel(plan: PlanOption): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: plan.currency || 'USD',
    minimumFractionDigits: 2,
  }).format(plan.price)
}

/** Sección de precios con los planes y textos que configura el dueño. */
export function Pricing({ section }: { section: LandingCopy['pricing'] }) {
  const { plans } = usePlans()
  const visiblePlans = plans.length > 0 ? plans : plansService.readCached()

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

        <div className="grid w-full grid-cols-1 md:grid-cols-2 gap-space-md items-stretch">
          {visiblePlans.map((plan) => {
            const monthly = plan.interval === 'month'
            return (
              <PlanPriceCard
                key={plan.id}
                name={plan.name}
                price={priceLabel(plan)}
                period={monthly ? 'mes' : 'año'}
                note={monthly ? plan.description : 'Un solo pago al año, sin mensualidades'}
                ribbon={plan.highlighted ? 'RECOMENDADO' : undefined}
                onSale={plan.highlighted === true}
                compatibility={section.compatibility}
                benefits={section.benefits}
              />
            )
          })}
        </div>

        <p className="font-body-sm text-body-sm text-on-surface-variant text-center mt-space-md">{section.footnote}</p>
      </div>
    </section>
  )
}
