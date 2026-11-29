import { MS } from '@/shared/ui/MS'
import { backupDayLabel, formatBackupDate } from '../lib/backupFormatters'
import type { BackupSnapshot } from '../types'

/** Tarjeta principal: la copia de seguridad más reciente registrada en la cuenta. */
export function BackupCard({ backup }: { backup: BackupSnapshot }) {
  const formatSize = (bytes?: number) => {
    if (!bytes) return null
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  const sizeLabel = formatSize(backup.sizeBytes)

  return (
    <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-6 sm:p-7 shadow-sm flex flex-col gap-6 sm:flex-row sm:items-center justify-between">
      <div className="flex items-start sm:items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <MS name="cloud_done" className="text-[34px]" />
        </div>
        <div className="flex flex-col gap-1 min-w-0">
          <span className="text-[11px] text-on-surface-variant uppercase tracking-wider font-bold">
            Copia de Seguridad en la Nube
          </span>
          <span className="text-xl sm:text-2xl font-bold text-on-surface leading-tight">
            {backupDayLabel(backup.createdAt)}
          </span>
          <div className="flex items-center gap-3 flex-wrap text-xs text-on-surface-variant mt-0.5">
            <span className="font-mono flex items-center gap-1">
              <MS name="schedule" className="text-[14px] text-outline" />
              {formatBackupDate(backup.createdAt)}
            </span>
            {sizeLabel && (
              <>
                <span>•</span>
                <span className="font-mono">{sizeLabel}</span>
              </>
            )}
            <span>•</span>
            <span className="text-emerald-600 font-medium">Cifrado AES-256</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:items-end gap-2 shrink-0">
        <span className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40 text-xs font-semibold whitespace-nowrap">
          <MS name="check_circle" className="text-[16px] text-emerald-600" />
          <span>Sincronizada y Protegida</span>
        </span>
        <span className="text-[11px] text-on-surface-variant text-right hidden sm:block">
          Lista para restauración inmediata
        </span>
      </div>
    </div>
  )
}
