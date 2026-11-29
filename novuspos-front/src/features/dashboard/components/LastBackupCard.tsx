import { MS } from '@/shared/ui/MS'
import { lastBackupLabel } from '../lib/dashboardFormatters'

/** Tarjeta resumen de la copia más reciente de la cuenta en el panel general. */
export function LastBackupCard({ lastBackupAt }: { lastBackupAt: string | null }) {
  const hasBackup = Boolean(lastBackupAt)

  return (
    <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-6 shadow-sm flex flex-col justify-between gap-4 h-full">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
              <MS name="cloud_sync" className="text-[22px]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-on-surface">Copia en la Nube</h2>
              <span className="text-[11px] text-on-surface-variant font-medium">Respaldo seguro cifrado</span>
            </div>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 ${
              hasBackup
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40'
                : 'bg-surface-container text-on-surface-variant'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${hasBackup ? 'bg-emerald-500' : 'bg-gray-400'}`} />
            {hasBackup ? 'Al día' : 'Pendiente'}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/40 flex flex-col gap-1">
          <span className="text-[11px] text-on-surface-variant uppercase tracking-wider font-bold">
            Última sincronización
          </span>
          <span className="text-lg font-bold text-on-surface font-mono">
            {lastBackupLabel(lastBackupAt)}
          </span>
        </div>

        <p className="text-xs text-on-surface-variant leading-relaxed">
          NovusPOS resguarda automáticamente tus catálogos, clientes y ventas para que nunca pierdas información ante cualquier falla en tu equipo.
        </p>
      </div>

      <div className="pt-2 border-t border-outline-variant/40">
        <a
          href="/panel/respaldos"
          className="w-full inline-flex items-center justify-between px-3 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-xs font-semibold text-primary transition-colors cursor-pointer"
        >
          <span>Gestionar copias de seguridad</span>
          <MS name="arrow_forward" className="text-[16px]" />
        </a>
      </div>
    </div>
  )
}
