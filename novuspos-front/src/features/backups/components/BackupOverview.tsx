import { MS } from '@/shared/ui/MS'
import { useLatestBackup } from '../hooks/useLatestBackup'
import { BackupCard } from './BackupCard'
import { BackupSkeleton } from './BackupSkeleton'

/** Módulo de Copias de Seguridad: solo la copia vigente y guía operativa. */
export function BackupOverview() {
  const { backup, isLoading, error, refresh } = useLatestBackup()

  if (isLoading && !backup) {
    return <BackupSkeleton />
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <MS name="cloud_sync" className="text-[24px]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-on-surface">Copias de Seguridad en la Nube</h1>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Tus catálogos de inventario, clientes y ventas protegidos automáticamente.
              {isLoading && <span className="text-primary font-medium"> Sincronizando…</span>}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          className="self-start sm:self-auto px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-semibold text-xs flex items-center gap-2 transition cursor-pointer border border-outline-variant/40"
        >
          <MS name="sync" className={`text-[17px] ${isLoading ? 'animate-spin text-primary' : ''}`} />
          <span>Actualizar estado</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50/90 dark:bg-rose-950/30 border border-rose-200/90 dark:border-rose-800/60 text-rose-900 dark:text-rose-100 text-xs font-medium flex items-center gap-2.5 shadow-xs" role="alert">
          <MS name="error" className="text-rose-600 dark:text-rose-400 text-[20px] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Backup State */}
      {backup ? (
        <BackupCard backup={backup} />
      ) : (
        <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-8 sm:p-10 shadow-sm flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant">
            <MS name="cloud_off" className="text-[32px]" />
          </div>
          <div className="max-w-md">
            <h2 className="text-base font-bold text-on-surface">Aún no hay respaldos registrados</h2>
            <p className="text-xs text-on-surface-variant mt-1.5 leading-relaxed">
              Tu primera copia de seguridad se subirá automáticamente en cuanto instales NovusPOS Desktop en tu computadora y realices tu primer cierre de caja.
            </p>
          </div>
          <a
            href="/#descargar"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition shadow-xs"
          >
            <MS name="download" className="text-[18px]" />
            <span>Descargar NovusPOS</span>
          </a>
        </div>
      )}

      {/* Enterprise Guarantees / Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-5 shadow-xs flex flex-col gap-2">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 flex items-center justify-center">
            <MS name="verified_user" className="text-[20px]" />
          </div>
          <h3 className="text-sm font-bold text-on-surface">Copia Más Reciente Protegida</h3>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Mantenemos en almacenamiento seguro la versión más fresca de tu base de datos para garantizar una restauración limpia y sin duplicidades.
          </p>
        </div>

        <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-5 shadow-xs flex flex-col gap-2">
          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-blue-600 flex items-center justify-center">
            <MS name="security" className="text-[20px]" />
          </div>
          <h3 className="text-sm font-bold text-on-surface">Cifrado de Extremo a Extremo</h3>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Tu copia de seguridad viaja cifrada bajo protocolos TLS y se resguarda en reposo con criptografía estándar de la industria bancaria.
          </p>
        </div>

        <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-5 shadow-xs flex flex-col gap-2">
          <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/30 text-purple-600 flex items-center justify-center">
            <MS name="restore" className="text-[20px]" />
          </div>
          <h3 className="text-sm font-bold text-on-surface">Recuperación Rápida</h3>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Si formateas tu equipo o cambias de computadora, basta con instalar NovusPOS e iniciar sesión para que el sistema descargue tu respaldo automáticamente.
          </p>
        </div>
      </div>

      {/* Step by Step Restoration Guide */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center gap-2.5">
          <MS name="help_outline" className="text-primary text-[22px]" />
          <h2 className="text-sm font-bold text-on-surface">¿Cómo restaurar tu información en un nuevo equipo?</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-on-surface-variant">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/30">
            <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center font-bold text-[11px] shrink-0 font-mono">1</span>
            <div className="flex flex-col gap-1">
              <span className="font-bold text-on-surface">Instala el Software</span>
              <p>Descarga e instala NovusPOS en tu nueva computadora con Windows.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/30">
            <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center font-bold text-[11px] shrink-0 font-mono">2</span>
            <div className="flex flex-col gap-1">
              <span className="font-bold text-on-surface">Inicia Sesión</span>
              <p>Coloca el correo y la contraseña de tu cuenta comercial registrada.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/30">
            <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center font-bold text-[11px] shrink-0 font-mono">3</span>
            <div className="flex flex-col gap-1">
              <span className="font-bold text-on-surface">Restaura y Vende</span>
              <p>El sistema detectará tu copia en la nube y la cargará en segundos.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
