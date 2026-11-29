import { MS } from '@/shared/ui/MS'
import type { DashboardSummary } from '../types'

/** Cabecera de bienvenida del panel comercial. */
export function DashboardBanner({ summary }: { summary: DashboardSummary }) {
  const isHealthy = summary.subscriptionStatus === 'active'

  return (
    <div className="relative overflow-hidden rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-6 sm:p-8 shadow-sm">
      {/* Decorative gradient blobs */}
      <div className="absolute -right-16 -top-16 w-80 h-80 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
      <div className="absolute right-48 -bottom-20 w-64 h-64 rounded-full bg-emerald-500/10 blur-2xl pointer-events-none" />

      <div className="relative flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        <div className="flex flex-col gap-2 max-w-2xl">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                isHealthy
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40'
                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isHealthy ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
              {isHealthy ? 'Suscripción Activa' : 'Atención Requerida'}
            </span>
            <span className="text-xs font-mono text-on-surface-variant">
              Plan {summary.planName}
            </span>
            <span className="text-outline-variant">•</span>
            <span className="text-xs text-primary font-medium flex items-center gap-1">
              <MS name="desktop_windows" className="text-[15px]" />
              NovusPOS Desktop Windows
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight mt-1">
            {summary.organizationName}
          </h1>

          <p className="text-sm text-on-surface-variant leading-relaxed">
            Bienvenido al portal de gestión de tu comercio. Aquí controlas la clave de activación de tus terminales de caja, el estado de tu licencia, tus respaldos en la nube y soporte prioritario.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 xl:pt-0">
          <a
            href="/#descargar"
            className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-primary text-white font-semibold text-xs shadow-md hover:bg-primary/90 transition-all active:scale-[0.98]"
          >
            <MS name="download" className="text-[20px]" />
            <div className="flex flex-col text-left leading-tight">
              <span>Descargar Instalador</span>
              <span className="text-[10px] opacity-80 font-mono">Windows 10 / 11 64-bit</span>
            </div>
          </a>

          <a
            href="/panel/suscripcion"
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-semibold text-xs transition-colors border border-outline-variant/40"
          >
            <MS name="credit_card" className="text-[18px] text-secondary" />
            <span>Gestionar Pagos</span>
          </a>

          <a
            href="/panel/respaldos"
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-semibold text-xs transition-colors border border-outline-variant/40"
          >
            <MS name="cloud_upload" className="text-[18px] text-primary" />
            <span>Respaldos</span>
          </a>
        </div>
      </div>
    </div>
  )
}
