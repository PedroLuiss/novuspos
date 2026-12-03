import { useState } from 'react'
import { MS } from '@/shared/ui/MS'
import { subscriptionStatusLabels } from '../data/dashboard-data'
import { formatPanelDate, isOverdue } from '../lib/dashboardFormatters'
import type { DashboardSubscriptionStatus, DashboardSummary } from '../types'

interface Props {
  summary: DashboardSummary
}

const STATUS_STYLE: Record<DashboardSubscriptionStatus, string> = {
  active: 'bg-white text-emerald-700 border border-emerald-300',
  pending_review: 'bg-white text-amber-700 border border-amber-300',
  inactive: 'bg-white text-rose-700 border border-rose-300',
  cancelled: 'bg-white text-slate-600 border border-slate-300',
}

/** Clave vigente para activar NovusPOS y estado de la suscripción. */
export function AccessCard({ summary }: Props) {
  const [copied, setCopied] = useState(false)
  const unpaid = summary.subscriptionStatus === 'inactive' && isOverdue(summary.dueAt)
  const needsSubscription = summary.planName === 'Sin plan' && summary.subscriptionStatus !== 'pending_review'

  const copyKey = async () => {
    if (!summary.activationKey) return
    try {
      await navigator.clipboard.writeText(summary.activationKey)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-6 shadow-sm flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <MS name="vpn_key" className="text-[22px]" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-on-surface">Clave de activación de NovusPOS</h2>
            <p className="text-xs text-on-surface-variant">
              Activa NovusPOS en Windows y habilita las funciones incluidas en tu suscripción.
            </p>
          </div>
        </div>
        <span
          className={`self-start px-3 py-1 rounded-full text-xs font-semibold ${STATUS_STYLE[summary.subscriptionStatus]}`}
        >
          {subscriptionStatusLabels[summary.subscriptionStatus]}
        </span>
      </div>

      {summary.activationKey ? (
        <>
          <div className="p-4 sm:p-5 rounded-xl bg-surface-container-low border border-outline-variant/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-col gap-1.5 min-w-0">
              <span className="text-[11px] text-on-surface-variant uppercase tracking-wider font-bold">
                Clave de licencia vigente
              </span>
              <div className="flex items-center gap-2">
                <span className="text-lg sm:text-xl font-mono text-primary font-bold tracking-[0.08em] select-all break-all bg-white dark:bg-black/20 px-3 py-1.5 rounded-lg border border-outline-variant/40">
                  {summary.activationKey}
                </span>
              </div>
              <span className="text-xs text-on-surface-variant mt-0.5">
                {summary.subscriptionStatus === 'pending_review'
                  ? 'KEY provisional activa hasta que el administrador decida sobre el comprobante.'
                  : (
                    <>
                      Cada renovación aprobada genera una clave nueva. Vigente hasta:{' '}
                      <strong className="font-semibold text-on-surface font-mono">
                        {formatPanelDate(summary.activationKeyRenewsAt)}
                      </strong>
                    </>
                  )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void copyKey()}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all shrink-0 cursor-pointer ${
                copied
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-primary text-white hover:bg-primary/90 shadow-xs'
              }`}
            >
              <MS name={copied ? 'done_all' : 'content_copy'} className="text-[18px]" />
              <span>{copied ? '¡Copiada con éxito!' : 'Copiar clave'}</span>
            </button>
          </div>
          <div className="rounded-xl bg-sky-50/80 dark:bg-sky-950/30 p-3.5 border border-sky-200/90 dark:border-sky-800/50 flex items-start gap-2.5 text-xs text-sky-900 dark:text-sky-200">
            <MS name="info" className="text-sky-600 dark:text-sky-400 text-[18px] shrink-0 mt-0.5" />
            <p>
              <strong className="font-semibold text-sky-950 dark:text-sky-100">¿Cómo activar el sistema?</strong> Abre NovusPOS, inicia sesión con la cuenta afiliada y pega esta clave durante la configuración inicial o en la pantalla de reactivación.
            </p>
          </div>
          {summary.subscriptionStatus === 'pending_review' && (
            <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/30 p-3.5 border border-amber-200/90 dark:border-amber-800/60 flex items-start gap-2.5 text-xs text-amber-950 dark:text-amber-100">
              <MS name="warning" className="text-amber-600 dark:text-amber-400 text-[18px] shrink-0 mt-0.5" />
              <p>
                Tu pago está en revisión. Puedes usar esta KEY provisional; si el pago es rechazado, la KEY se desactivará y NovusPOS de escritorio quedará bloqueado hasta que registres otro pago válido.
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/30 p-4 border border-amber-200/90 dark:border-amber-800/50 text-sm text-amber-950 dark:text-amber-100">
          {summary.subscriptionStatus === 'pending_review'
            ? 'El pago está en revisión, pero la API no devolvió la KEY provisional. Actualiza el panel o contacta a soporte antes de usar NovusPOS de escritorio.'
            : 'La clave se habilita con una suscripción activa. Al vencer o no tener un plan vigente, renueva tu suscripción para obtener una nueva clave.'}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-outline-variant/40">
        <p className="text-xs text-on-surface-variant">
          {needsSubscription
            ? 'Aún no tienes un plan activo. Elige una suscripción para habilitar la licencia de tu comercio.'
            : unpaid
            ? 'Tu suscripción se encuentra pausada por falta de pago. Registra tu pago para reactivar de inmediato tu clave.'
            : summary.subscriptionStatus === 'pending_review'
              ? 'Estamos revisando el comprobante. Tu KEY provisional está disponible mientras se toma una decisión.'
              : `Plan ${summary.planName} al día. Próxima fecha límite de pago: ${formatPanelDate(summary.dueAt)}.`}
        </p>
        {summary.subscriptionStatus !== 'active' && (
          <a
            href="/panel/suscripcion"
            className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shrink-0 shadow-xs"
          >
            <MS name="payments" className="text-[18px]" />
            <span>
              {summary.subscriptionStatus === 'pending_review'
                ? 'Ver estado del pago'
                : needsSubscription
                  ? 'Elegir un plan'
                  : 'Renovar suscripción'}
            </span>
          </a>
        )}
      </div>
    </div>
  )
}
