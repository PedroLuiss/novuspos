import { useEffect, useState } from 'react'
import { MS } from '@/shared/ui/MS'
import { formatAdminDate } from '@/features/admin/core/lib/adminFormatters'
import { adminCompactButton, adminInput, adminPrimaryButton, adminSecondaryButton } from '@/features/admin/core/lib/adminStyles'
import { htmlToText, sanitizeEmailHtml } from '../lib/emailHtml'
import type { AdminEmail, EmailPageSize, EmailQuery, EmailStats, UserOption } from '../types'
import { AdminBadge, AdminCard, AdminModal, AdminState } from '@/features/admin/core/ui/AdminUi'
import { EMAIL_PAGE_SIZES } from '../constants'

interface Props {
  emails: AdminEmail[]
  total: number
  page: number
  pageSize: EmailPageSize
  totalPages: number
  isLoading: boolean
  query: EmailQuery
  stats?: EmailStats
  users: UserOption[]
  onSearch: (value: string) => void
  onAudience: (value: string) => void
  onPageSize: (value: EmailPageSize) => void
  onPage: (page: number) => void
  onReset: () => void
  onClone?: (email: AdminEmail) => void
  onDelete?: (id: string) => Promise<boolean>
}

export function EmailHistory({
  emails,
  total,
  page,
  pageSize,
  totalPages,
  isLoading,
  query,
  stats,
  users,
  onSearch,
  onAudience,
  onPageSize,
  onPage,
  onReset,
  onClone,
  onDelete,
}: Props) {
  const [searchDraft, setSearchDraft] = useState(query.search)
  const [viewingEmail, setViewingEmail] = useState<AdminEmail | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    if (searchDraft === query.search) return
    const timer = window.setTimeout(() => onSearch(searchDraft), 300)
    return () => window.clearTimeout(timer)
  }, [searchDraft, query.search, onSearch])

  const clearFilters = () => {
    setSearchDraft('')
    onReset()
  }

  const handleDeleteConfirm = async () => {
    if (!deletingId || !onDelete) return
    setIsDeleting(true)
    await onDelete(deletingId)
    setIsDeleting(false)
    setDeletingId(null)
  }

  const first = total > 0 ? (page - 1) * pageSize + 1 : 0
  const last = total > 0 ? Math.min(page * pageSize, total) : 0
  const hasFilters = Boolean(query.search || query.audience)

  const totalRecipients = stats?.totalRecipients ?? emails.reduce((acc, e) => acc + (e.recipientsCount ?? 1), 0)

  return (
    <div className="flex flex-col gap-4">
      {/* KPI Stats Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-3.5 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <MS name="outgoing_mail" className="text-[22px]" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant block">
              Total Comunicados
            </span>
            <span className="text-xl font-bold font-mono text-on-surface">
              {stats?.totalEmails ?? total}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-3.5 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
            <MS name="mark_email_read" className="text-[22px]" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant block">
              Impactos / Receptores
            </span>
            <span className="text-xl font-bold font-mono text-emerald-700">
              {totalRecipients}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-3.5 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-[#0067C0] flex items-center justify-center shrink-0">
            <MS name="schedule_send" className="text-[22px]" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant block">
              Último Envío
            </span>
            <span className="text-xs font-semibold text-on-surface truncate block">
              {stats?.lastSentAt ? formatAdminDate(stats.lastSentAt) : 'Sin envíos recientes'}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-3.5 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
            <MS name="dns" className="text-[22px]" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant block">
              Canal de Correo
            </span>
            <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Operativo
            </span>
          </div>
        </div>
      </div>

      {/* Main History Table Card */}
      <AdminCard
        icon="history"
        title="Historial de comunicados"
        description="Registro histórico de correos enviados con auditoría de destinatarios y acciones rápidas"
        action={
          <span className="rounded-full bg-white border border-slate-200 px-3 py-1 font-label-sm text-label-sm font-mono text-slate-600 font-semibold shadow-xs dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300">
            {total} {total === 1 ? 'correo' : 'correos'}
          </span>
        }
      >
        {/* Filters Bar */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 mb-1">
          <div className="md:col-span-5">
            <label className="flex flex-col gap-1" htmlFor="admin-email-history-search">
              <span className="text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold">
                Buscar en comunicados
              </span>
              <div className="relative">
                <MS name="search" className="absolute left-3 top-2.5 text-outline text-[18px]" />
                <input
                  id="admin-email-history-search"
                  value={searchDraft}
                  onChange={(event) => setSearchDraft(event.target.value)}
                  placeholder="Asunto, contenido o destinatario…"
                  className={`${adminInput} pl-9 text-xs`}
                />
              </div>
            </label>
          </div>

          <div className="md:col-span-4">
            <label className="flex flex-col gap-1" htmlFor="admin-email-history-audience">
              <span className="text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold">
                Segmento / Destinatario
              </span>
              <select
                id="admin-email-history-audience"
                value={query.audience}
                onChange={(event) => onAudience(event.target.value)}
                className={`${adminInput} text-xs`}
              >
                <option value="">Todos los destinatarios</option>
                <option value="all">👥 Comunicados globales (todos)</option>
                <option value="active">🟢 Solo suscripción activa</option>
                <option value="trial">🟡 Periodo de prueba</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    👤 {user.businessName} ({user.name})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="md:col-span-3">
            <label className="flex flex-col gap-1" htmlFor="admin-email-history-size">
              <span className="text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold">
                Registros por página
              </span>
              <select
                id="admin-email-history-size"
                value={pageSize}
                onChange={(event) => onPageSize(Number(event.target.value) as EmailPageSize)}
                className={`${adminInput} text-xs`}
              >
                {EMAIL_PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size} por página
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Counter & Clear Filter bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface-container-low/70 px-3 py-2 text-xs">
          <span className="text-on-surface-variant">
            Mostrando <span className="font-mono font-bold text-on-surface">{first}–{last}</span> de{' '}
            <span className="font-mono font-bold text-on-surface">{total}</span> registros
          </span>
          <div className="flex items-center gap-2">
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded bg-surface hover:bg-surface-container px-2 py-1 text-xs text-primary font-medium transition cursor-pointer border border-outline-variant/40"
              >
                <MS name="filter_alt_off" className="text-[14px]" /> Limpiar filtros
              </button>
            )}
            <span className="font-mono text-outline text-xs">
              Página {page} de {totalPages}
            </span>
          </div>
        </div>

        {/* List Content */}
        {isLoading && emails.length === 0 ? (
          <AdminState label="Cargando historial de comunicados…" loading />
        ) : emails.length === 0 ? (
          <AdminState label="No se encontraron comunicados con los criterios indicados." />
        ) : (
          <div className={`flex flex-col divide-y divide-outline-variant/40 transition ${isLoading ? 'opacity-60' : ''}`}>
            {emails.map((item) => {
              const excerpt = item.bodyText ?? htmlToText(item.body)
              const status = item.status ?? 'sent'
              const recipients = item.recipientsCount ?? 1

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-2 py-3 hover:bg-surface-container-low/40 px-2 rounded-lg transition group"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-bold text-sm text-on-surface group-hover:text-primary transition">
                          {item.subject}
                        </span>
                        <AdminBadge tone="info">
                          {item.audienceLabel}
                        </AdminBadge>
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          <MS name="check_circle" className="text-[13px]" />
                          {status === 'sent' ? 'Enviado' : status} ({recipients} {recipients === 1 ? 'receptor' : 'receptores'})
                        </span>
                      </div>
                      <p className="line-clamp-2 text-xs text-on-surface-variant leading-relaxed">
                        {excerpt}
                      </p>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-1.5 shrink-0 self-center">
                      <button
                        type="button"
                        title="Ver contenido del correo"
                        onClick={() => setViewingEmail(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md bg-surface border border-outline-variant/60 text-on-surface-variant hover:text-primary hover:bg-surface-container transition cursor-pointer"
                      >
                        <MS name="visibility" className="text-[15px]" />
                        <span className="hidden sm:inline">Ver</span>
                      </button>

                      {onClone && (
                        <button
                          type="button"
                          title="Reutilizar este texto en el redactor"
                          onClick={() => onClone(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md bg-surface border border-outline-variant/60 text-on-surface-variant hover:text-emerald-700 hover:bg-surface-container transition cursor-pointer"
                        >
                          <MS name="content_copy" className="text-[15px]" />
                          <span className="hidden sm:inline">Reutilizar</span>
                        </button>
                      )}

                      {onDelete && (
                        <button
                          type="button"
                          title="Eliminar del historial"
                          onClick={() => setDeletingId(item.id)}
                          className="w-7 h-7 rounded-md flex items-center justify-center text-outline hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                        >
                          <MS name="delete" className="text-[16px]" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-outline font-mono">
                    <span>ID: {item.id}</span>
                    <span>{formatAdminDate(item.createdAt)}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Pagination Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/50 pt-3 text-xs">
          <span className="text-on-surface-variant">
            Página <span className="font-mono font-semibold text-on-surface">{page}</span> de{' '}
            <span className="font-mono font-semibold text-on-surface">{totalPages}</span>
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => onPage(page - 1)}
              className={adminCompactButton}
            >
              <MS name="chevron_left" className="text-[16px]" /> Anterior
            </button>
            <button
              type="button"
              disabled={page >= totalPages || isLoading}
              onClick={() => onPage(page + 1)}
              className={adminCompactButton}
            >
              Siguiente <MS name="chevron_right" className="text-[16px]" />
            </button>
          </div>
        </div>
      </AdminCard>

      {/* Modal View Detail */}
      {viewingEmail && (
        <AdminModal
          title="Detalle del comunicado enviado"
          subtitle={`Enviado el ${formatAdminDate(viewingEmail.createdAt)}`}
          onClose={() => setViewingEmail(null)}
          footer={
            <>
              {onClone && (
                <button
                  type="button"
                  onClick={() => {
                    onClone(viewingEmail)
                    setViewingEmail(null)
                  }}
                  className={adminPrimaryButton}
                >
                  <MS name="content_copy" className="text-[16px]" />
                  <span>Reutilizar en redactor</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewingEmail(null)}
                className={adminSecondaryButton}
              >
                Cerrar
              </button>
            </>
          }
        >
          <div className="flex flex-col gap-3 py-1">
            <div className="flex flex-col gap-1.5 rounded-lg bg-surface-container-low p-3 text-xs border border-outline-variant/50">
              <div className="flex justify-between">
                <span className="text-on-surface-variant font-medium">Asunto:</span>
                <span className="font-bold text-on-surface">{viewingEmail.subject}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-on-surface-variant font-medium">Destinatario:</span>
                <AdminBadge tone="info">{viewingEmail.audienceLabel}</AdminBadge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-on-surface-variant font-medium">Estado de envío:</span>
                <span className="text-emerald-700 font-semibold font-mono flex items-center gap-1">
                  <MS name="check_circle" className="text-[14px]" />
                  Enviado exitosamente ({viewingEmail.recipientsCount ?? 1} destinatarios)
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-outline-variant/60 bg-white p-4 max-h-[50vh] overflow-y-auto">
              <div
                className="text-xs sm:text-sm text-slate-800 leading-relaxed [&_a]:text-primary [&_a]:underline [&_h2]:text-base [&_h2]:font-bold [&_h2]:mb-2 [&_h3]:text-sm [&_h3]:font-semibold [&_img]:my-2 [&_img]:max-w-full [&_img]:rounded-md [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2.5 [&_ul]:list-disc [&_ul]:pl-5 [&_blockquote]:border-l-4 [&_blockquote]:border-primary [&_blockquote]:bg-primary/5 [&_blockquote]:p-2.5 [&_blockquote]:my-2 [&_blockquote]:rounded-r-md [&_blockquote]:italic"
                dangerouslySetInnerHTML={{ __html: sanitizeEmailHtml(viewingEmail.body) }}
              />
            </div>
          </div>
        </AdminModal>
      )}

      {/* Modal Confirm Delete */}
      {deletingId && (
        <AdminModal
          title="¿Eliminar este registro del historial?"
          subtitle="Esta acción quitará el correo de la bitácora de envíos del super administrador."
          onClose={() => setDeletingId(null)}
          footer={
            <>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingId(null)}
                className={adminSecondaryButton}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteConfirm}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white transition cursor-pointer"
              >
                <MS name="delete_forever" className="text-[16px]" />
                {isDeleting ? 'Eliminando…' : 'Sí, eliminar'}
              </button>
            </>
          }
        >
          <p className="text-xs text-on-surface-variant leading-relaxed py-2">
            El correo será eliminado de la lista histórica. Ten en cuenta que los correos electrónicos que ya
            fueron recibidos por los usuarios en sus buzones no pueden ser retirados.
          </p>
        </AdminModal>
      )}
    </div>
  )
}
