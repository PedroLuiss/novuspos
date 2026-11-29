import { useEffect, useState } from 'react'
import { MS } from '@/shared/ui/MS'
import { useNotifications } from '../hooks/useNotifications'
import { NotificationListSkeleton, NotificationsPageSkeleton } from './NotificationSkeleton'
import type { UserNotification, UserNotificationQuery } from '../types'

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('es-VE', { dateStyle: 'medium', timeStyle: 'short' })
}

function typeLabel(type: UserNotification['type']): string {
  if (type === 'success') return 'Éxito'
  if (type === 'warning') return 'Advertencia'
  return 'Información'
}

function typeTone(type: UserNotification['type']): string {
  if (type === 'success') return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200'
  if (type === 'warning') return 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200'
  return 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200'
}

const TYPE_OPTIONS: { value: NonNullable<UserNotificationQuery['type']>; label: string }[] = [
  { value: 'all', label: 'Todos los tipos' },
  { value: 'info', label: 'Información' },
  { value: 'success', label: 'Éxito' },
  { value: 'warning', label: 'Advertencia' },
]

export function NotificationsPage() {
  const { query, items, total, unreadCount, isLoading, setSearch, setType, setStatus, setPage, markAllRead } = useNotifications()
  const [searchDraft, setSearchDraft] = useState(query.search ?? '')

  useEffect(() => {
    if (searchDraft === (query.search ?? '')) return
    const timer = window.setTimeout(() => setSearch(searchDraft), 300)
    return () => window.clearTimeout(timer)
  }, [searchDraft, query.search, setSearch])

  const pageSize = query.pageSize ?? 20
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const first = total > 0 ? (query.page - 1) * pageSize + 1 : 0
  const last = total > 0 ? Math.min(query.page * pageSize, total) : 0

  if (isLoading && items.length === 0) return <NotificationsPageSkeleton />

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <MS name="notifications" className="text-[24px]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-on-surface">Centro de Notificaciones</h1>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Comunicaciones oficiales, avisos de pagos y alertas de la plataforma.
            </p>
          </div>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => void markAllRead()}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-semibold text-xs transition cursor-pointer border border-outline-variant/40"
          >
            <MS name="done_all" className="text-[17px] text-primary" />
            <span>Marcar todas como leídas</span>
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-4 sm:p-5 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="relative flex-1">
          <MS name="search" className="absolute left-3.5 top-2.5 text-outline text-[18px]" />
          <input
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
            placeholder="Buscar por título o contenido…"
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status filters */}
          <div className="flex items-center rounded-xl bg-surface-container-low p-1 border border-outline-variant/40 text-xs">
            <button
              type="button"
              onClick={() => setStatus('all')}
              className={`px-3 py-1 rounded-lg transition font-medium cursor-pointer ${
                query.status === 'all' || !query.status
                  ? 'bg-surface-container-lowest text-on-surface shadow-xs font-bold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Todas
            </button>
            <button
              type="button"
              onClick={() => setStatus('unread')}
              className={`px-3 py-1 rounded-lg transition font-medium flex items-center gap-1 cursor-pointer ${
                query.status === 'unread'
                  ? 'bg-surface-container-lowest text-on-surface shadow-xs font-bold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span>Sin leer</span>
              {unreadCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-primary text-white text-[10px] flex items-center justify-center font-mono font-bold">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setStatus('read')}
              className={`px-3 py-1 rounded-lg transition font-medium cursor-pointer ${
                query.status === 'read'
                  ? 'bg-surface-container-lowest text-on-surface shadow-xs font-bold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Leídas
            </button>
          </div>

          {/* Type selector */}
          <select
            value={query.type ?? 'all'}
            onChange={(e) => setType(e.target.value as UserNotificationQuery['type'])}
            className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:border-primary"
          >
            {TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-on-surface-variant px-1">
        <span>
          Mostrando <strong className="font-mono text-on-surface font-semibold">{first}–{last}</strong> de{' '}
          <strong className="font-mono text-on-surface font-semibold">{total}</strong> avisos
        </span>
        <span className="font-mono">{unreadCount} no leídas</span>
      </div>

      {/* Notifications List */}
      <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="p-4">
            <NotificationListSkeleton rows={5} />
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center text-outline">
              <MS name="notifications_off" className="text-[24px]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-on-surface">No hay notificaciones</h3>
              <p className="text-xs text-on-surface-variant mt-0.5">
                No se encontraron avisos que coincidan con los filtros aplicados.
              </p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/30">
            {items.map((item) => (
              <article
                key={item.id}
                className={`p-4 sm:p-5 flex gap-4 transition hover:bg-surface-container-low/40 ${
                  !item.isRead ? 'bg-primary/5' : ''
                }`}
              >
                <div className={`mt-0.5 w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${typeTone(item.type)}`}>
                  <MS name={item.icon || 'notifications'} className="text-[20px]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-on-surface">{item.title}</h2>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${typeTone(item.type)}`}>
                      {typeLabel(item.type)}
                    </span>
                    {!item.isRead && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-primary font-mono">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                        Nuevo
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-on-surface-variant mt-1.5 leading-relaxed">{item.description}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-outline">
                    <span className="font-mono flex items-center gap-1">
                      <MS name="schedule" className="text-[14px]" />
                      {formatDate(item.createdAt)}
                    </span>
                    {item.link && (
                      <a
                        href={item.link}
                        className="text-primary hover:underline font-semibold flex items-center gap-0.5"
                      >
                        <span>{item.linkLabel?.trim() || 'Ver detalle'}</span>
                        <MS name="arrow_forward" className="text-[14px]" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <span className="text-xs text-on-surface-variant font-mono">
          Página {query.page} de {totalPages}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={query.page <= 1 || isLoading}
            onClick={() => setPage(query.page - 1)}
            className="px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high disabled:opacity-40 text-xs font-semibold text-on-surface transition cursor-pointer border border-outline-variant/40"
          >
            Anterior
          </button>
          <button
            type="button"
            disabled={query.page >= totalPages || isLoading}
            onClick={() => setPage(query.page + 1)}
            className="px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high disabled:opacity-40 text-xs font-semibold text-on-surface transition cursor-pointer border border-outline-variant/40"
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>
  )
}
