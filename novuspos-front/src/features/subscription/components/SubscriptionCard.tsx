import { statusLabels } from '../data/subscription-data'
import { formatDate, formatMoney } from '../lib/formatters'
import type { Plan, Subscription } from '../types'
import { MS } from '@/shared/ui/MS'

interface Props {
  subscription: Subscription
  plan: Plan
  isTrial?: boolean
  /** Solo durante la prueba o con la suscripción vencida se puede reportar un pago. */
  canPay: boolean
  onPay: () => void
}

const STATUS_STYLE: Record<Subscription['status'], string> = {
  active: 'bg-white text-emerald-700 border border-emerald-300',
  pending_review: 'bg-white text-amber-700 border border-amber-300',
  inactive: 'bg-white text-slate-600 border border-slate-300',
  expired: 'bg-white text-rose-700 border border-rose-300',
  cancelled: 'bg-white text-slate-600 border border-slate-300',
}

/** Tarjeta principal: a qué plan está suscrito y en qué estado está el pago. */
export function SubscriptionCard({ subscription, plan, isTrial = false, canPay, onPay }: Props) {
  const pending = subscription.status === 'pending_review'
  const inactive = subscription.status === 'inactive'

  return (
    <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-6 sm:p-7 shadow-sm flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <MS name="workspace_premium" className="text-[24px]" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-on-surface">Estado de tu Suscripción</h2>
            <span className="text-xs text-on-surface-variant">Detalle del plan activo, ciclo de facturación y vigencia del servicio.</span>
          </div>
        </div>
        <span className={`self-start px-3 py-1 rounded-full text-xs font-semibold ${STATUS_STYLE[subscription.status]}`}>
          {isTrial ? 'Periodo de Prueba Gratuita' : statusLabels[subscription.status]}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="flex flex-col p-4 rounded-xl bg-surface-container-low border border-outline-variant/40">
          <span className="text-[11px] text-on-surface-variant uppercase tracking-wider font-bold">Plan Actual</span>
          <span className="text-base font-bold text-on-surface mt-1">{isTrial ? 'Plan de prueba' : plan.name}</span>
          <span className="text-xs text-on-surface-variant mt-0.5">
            {isTrial ? 'Acceso temporal gratuito para conocer NovusPOS.' : plan.description}
          </span>
        </div>
        <div className="flex flex-col p-4 rounded-xl bg-surface-container-low border border-outline-variant/40">
          <span className="text-[11px] text-on-surface-variant uppercase tracking-wider font-bold">
            {isTrial ? 'Costo durante la prueba' : plan.interval === 'year' ? 'Tarifa Anual' : 'Tarifa Mensual'}
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold text-on-surface font-mono">
              {isTrial
                ? 'Gratis'
                : formatMoney(
                    subscription.status === 'active' && subscription.amount ? subscription.amount : plan.price,
                    subscription.status === 'active' && subscription.currency ? subscription.currency : plan.currency,
                  )}
            </span>
            <span className="text-xs text-on-surface-variant">
              {isTrial ? 'por tiempo limitado' : `/ ${plan.interval === 'year' ? 'año' : 'mes'}`}
            </span>
          </div>
          <span className="text-xs text-on-surface-variant mt-0.5">
            {isTrial ? 'Elige una suscripción antes de que finalice.' : 'Acceso completo para tu comercio'}
          </span>
        </div>
        <div className="flex flex-col p-4 rounded-xl bg-surface-container-low border border-outline-variant/40">
          <span className="text-[11px] text-on-surface-variant uppercase tracking-wider font-bold">
            {pending ? 'Fecha de Pago Reportado' : isTrial ? 'Fin de la prueba' : 'Próxima Renovación'}
          </span>
          <span className="text-base font-bold text-on-surface font-mono mt-1">
            {formatDate(pending ? subscription.startedAt : subscription.renewsAt)}
          </span>
          <span className="text-xs text-on-surface-variant mt-0.5">
            {pending
              ? 'Comprobante en proceso de validación.'
              : isTrial
                ? 'Finaliza tu prueba gratuita.'
                : 'Fecha límite de pago sin interrupción.'}
          </span>
        </div>
      </div>

      {pending && (
        <div className="flex items-start gap-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/90 dark:border-amber-800/60 p-4 text-xs font-medium text-amber-900 dark:text-amber-100 shadow-xs">
          <MS name="pending_actions" className="text-amber-600 dark:text-amber-400 text-[20px] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Hemos recibido el comprobante de tu pago. Tan pronto como nuestro equipo valide la transacción con la entidad bancaria, tu membresía se actualizará a estado Activo.
          </p>
        </div>
      )}

      {inactive && (
        <div className="flex items-start gap-3 rounded-xl bg-rose-50/90 dark:bg-rose-950/30 border border-rose-200/90 dark:border-rose-800/60 p-4 text-xs font-medium text-rose-900 dark:text-rose-100 shadow-xs">
          <MS name="block" className="text-rose-600 dark:text-rose-400 text-[20px] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Tu suscripción se encuentra pausada. Tus datos de inventario y configuración se conservan intactos. Realiza tu pago o contacta a soporte para reactivar tus terminales de venta.
          </p>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-outline-variant/40">
        <p className="text-xs text-on-surface-variant max-w-xl leading-relaxed">
          {inactive
            ? 'Mientras esté pausada no se registrarán transacciones en tu clave. Al reportar tu pago tu servicio continuará de inmediato.'
            : isTrial
              ? 'Puedes contratar el plan que mejor se adapte a tu comercio antes de que culmine tu periodo de prueba.'
              : canPay
                ? 'Reporta tu transferencia o pago móvil en pocos segundos desde este portal para renovar tu clave.'
                : pending
                  ? 'Tu comprobante está en revisión. No necesitas registrar otro pago en este momento.'
                  : `Tu plan se encuentra al día y en funcionamiento. Podrás reportar tu siguiente ciclo a partir del ${formatDate(subscription.renewsAt)}.`}
        </p>
        <button
          type="button"
          onClick={onPay}
          disabled={!canPay}
          title={canPay ? undefined : 'Disponible al finalizar el ciclo actual'}
          className={`px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all shrink-0 cursor-pointer ${
            canPay
              ? 'bg-primary hover:bg-primary/90 text-white shadow-xs'
              : 'bg-surface-container text-outline cursor-not-allowed border border-outline-variant/40'
          }`}
        >
        <MS name={canPay ? (isTrial ? 'arrow_downward' : 'payments') : 'lock'} className="text-[18px]" />
          <span>
            {canPay
              ? isTrial
              ? 'Ver planes disponibles'
                : 'Reportar pago'
              : pending
                ? 'Pago en revisión'
                : inactive
                  ? 'Pagar para reactivar'
                  : 'Suscripción al día'}
          </span>
        </button>
      </div>
    </div>
  )
}
