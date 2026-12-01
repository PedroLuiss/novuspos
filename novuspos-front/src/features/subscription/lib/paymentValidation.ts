import { toDateInputValue } from './formatters'
import type { PaymentDraft, PaymentFieldErrors, PaymentPartDraft, PaymentPartFieldErrors } from '../types'

export const MAX_PROOF_GROUP_CHARS = 5_500_000

/** Reglas de captura inspiradas en el flujo de reporte de pago de Cashea. */
export function validatePaymentDraft(draft: PaymentDraft, expectedTotalBs?: number): PaymentFieldErrors {
  const errors: PaymentFieldErrors = {}

  if (!draft.method) {
    errors.method = 'Elige cómo realizaste el pago.'
  }

  const parts: Record<number, PaymentPartFieldErrors> = {}
  let total = 0
  const seenReferences = new Set<string>()
  draft.parts.forEach((part, index) => {
    const partErrors = validatePart(part)
    if (part.reference.trim() && part.bankCode) {
      const key = `${part.bankCode}|${part.reference.trim()}`
      if (seenReferences.has(key)) partErrors.reference = 'Usa una referencia distinta para cada pago de este banco.'
      seenReferences.add(key)
    }
    if (Object.keys(partErrors).length > 0) parts[index] = partErrors
    const amount = Number(part.amountBs)
    if (Number.isFinite(amount) && amount > 0) total += amount
  })

  if (draft.parts.length === 0) errors.amountBsTotal = 'Agrega al menos un comprobante.'
  const proofCharacters = draft.parts.reduce((sum, part) => sum + (part.proofDataUrl?.length ?? 0), 0)
  if (proofCharacters > MAX_PROOF_GROUP_CHARS) {
    errors.proofGroup = 'El conjunto de comprobantes es demasiado grande. Reduce el tamaño o cantidad de imágenes.'
  }
  if (expectedTotalBs !== undefined && Math.abs(total - expectedTotalBs) > 0.01) {
    errors.amountBsTotal = 'La suma de los pagos parciales debe coincidir con el total en bolívares.'
  }
  if (Object.keys(parts).length > 0) errors.parts = parts

  return errors
}

export function hasErrors(errors: PaymentFieldErrors): boolean {
  return Boolean(
    errors.method
    || errors.amountBsTotal
    || errors.proofGroup
    || (errors.parts && Object.keys(errors.parts).length > 0),
  )
}

function validatePart(part: PaymentPartDraft): PaymentPartFieldErrors {
  const errors: PaymentPartFieldErrors = {}
  const reference = part.reference.trim()
  if (!reference) {
    errors.reference = 'Escribe los dígitos que aparecen en este comprobante.'
  } else if (!/^\d{6,20}$/.test(reference)) {
    errors.reference = 'La referencia debe tener entre 6 y 20 dígitos.'
  }

  if (!part.paidAt) {
    errors.paidAt = 'Selecciona la fecha del pago.'
  } else if (part.paidAt > toDateInputValue()) {
    errors.paidAt = 'La fecha del pago no puede ser futura.'
  }
  if (!part.bankCode || !part.bankName) errors.bankCode = 'Selecciona el banco desde el que pagaste.'

  const amount = Number(part.amountBs)
  if (!part.amountBs || !Number.isFinite(amount) || amount <= 0) {
    errors.amountBs = 'Ingresa un monto parcial mayor a cero.'
  }
  if (!part.proofDataUrl) errors.proof = 'Adjunta el comprobante de este pago.'

  return errors
}
