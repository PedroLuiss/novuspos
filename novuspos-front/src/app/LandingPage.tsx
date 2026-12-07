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
import { MS } from '@/shared/ui/MS'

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
  const { config, isLoading: isLandingConfigLoading, error: landingConfigError, retry: retryLandingConfig } = useLandingConfig()
  const { isAuthenticated } = useAuth()
  const { plans, isLoading: arePlansLoading, error: plansError, refresh: refreshPlans } = usePlans()
  const {
    overview: billingOverview,
    isLoading: isSubscriptionLoading,
    error: subscriptionError,
    refresh: refreshSubscription,
  } = useSubscriptionOverview(isAuthenticated)
  const autoDownloadHandled = useRef(false)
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

  if (isLandingConfigLoading) {
    return (
      <main
        className="fixed inset-0 z-50 flex min-h-screen items-center justify-center bg-surface"
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <div className="flex flex-col items-center">
          <img src="/novuspos-logo.png" alt="NovusPOS" className="h-12 w-auto" />
          <span
            aria-hidden="true"
            className="mt-space-lg h-9 w-9 animate-spin rounded-full border-[3px] border-primary/20 border-t-primary motion-reduce:animate-none"
          />
          <p className="mt-space-sm font-body-md text-body-md font-medium text-on-surface-variant">
            Cargando contenido
          </p>
        </div>
      </main>
    )
  }

  if (!config) {
    return (
      <main className="min-h-screen bg-surface px-margin py-space-xl flex items-center justify-center">
        <section className="w-full max-w-xl rounded-2xl bg-surface-container-lowest p-space-xl text-center shadow-lg" role="alert">
          <img src="/novuspos-logo.png" alt="NovusPOS" className="mx-auto mb-space-lg h-10 w-auto" />
          <MS name="cloud_off" className="mb-space-sm text-4xl text-primary" />
          <h1 className="font-headline-sm text-headline-sm font-bold text-on-surface">No pudimos cargar el contenido</h1>
          <p className="mt-space-xs font-body-md text-body-md text-on-surface-variant">
            {landingConfigError ?? 'No hay contenido publicado disponible en este momento.'}
          </p>
          <button
            type="button"
            onClick={retryLandingConfig}
            className="mt-space-md rounded-lg bg-primary px-space-lg py-space-sm font-label-md text-label-md font-semibold text-on-primary hover:bg-primary/90"
          >
            Volver a intentar
          </button>
        </section>
      </main>
    )
  }

  const visible = config.sections.filter((section) => section.visible)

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
