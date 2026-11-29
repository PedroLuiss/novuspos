import { MS } from '@/shared/ui/MS'
import { supportTips } from '../data/support-data'

/** Guía rápida y mejores prácticas para resolver incidencias con soporte. */
export function SupportTips() {
  return (
    <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-6 shadow-sm flex flex-col gap-4 h-full">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 flex items-center justify-center shrink-0">
          <MS name="tips_and_updates" className="text-[20px]" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-on-surface">Consejos para una Atención Rápida</h2>
          <span className="text-[11px] text-on-surface-variant">Recomendaciones del equipo técnico</span>
        </div>
      </div>

      <p className="text-xs text-on-surface-variant leading-relaxed">
        Para solucionar tu reporte en el menor tiempo posible, te sugerimos incluir la siguiente información:
      </p>

      <ul className="flex flex-col gap-3">
        {supportTips.map((tip) => (
          <li key={tip} className="flex items-start gap-2.5 text-xs text-on-surface-variant leading-relaxed">
            <span className="w-5 h-5 rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
              <MS name="check" className="text-[14px]" />
            </span>
            <span>{tip}</span>
          </li>
        ))}
      </ul>

      <div className="rounded-xl bg-surface-container/40 p-3.5 border border-outline-variant/30 flex items-start gap-2.5 text-xs text-on-surface-variant mt-auto">
        <MS name="schedule" className="text-primary text-[18px] shrink-0 mt-0.5" />
        <div className="flex flex-col gap-0.5">
          <span className="font-bold text-on-surface">Horario de Atención</span>
          <p>Lunes a Sábado de 8:00 AM a 7:00 PM (Hora local). Reportes fuera de horario son procesados a primera hora del siguiente día hábil.</p>
        </div>
      </div>
    </div>
  )
}
