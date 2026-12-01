import { toDateInputValue } from './formatters'
import type { PaymentDraft, PaymentPartDraft } from '../types'

function createEmptyPart(): PaymentPartDraft {
  return {
    reference: '',
    paidAt: toDateInputValue(),
    bankCode: '',
    bankName: '',
    amountBs: '',
  }
}

/**
 * Guarda el avance del pago en el navegador. Si el usuario cierra el modal y
 * vuelve, encuentra lo que ya escribió. No guarda datos bancarios sensibles.
 */
export function createEmptyDraft(): PaymentDraft {
  return {
    method: null,
    reference: '',
    paidAt: toDateInputValue(),
    bank: '',
    parts: [createEmptyPart()],
    updatedAt: new Date().toISOString(),
  }
}

export function loadDraft(subscriptionId: string): PaymentDraft {
  try {
    const raw = window.localStorage.getItem(storageKey(subscriptionId))
    if (!raw) return createEmptyDraft()
    const parsed = JSON.parse(raw) as Partial<PaymentDraft>
    const parts = Array.isArray(parsed.parts)
      ? parsed.parts
          .filter((part): part is PaymentPartDraft => Boolean(part) && typeof part === 'object')
          .map((part) => ({
            reference: typeof part.reference === 'string' ? part.reference : '',
            paidAt: typeof part.paidAt === 'string' ? part.paidAt : toDateInputValue(),
            bankCode: typeof part.bankCode === 'string' ? part.bankCode : '',
            bankName: typeof part.bankName === 'string' ? part.bankName : '',
            amountBs: typeof part.amountBs === 'string' ? part.amountBs : '',
            proofName: typeof part.proofName === 'string' ? part.proofName : undefined,
            proofDataUrl: typeof part.proofDataUrl === 'string' ? part.proofDataUrl : undefined,
          }))
      : [{
          ...createEmptyPart(),
          reference: typeof parsed.reference === 'string' ? parsed.reference : '',
          paidAt: typeof parsed.paidAt === 'string' ? parsed.paidAt : toDateInputValue(),
          bankName: typeof parsed.bank === 'string' ? parsed.bank : '',
          proofName: typeof parsed.proofName === 'string' ? parsed.proofName : undefined,
          proofDataUrl: typeof parsed.proofDataUrl === 'string' ? parsed.proofDataUrl : undefined,
        }]
    const firstPart = parts[0] ?? createEmptyPart()
    return {
      method: typeof parsed.method === 'string' && parsed.method.trim() ? parsed.method : null,
      reference: firstPart.reference,
      paidAt: firstPart.paidAt,
      bank: firstPart.bankCode ? `${firstPart.bankCode} - ${firstPart.bankName}` : firstPart.bankName,
      proofName: firstPart.proofName,
      proofDataUrl: firstPart.proofDataUrl,
      parts: parts.length > 0 ? parts : [createEmptyPart()],
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    }
  } catch {
    return createEmptyDraft()
  }
}

export function saveDraft(subscriptionId: string, draft: PaymentDraft): void {
  try {
    window.localStorage.setItem(
      storageKey(subscriptionId),
      JSON.stringify({
        ...draft,
        proofName: undefined,
        proofDataUrl: undefined,
        updatedAt: new Date().toISOString(),
      }),
    )
  } catch {
    // Si el navegador bloquea el almacenamiento, el pago sigue funcionando.
  }
}

export function clearDraft(subscriptionId: string): void {
  try {
    window.localStorage.removeItem(storageKey(subscriptionId))
  } catch {
    // Nada que limpiar.
  }
}

function storageKey(subscriptionId: string): string {
  return `novuspos:payment-draft:${subscriptionId}`
}
