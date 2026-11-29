import { MS } from '@/shared/ui/MS'
import { useDashboard } from '../hooks/useDashboard'
import { AccessCard } from './AccessCard'
import { DashboardBanner } from './DashboardBanner'
import { DashboardSkeleton } from './DashboardSkeleton'
import { LastBackupCard } from './LastBackupCard'
import { formatPanelDate } from '../lib/dashboardFormatters'

/** Compone el panel general a partir de una sola carga de datos. */
export function DashboardSection() {
  const { summary, isLoading, error, refresh } = useDashboard()

  if (isLoading && !summary) {
    return <DashboardSkeleton />
  }

  if (!summary) {
    return (
      <div className="rounded-2xl bg-surface-container-lowest border border-error/20 p-8 shadow-sm flex flex-col gap-4 max-w-lg mx-auto text-center items-center">
        <div className="w-12 h-12 rounded-full bg-error/10 text-error flex items-center justify-center">
          <MS name="error_outline" className="text-[26px]" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-on-surface">No pudimos cargar tu panel</h2>
          <p className="text-xs text-on-surface-variant mt-1">{error ?? 'Ocurrió un error al obtener la información de tu comercio.'}</p>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition shadow-xs cursor-pointer"
        >
          Reintentar conexión
        </button>
      </div>
    )
  }

  const isHealthy = summary.subscriptionStatus === 'active'

  return (
    <div className="flex flex-col gap-6">
      <DashboardBanner summary={summary} />

      {/* KPI Highlights Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/50 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <MS name="storefront" className="text-[20px]" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider truncate">
              Plan Contratado
            </span>
            <span className="text-sm font-bold text-on-surface truncate">{summary.planName}</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/50 shadow-xs flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isHealthy ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30' : 'bg-amber-50 text-amber-600 dark:bg-amber-950/30'
            }`}
          >
            <MS name={isHealthy ? 'verified' : 'pending'} className="text-[20px]" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider truncate">
              Estado Licencia
            </span>
            <span className="text-sm font-bold text-on-surface capitalize truncate">
              {isHealthy ? 'Activa y al día' : 'Revisión requerida'}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/50 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
            <MS name="calendar_today" className="text-[20px]" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider truncate">
              Próximo Pago
            </span>
            <span className="text-sm font-bold font-mono text-on-surface truncate">
              {formatPanelDate(summary.dueAt)}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/50 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/30 flex items-center justify-center shrink-0">
            <MS name="support_agent" className="text-[20px]" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider truncate">
              Soporte Técnico
            </span>
            <a href="/panel/soporte" className="text-sm font-bold text-primary hover:underline truncate">
              Crear ticket &rarr;
            </a>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8">
          <AccessCard summary={summary} />
        </div>
        <div className="lg:col-span-4">
          <LastBackupCard lastBackupAt={summary.lastBackupAt} />
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50/90 dark:bg-rose-950/30 border border-rose-200/90 dark:border-rose-800/60 text-rose-900 dark:text-rose-100 text-xs font-medium flex items-center gap-2.5 shadow-xs" role="alert">
          <MS name="error" className="text-rose-600 dark:text-rose-400 text-[20px] shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  )
}
