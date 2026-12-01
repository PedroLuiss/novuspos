import { MS } from '@/shared/ui/MS'
import { Skeleton, SkeletonLines } from '@/shared/ui/Skeleton'
import { formatDate, formatMoney } from '../lib/formatters'
import type { Plan } from '../types'

interface Props {
  plans: Plan[]
  currentPlanId: string
  canSwitch: boolean
  isTrial: boolean
  isExpired: boolean
  isPendingReview: boolean
  needsSubscription: boolean
  renewsAt: string
  isLoading?: boolean
  onSelect: (plan: Plan) => void
}

/** Suscripciones disponibles; la lista la envía la API de Laravel de forma dinámica. */
export function PlanCatalog({
  plans,
  currentPlanId,
  canSwitch,
  isTrial,
  isExpired,
  isPendingReview,
  needsSubscription,
  renewsAt,
  isLoading = false,
  onSelect,
}: Props) {
  const notice = isPendingReview
    ? 'Tu pago está en revisión por el equipo administrativo. En cuanto se confirme la transferencia, tu plan quedará totalmente activado.'
    : needsSubscription
      ? 'Elige un plan para habilitar tu licencia. Podrás completar el pago de forma segura desde este portal.'
    : isTrial
      ? `Tu periodo de prueba está activo hasta el ${formatDate(renewsAt)}. Puedes contratar tu plan preferido antes de esa fecha.`
      : canSwitch
        ? 'Tu suscripción se encuentra vencida. Selecciona un plan para reportar tu pago y reactivar de inmediato la licencia de tus terminales.'
        : `Tu suscripción actual se encuentra al día. Podrás cambiar de plan o renovar a partir de su vencimiento el ${formatDate(renewsAt)}.`

  const noticeTone = isPendingReview
    ? 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-200/90 dark:border-amber-800/60 text-amber-900 dark:text-amber-100'
    : needsSubscription
      ? 'bg-sky-50/90 dark:bg-sky-950/30 border-sky-200/90 dark:border-sky-800/60 text-sky-900 dark:text-sky-100'
    : isExpired
      ? 'bg-rose-50/90 dark:bg-rose-950/30 border-rose-200/90 dark:border-rose-800/60 text-rose-900 dark:text-rose-100'
      : isTrial
        ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200/90 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-100'
        : 'bg-sky-50/90 dark:bg-sky-950/30 border-sky-200/90 dark:border-sky-800/60 text-sky-900 dark:text-sky-100'

  const noticeIcon = isPendingReview
    ? 'pending_actions'
    : needsSubscription
      ? 'payments'
    : isExpired
      ? 'warning'
      : isTrial
        ? 'auto_awesome'
        : 'info'

  const noticeIconColor = isPendingReview
    ? 'text-amber-600 dark:text-amber-400'
    : needsSubscription
      ? 'text-sky-600 dark:text-sky-400'
    : isExpired
      ? 'text-rose-600 dark:text-rose-400'
      : isTrial
        ? 'text-emerald-600 dark:text-emerald-400'
        : 'text-sky-600 dark:text-sky-400'

  return (
    <div id="subscription-plan-catalog" className="scroll-mt-24 rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-6 sm:p-7 shadow-sm flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <MS name="tune" className="text-[22px]" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-on-surface">Planes y Modalidades de Licenciamiento</h2>
          <span className="text-xs text-on-surface-variant">
            Elige la suscripción que mejor se ajuste a la escala operativa de tu establecimiento.
          </span>
        </div>
      </div>

      <div className={`flex items-start gap-3 rounded-xl border p-3.5 sm:p-4 text-xs font-medium leading-relaxed shadow-xs ${noticeTone}`}>
        <MS name={noticeIcon} className={`text-[20px] shrink-0 mt-0.5 ${noticeIconColor}`} />
        <p className="flex-1">{notice}</p>
      </div>

      {isLoading ? (
        <div
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
          role="status"
          aria-label="Cargando los planes…"
        >
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="flex flex-col gap-3 rounded-2xl border border-outline-variant/40 bg-surface-container-low p-5"
            >
              <Skeleton className="h-5 w-32" />
              <SkeletonLines widths={['90%', '70%']} />
              <Skeleton className="h-7 w-24" />
              <Skeleton className="h-9 w-full rounded-xl" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {plans.map((plan) => {
            const current = plan.id === currentPlanId
            const locked = !canSwitch && !current
            const badge = isTrial ? 'En prueba' : isPendingReview ? 'En revisión' : isExpired ? 'Último contratado' : 'Plan Activo'

            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between gap-4 p-5 sm:p-6 rounded-2xl border transition-all duration-200 ${
                  current
                    ? 'border-primary bg-primary/[0.03] shadow-md ring-1 ring-primary/20'
                    : 'border-outline-variant/50 bg-surface-container-low/50 hover:border-outline-variant hover:shadow-xs'
                } ${locked ? 'opacity-70' : ''}`}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-base font-bold text-on-surface">{plan.name}</span>
                    <div className="flex items-center gap-1.5">
                      {plan.highlighted && (
                        <span className="px-2.5 py-0.5 rounded-full bg-white text-emerald-700 border border-emerald-300 text-[10px] font-bold">
                          Más popular
                        </span>
                      )}
                      {current && (
                        <span className="px-2.5 py-0.5 rounded-full bg-primary text-white text-[10px] font-bold">
                          {badge}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-on-surface-variant leading-relaxed">{plan.description}</p>

                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-2xl font-bold font-mono text-on-surface">
                      {formatMoney(plan.price, plan.currency)}
                    </span>
                    <span className="text-xs text-on-surface-variant">
                      / {plan.interval === 'year' ? 'año' : 'mes'}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2 pt-3 border-t border-outline-variant/40">
                    {plan.features.map((feature) => (
                      <span
                        key={feature}
                        className="flex items-start gap-2 text-xs text-on-surface-variant leading-relaxed"
                      >
                        <MS name="check" className="text-emerald-600 text-[16px] shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-outline-variant/30 mt-auto">
                  {current && !canSwitch ? (
                    <div className="w-full py-2.5 rounded-xl bg-surface-container text-xs font-semibold text-secondary flex items-center justify-center gap-1.5 border border-outline-variant/40">
                      <MS name="verified" className="text-[16px]" />
                      <span>{isPendingReview ? 'Pago en verificación' : 'Plan actualmente activo'}</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => onSelect(plan)}
                      title={locked ? 'Disponible cuando venza tu suscripción actual' : undefined}
                      className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold text-xs flex items-center justify-center gap-1.5 disabled:bg-surface-container disabled:text-outline disabled:cursor-not-allowed transition shadow-xs cursor-pointer"
                    >
                      <MS name={locked ? 'lock' : 'payments'} className="text-[16px]" />
                      <span>{locked ? 'Disponible al vencer' : current ? 'Renovar este plan' : 'Contratar este plan'}</span>
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
