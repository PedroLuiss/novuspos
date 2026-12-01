import { ApiError, ValidationError } from '@/shared/services/apiClient'
import type { PaymentFieldErrors } from '../types'

export interface PaymentFormErrorState {
  fieldErrors: PaymentFieldErrors
  formError: string | null
}

export const emptyPaymentErrors: PaymentFormErrorState = { fieldErrors: {}, formError: null }

/** Traduce los errores de la API a mensajes que el modal puede mostrar. */
export function toPaymentFormError(error: unknown, fallback: string): PaymentFormErrorState {
  if (error instanceof ValidationError) {
    const fieldErrors: PaymentFieldErrors = {}
    let formError: string | null = null

    for (const [field, messages] of Object.entries(error.issues ?? {})) {
      const message = messages[0]
      if (!message) continue
      if (field === 'method') {
        fieldErrors.method = message
      } else if (field === 'amountBsTotal') {
        fieldErrors.amountBsTotal = message
      } else {
        const partMatch = /^parts\.(\d+)\.(reference|paidAt|bankCode|amountBs|proofDataUrl)$/.exec(field)
        if (partMatch) {
          const index = Number(partMatch[1])
          const fieldName = partMatch[2] === 'proofDataUrl' ? 'proof' : partMatch[2]
          fieldErrors.parts ??= {}
          fieldErrors.parts[index] ??= {}
          fieldErrors.parts[index][fieldName as 'reference' | 'paidAt' | 'bankCode' | 'amountBs' | 'proof'] = message
        } else {
          formError = message
        }
      }
    }

    return { fieldErrors, formError: formError ?? (Object.keys(fieldErrors).length ? 'Revisa los campos marcados.' : fallback) }
  }

  if (error instanceof ApiError) {
    return { fieldErrors: {}, formError: error.message }
  }

  return { fieldErrors: {}, formError: fallback }
}
