import { useState } from 'react'
import { MS } from '@/shared/ui/MS'

interface Props {
  activationKey?: string | null
}

export function ProvisionalActivationKey({ activationKey }: Props) {
  const [copyError, setCopyError] = useState('')
  const [copied, setCopied] = useState(false)

  const copyKey = async () => {
    if (!activationKey) return
    try {
      await navigator.clipboard.writeText(activationKey)
      setCopied(true)
      setCopyError('')
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
      setCopyError('No se pudo copiar. Selecciona la KEY y cópiala manualmente.')
    }
  }

  return (
    <section className="w-full rounded-xl border border-amber-200 bg-amber-50/90 p-4 text-left dark:border-amber-800/60 dark:bg-amber-950/30">
      <div className="flex items-start gap-2.5">
        <MS name="key" className="mt-0.5 shrink-0 text-[19px] text-amber-600 dark:text-amber-400" />
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-bold text-amber-950 dark:text-amber-100">
            {activationKey ? 'KEY provisional para NovusPOS' : 'Activación provisional'}
          </h4>
          <p className="mt-1 text-xs leading-relaxed text-amber-900 dark:text-amber-100">
            {activationKey
              ? 'Puedes usar NovusPOS de escritorio mientras el administrador revisa el comprobante.'
              : 'Al enviar el comprobante recibirás una KEY provisional para usar NovusPOS de escritorio mientras se revisa el pago.'}{' '}
            Si el pago es rechazado, la KEY se desactivará y el sistema quedará bloqueado hasta que registres otro pago válido.
          </p>
          {activationKey && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <code className="rounded-lg border border-amber-300 bg-white px-3 py-2 font-mono text-sm font-bold tracking-wide text-amber-950 dark:border-amber-700 dark:bg-black/20 dark:text-amber-50">
                {activationKey}
              </code>
              <button
                type="button"
                onClick={() => void copyKey()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-950 transition hover:bg-amber-100 dark:border-amber-700 dark:text-amber-100 dark:hover:bg-amber-900/40"
              >
                <MS name={copied ? 'check' : 'content_copy'} className="text-[16px]" />
                {copied ? 'Copiada' : 'Copiar KEY'}
              </button>
            </div>
          )}
          {copyError && (
            <p className="mt-2 text-xs font-medium text-rose-700 dark:text-rose-300" role="alert">
              {copyError}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
