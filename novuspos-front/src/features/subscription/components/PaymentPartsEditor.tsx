import { FieldShell, TextField } from '@/shared/ui/FormFields'
import { MS } from '@/shared/ui/MS'
import { banks } from '../data/subscription-data'
import { formatBolivares, toDateInputValue } from '../lib/formatters'
import { MAX_PROOF_GROUP_CHARS } from '../lib/paymentValidation'
import type { PaymentPartDraft, PaymentPartFieldErrors } from '../types'
import { ProofUpload } from './ProofUpload'

interface Props {
  parts: PaymentPartDraft[]
  errors: Record<number, PaymentPartFieldErrors> | undefined
  totalError?: string
  expectedTotal: number | null
  onChange: (parts: PaymentPartDraft[]) => void
}

export function PaymentPartsEditor({ parts, errors, totalError, expectedTotal, onChange }: Props) {
  const uploadedChars = parts.reduce((total, part) => total + (part.proofDataUrl?.length ?? 0), 0)
  const hasOversizedGroup = uploadedChars > MAX_PROOF_GROUP_CHARS

  const updatePart = (index: number, patch: Partial<PaymentPartDraft>) => {
    onChange(parts.map((part, partIndex) => partIndex === index ? { ...part, ...patch } : part))
  }

  const addPart = () => {
    onChange([
      ...parts,
      { reference: '', paidAt: toDateInputValue(), bankCode: '', bankName: '', amountBs: '' },
    ])
  }

  const removePart = (index: number) => {
    onChange(parts.filter((_, partIndex) => partIndex !== index))
  }

  const currentTotal = parts.reduce((total, part) => {
    const amount = Number(part.amountBs)
    return total + (Number.isFinite(amount) && amount > 0 ? amount : 0)
  }, 0)

  return (
    <div className="flex flex-col gap-space-md">
      <div className="rounded-lg bg-primary-fixed/40 p-space-sm">
        <div className="flex items-center justify-between gap-space-sm">
          <div>
            <p className="font-label-sm text-label-sm text-on-surface-variant">Monto objetivo en bolívares</p>
            <p className="font-headline-sm text-headline-sm font-bold text-primary font-mono">
              {expectedTotal === null ? 'Tasa no disponible' : formatBolivares(expectedTotal)}
            </p>
          </div>
          <div className="text-right">
            <p className="font-label-sm text-label-sm text-on-surface-variant">Suma de tus pagos</p>
            <p className="font-label-md text-label-md font-bold text-on-surface font-mono">{formatBolivares(currentTotal)}</p>
          </div>
        </div>
        {totalError && (
          <p className="mt-1 font-body-sm text-body-sm text-error" role="alert">{totalError}</p>
        )}
      </div>

      {parts.map((part, index) => {
        const partErrors = errors?.[index]
        return (
          <section key={index} className="rounded-xl border border-outline-variant/60 p-space-md flex flex-col gap-space-sm">
            <div className="flex items-center justify-between gap-space-sm">
              <h3 className="font-label-md text-label-md font-bold text-on-surface">Pago parcial {index + 1}</h3>
              {parts.length > 1 && (
                <button
                  type="button"
                  onClick={() => removePart(index)}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-label-sm text-error hover:bg-error-container"
                >
                  <MS name="delete" className="text-[16px]" /> Quitar
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-sm">
              <TextField
                id={`pay-reference-${index}`}
                label="Dígitos de referencia"
                icon="receipt_long"
                inputMode="numeric"
                mono
                tall
                value={part.reference}
                onChange={(reference) => updatePart(index, { reference: reference.replace(/[^\d]/g, '').slice(0, 20) })}
                placeholder="Ej. 48291573"
                hint="Solo números"
                error={partErrors?.reference}
              />
              <TextField
                id={`pay-date-${index}`}
                label="Fecha del pago"
                icon="calendar_today"
                type="date"
                tall
                max={toDateInputValue()}
                value={part.paidAt}
                onChange={(paidAt) => updatePart(index, { paidAt })}
                error={partErrors?.paidAt}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-sm">
              <FieldShell id={`pay-bank-${index}`} label="Banco emisor" error={partErrors?.bankCode}>
                <select
                  id={`pay-bank-${index}`}
                  value={part.bankCode}
                  onChange={(event) => {
                    const selected = banks.find((bank) => bank.code === event.target.value)
                    updatePart(index, {
                      bankCode: selected?.code ?? '',
                      bankName: selected?.name ?? '',
                    })
                  }}
                  aria-invalid={Boolean(partErrors?.bankCode)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-3 font-body-md text-body-md text-on-surface focus:border-primary focus:outline-none"
                >
                  <option value="">Selecciona un banco</option>
                  {banks.map((bank) => (
                    <option key={bank.code} value={bank.code}>{bank.code} - {bank.name}</option>
                  ))}
                </select>
              </FieldShell>
              <TextField
                id={`pay-amount-${index}`}
                label="Monto de este pago (Bs.)"
                icon="payments"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                tall
                mono
                value={part.amountBs}
                onChange={(amountBs) => updatePart(index, { amountBs })}
                placeholder="0,00"
                error={partErrors?.amountBs}
              />
            </div>

            <ProofUpload
              id={`payment-proof-${index}`}
              proofName={part.proofName}
              proofDataUrl={part.proofDataUrl}
              error={partErrors?.proof}
              onSelect={({ dataUrl, name }) => updatePart(index, { proofDataUrl: dataUrl, proofName: name })}
              onClear={() => updatePart(index, { proofDataUrl: undefined, proofName: undefined })}
            />
          </section>
        )
      })}

      <button
        type="button"
        onClick={addPart}
        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-primary/50 px-space-md py-2.5 font-label-md text-label-md font-semibold text-primary hover:bg-primary-fixed/30"
      >
        <MS name="add" className="text-[18px]" /> Agregar otro pago parcial
      </button>
      {hasOversizedGroup && (
        <p className="rounded-lg bg-error-container px-space-sm py-space-xs font-body-sm text-body-sm text-on-error-container" role="alert">
          El conjunto de comprobantes es demasiado grande. Reduce el tamaño o cantidad de imágenes antes de continuar.
        </p>
      )}
    </div>
  )
}
