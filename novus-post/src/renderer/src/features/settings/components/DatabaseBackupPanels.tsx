import type { DatabaseBackupSummary, DatabaseStatusSummary } from '@shared/contracts'
import { Download, RefreshCw, ShieldCheck } from '../../../shared/icons/Icons'

function formatDate(value: string | null): string {
  return value ? new Date(value).toLocaleString('es-VE') : 'Nunca'
}

export function DatabaseStatusPanel({
  status,
  isLoading,
  isBusy,
  onRefresh
}: {
  status: DatabaseStatusSummary | null
  isLoading: boolean
  isBusy: boolean
  onRefresh: () => void
}): React.JSX.Element {
  return (
    <section className="rounded border border-[#E5E5E5] bg-[#F9F9F9] p-3">
      <div className="mb-2 flex items-center justify-between">
        <h4 className="font-bold">Estado de la información</h4>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading || isBusy}
          className="flex items-center gap-1 text-[#0067C0] disabled:opacity-50"
        >
          <RefreshCw size={13} /> Actualizar
        </button>
      </div>
      {isLoading && !status ? (
        <p role="status" className="py-4 text-center text-[#5C5C5C]">
          Consultando estado…
        </p>
      ) : status ? (
        <>
          <dl className="grid gap-2 sm:grid-cols-2">
            <StatusFact
              label="Estado de los datos"
              value={status.integrity === 'ok' ? 'Operativo' : 'Requiere revisión'}
              good={status.integrity === 'ok'}
            />
            <StatusFact label="Último respaldo" value={formatDate(status.lastBackupAt)} />
          </dl>
          <p className="mt-2 text-[10px] text-[#5C5C5C]">
            La restauración conserva una copia preventiva antes de reemplazar la información.
          </p>
        </>
      ) : null}
    </section>
  )
}

export function DatabaseBackupHistory({
  backups,
  isExporting,
  isBusy,
  onExport
}: {
  backups: DatabaseBackupSummary[]
  isExporting: boolean
  isBusy: boolean
  onExport: () => void
}): React.JSX.Element {
  return (
    <section className="rounded border border-[#E5E5E5] p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} className="text-emerald-700" />
          <h4 className="font-bold">Actividad reciente de respaldos</h4>
        </div>
        <button
          type="button"
          onClick={onExport}
          disabled={backups.length === 0 || isBusy}
          className="inline-flex items-center gap-1 rounded border border-[#D1D1D1] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0067C0] hover:bg-[#F3F7FB] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download size={13} />
          {isExporting ? 'Guardando copia…' : 'Guardar última copia como archivo'}
        </button>
      </div>
      {backups.length === 0 ? (
        <p className="py-3 text-center text-[#717783]">
          Todavía no hay copias. Cree un respaldo para proteger la información del negocio.
        </p>
      ) : (
        <ul className="max-h-36 divide-y divide-[#E5E5E5] overflow-y-auto">
          {backups.map((backup, index) => (
            <li
              key={`${backup.createdAt}-${index}`}
              className="flex flex-wrap justify-between gap-2 py-2"
            >
              <span className="font-semibold">Copia de seguridad</span>
              <span className="text-[#5C5C5C]">
                {formatDate(backup.createdAt)}
                {backup.remoteStatus && (
                  <span
                    className={`ml-2 font-semibold ${
                      backup.remoteStatus === 'uploaded'
                        ? 'text-emerald-700'
                        : backup.remoteStatus === 'failed'
                          ? 'text-red-700'
                          : 'text-amber-700'
                    }`}
                  >
                    {backup.remoteStatus === 'uploaded'
                      ? '· copia de la cuenta actualizada'
                      : backup.remoteStatus === 'failed'
                        ? '· disponible solo en este equipo'
                        : backup.remoteStatus === 'not-configured'
                          ? '· disponible solo en este equipo'
                          : '· copia asociada a la cuenta'}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function StatusFact({
  label,
  value,
  good = false
}: {
  label: string
  value: string
  good?: boolean
}): React.JSX.Element {
  return (
    <div className="min-w-0 rounded border border-[#E5E5E5] bg-white p-2">
      <dt className="text-[10px] uppercase text-[#717783]">{label}</dt>
      <dd className={`break-words font-semibold ${good ? 'text-emerald-700' : ''}`}>{value}</dd>
    </div>
  )
}
