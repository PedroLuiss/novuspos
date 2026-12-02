import type { PlanOption } from './types'

export function formatPlanPrice(plan: Pick<PlanOption, 'price' | 'currency'>): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: plan.currency || 'USD',
    minimumFractionDigits: 2,
  }).format(plan.price)
}
