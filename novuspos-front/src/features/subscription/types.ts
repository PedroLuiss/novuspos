/** Tipos públicos del módulo de suscripción. */
import type { PaymentMethodOption } from '@/shared/services/payment-methods/types'
import type { PlanOption } from '@/shared/services/plans/types'

export type PlanId = string

/** Los planes los configura el dueño; aquí solo se reexportan para el módulo. */
export type Plan = PlanOption

export type SubscriptionStatus = 'active' | 'pending_review' | 'inactive' | 'expired' | 'cancelled'

export interface Subscription {
  id: string
  planId: PlanId
  status: SubscriptionStatus
  startedAt: string
  renewsAt: string
  amount: number
  currency: string
  /** KEY provisional mientras el comprobante está pendiente de revisión. */
  activationKey?: string | null
  /** No hay pagos aprobados y la fecha de prueba aún no venció. */
  isTrial?: boolean
}

/** Clave del catálogo que configura el dueño; los iniciales son `mobile` y `transfer`. */
export type PaymentMethod = string
export type PaymentStatus = 'pending_review' | 'approved' | 'rejected'

export interface PaymentPartDraft {
  reference: string
  paidAt: string
  bankCode: string
  bankName: string
  amountBs: string
  proofName?: string
  proofDataUrl?: string
}

export interface PaymentPartRecord {
  id: string
  reference: string
  bankCode: string
  bankName: string
  bank: string
  paidAt: string
  amountBs: number
  proofName?: string
  proofDataUrl?: string
}

export interface PaymentRecord {
  id: string
  subscriptionId: string
  /** Plan al que aplica el pago; la API puede omitirlo para pagos antiguos. */
  planId?: PlanId
  reference: string
  method: PaymentMethod
  bank: string
  paidAt: string
  amount: number
  currency: string
  status: PaymentStatus
  /** Solo se devuelve al registrar un pago pendiente de revisión. */
  activationKey?: string | null
  proofName?: string
  proofDataUrl?: string
  exchangeRate?: number | null
  amountBsTotal?: number | null
  parts?: PaymentPartRecord[]
  reviewNote?: string
  createdAt: string
}

/** Borrador cacheado mientras se completa el pago. */
export interface PaymentDraft {
  method: PaymentMethod | null
  /** Mantiene compatibilidad con los borradores y adaptadores antiguos. */
  reference: string
  paidAt: string
  bank: string
  proofName?: string
  proofDataUrl?: string
  parts: PaymentPartDraft[]
  updatedAt: string
}

export interface SubmitPaymentRequest {
  subscriptionId: string
  /** Plan que se quiere activar con este pago. */
  planId: string
  method: PaymentMethod
  reference: string
  paidAt: string
  bank: string
  proofName?: string
  proofDataUrl?: string
  exchangeRate: number
  amountBsTotal: number
  parts: Array<{
    reference: string
    paidAt: string
    bankCode: string
    bankName: string
    amountBs: number
    proofName: string
    proofDataUrl: string
  }>
}

/** Los datos de cobro viven en el catálogo compartido; aquí solo se reexportan. */
export type PaymentAccount = PaymentMethodOption

export interface PaymentFieldErrors {
  method?: string
  amountBsTotal?: string
  proofGroup?: string
  parts?: Record<number, PaymentPartFieldErrors>
}

export interface PaymentPartFieldErrors {
  reference?: string
  paidAt?: string
  bankCode?: string
  amountBs?: string
  proof?: string
}
