import { resolvePlansGateway } from './plansGatewayFactory'
import { normalizePlans } from './plansStore'
import type { PlanOption } from './types'

const gateway = resolvePlansGateway()

/** Fachada de solo lectura para el portal y la landing. */
export const plansService = {
  list(): Promise<PlanOption[]> {
    return gateway.list().then((plans) => (normalizePlans(plans) ?? []).filter((plan) => plan.active))
  },
}
