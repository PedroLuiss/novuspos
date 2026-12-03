import { createDemoSummary, demoActivationKey, readDemoBackupDate } from '../data/dashboard-data'
import { isOverdue } from '../lib/dashboardFormatters'
import { createDemoDesktopDevice } from '@/shared/lib/desktop-presence'
import type { DashboardSummary, DashboardSubscriptionStatus } from '../types'
import type { DashboardGateway } from './dashboardGateway'

const BILLING_KEY = 'novuspos:demo-billing'
const DEMO_DELAY_MS = 220

interface DemoBillingLite {
  subscription?: {
    id?: string
    status?: string
    planId?: string
    startedAt?: string
    renewsAt?: string
    activationKey?: string | null
  }
}

function readBilling(): DemoBillingLite {
  try {
    const raw = window.localStorage.getItem(BILLING_KEY)
    if (raw) return JSON.parse(raw) as DemoBillingLite
  } catch {
    // Se usa el resumen de ejemplo.
  }
  return {}
}

function planNameFor(planId: string | undefined, fallback: string): string {
  if (planId === 'novus-anual') return 'NovusPOS Anual'
  if (planId === 'novus-mensual') return 'NovusPOS Mensual'
  return fallback
}

function statusOf(status: string | undefined, renewsAt: string | null | undefined): DashboardSubscriptionStatus {
  if (status === 'pending_review') return 'pending_review'
  if (status === 'cancelled') return 'cancelled'
  if (status === 'expired' || status === 'inactive' || status === 'unpaid') return 'inactive'
  if (status === 'active' && renewsAt && isOverdue(renewsAt)) return 'inactive'
  return 'active'
}

function wait(): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, DEMO_DELAY_MS))
}

/** Adaptador demo: mismo contrato que la API, sin red. */
export const demoDashboardGateway: DashboardGateway = {
  async getOverview(): Promise<DashboardSummary> {
    await wait()
    const fallback = createDemoSummary()
    const { subscription } = readBilling()
    if (!subscription) return fallback

    const dueAt = subscription.renewsAt ?? fallback.dueAt
    const seed = `${subscription.id ?? 'demo'}-${subscription.startedAt ?? 'inicial'}`
    return {
      organizationName: fallback.organizationName,
      planName: planNameFor(subscription.planId, fallback.planName),
      subscriptionStatus: statusOf(subscription.status, dueAt),
      dueAt: subscription.status === 'pending_review' ? null : dueAt,
      activationKey: subscription.activationKey ?? demoActivationKey(seed),
      activationKeyRenewsAt: subscription.status === 'pending_review' ? null : dueAt,
      lastBackupAt: readDemoBackupDate(),
      desktop: createDemoDesktopDevice(),
    }
  },
}
