import { Fragment, useEffect, useRef, type ReactNode } from 'react'
import { useLandingConfig } from '@/shared/hooks/useLandingConfig'
import { useAuth } from '@/shared/hooks/useAuth'
import { usePlans } from '@/shared/hooks/usePlans'
import { useSubscriptionOverview } from '@/features/subscription/hooks/useSubscriptionOverview'
import { canAcquireSubscriptionPlan, isSubscriptionExpired } from '@/features/subscription/lib/subscriptionStatus'
import { formatPlanPrice } from '@/shared/services/plans/formatPlanPrice'
import { consumeAutoDesktopDownload } from '@/shared/services/landing/desktopDownload'
import { themeToStyle } from '@/shared/services/landing/landingPreview'
import type { LandingConfig, LandingSectionId } from '@/shared/services/landing/types'
import { ComparisonTable } from '@/features/landing/components/ComparisonTable'
import { FinalCta } from '@/features/landing/components/FinalCta'
import { HardwareFaq } from '@/features/landing/components/HardwareFaq'
import { Hero } from '@/features/landing/components/Hero'
import { KeyFeatures } from '@/features/landing/components/KeyFeatures'
import { Pricing } from '@/features/landing/components/Pricing'
import { ProductCatalog } from '@/features/landing/components/ProductCatalog'
import { SiteHeader } from '@/features/landing/components/SiteHeader'
import { Footer } from '@/features/landing/components/Footer'

/** Orden: Hero → secciones configurables → Footer. El dueño decide visibilidad y orden. */
function renderSection(
  id: LandingSectionId,
  config: LandingConfig,
  purchase: {
    getHref?: (planId: string) => string
    label?: string
    statusMessage?: string
    retry?: () => void
  },
  plans: {
    items: ReturnType<typeof usePlans>['plans']
    isLoading: boolean
    error: string | null
    retry: () => void
    priceSummary: string
  },
): ReactNode {
  switch (id) {
    case 'features':
      return <KeyFeatures section={config.copy.features} />
    case 'products':
      return <ProductCatalog section={config.copy.products} />
    case 'comparison':
      return <ComparisonTable section={config.copy.comparison} planPriceSummary={plans.priceSummary} />
    case 'pricing':
      return (
        <Pricing
          section={config.copy.pricing}
          plans={plans.items}
          isLoading={plans.isLoading}
          error={plans.error}
          onRetryPlans={plans.retry}
          getPurchaseHref={purchase.getHref}
          purchaseLabel={purchase.label}
          purchaseStatusMessage={purchase.statusMessage}
          onRetrySubscription={purchase.retry}
        />
      )
    case 'faq':
      return <HardwareFaq section={config.copy.faq} />
    case 'finalCta':
      return <FinalCta section={config.copy.finalCta} download={config.download} />
  }
}

export function LandingPage() {
  const { config } = useLandingConfig()
  const { isAuthenticated } = useAuth()
  const { plans, isLoading: arePlansLoading, error: plansError, refresh: refreshPlans } = usePlans()
  const {
    overview: billingOverview,
    isLoading: isSubscriptionLoading,
    error: subscriptionError,
    refresh: refreshSubscription,
  } = useSubscriptionOverview(isAuthenticated)
  const autoDownloadHandled = useRef(false)
  const visible = config.sections.filter((section) => section.visible)
  const subscription = billingOverview?.subscription
  const canAcquirePlan = !isAuthenticated || (
    !isSubscriptionLoading
    && Boolean(billingOverview)
    && canAcquireSubscriptionPlan(subscription)
  )
  const expiredPlan = subscription ? isSubscriptionExpired(subscription) : false
  const purchase = {
    getHref: canAcquirePlan
      ? (planId: string) => {
          const query = new URLSearchParams({ plan: planId }).toString()
          return isAuthenticated
            ? `/panel/suscripcion?${query}`
            : `/auth/login?next=subscription&${query}`
        }
      : undefined,
    label: expiredPlan ? 'Renovar suscripción' : 'Adquirir plan',
    statusMessage: isAuthenticated && isSubscriptionLoading
      ? 'Verificando el estado de tu suscripción…'
      : isAuthenticated && !billingOverview
        ? subscriptionError ?? 'No pudimos verificar tu suscripción.'
        : undefined,
    retry: isAuthenticated && !isSubscriptionLoading && !billingOverview
      ? () => { void refreshSubscription() }
      : undefined,
  }
  const planPriceSummary = arePlansLoading
    ? 'Consultando los precios de los planes…'
    : plans.length > 0
      ? plans.map((plan) => `${plan.name}: ${formatPlanPrice(plan)} ${(plan.currency || 'USD').toUpperCase()} / ${plan.interval === 'year' ? 'año' : 'mes'}`).join(' · ')
      : 'Consulta los planes disponibles en la sección de precios.'
  const pricing = {
    items: plans,
    isLoading: arePlansLoading,
    error: plansError,
    retry: () => { void refreshPlans() },
    priceSummary: planPriceSummary,
  }

  useEffect(() => {
    if (!isAuthenticated || autoDownloadHandled.current) return
    autoDownloadHandled.current = true
    void consumeAutoDesktopDownload().catch(() => {
      // El usuario puede reintentar desde el botón de descarga.
    })
  }, [isAuthenticated])

  return (
    <div className="w-full bg-surface" style={themeToStyle(config.theme)}>
      <SiteHeader header={config.copy.header} logo={config.logos.header} visibleSections={visible.map((section) => section.id)} />
      <main className="w-full pt-20 bg-surface">
        <Hero hero={config.copy.hero} screenshots={config.screenshots} download={config.download} />
        {visible.map((section) => (
          <Fragment key={section.id}>{renderSection(section.id, config, purchase, pricing)}</Fragment>
        ))}
      </main>
      <Footer
        footer={config.copy.footer}
        logo={config.logos.footer}
        visibleSections={visible.map((section) => section.id)}
      />
    </div>
  )
}
