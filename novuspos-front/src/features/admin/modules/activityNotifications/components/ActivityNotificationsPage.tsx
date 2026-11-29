import { useEffect, useState } from 'react'
import { navigate } from '@/shared/router/navigation'
import { MS } from '@/shared/ui/MS'
import { useAdminActivityNotifications } from '../hooks/useAdminActivityNotifications'
import { ACTIVITY_ACTION_OPTIONS, ACTIVITY_PAGE_SIZES, ACTIVITY_STATUS_OPTIONS } from '../constants'
import type { AdminActivityNotification } from '@/features/admin/core/types'
import { ActivityListSkeleton, ActivityPageSkeleton } from './ActivityNotificationsSkeleton'

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('es-VE', { dateStyle: 'medium', timeStyle: 'short' })
}

function typeLabel(type: AdminActivityNotification['type']): string {
  if (type === 'success') return 'Éxito'
  if (type === 'warning') return 'Advertencia'
  return 'Información'
}

function typeTone(type: AdminActivityNotification['type']): string {
  if (type === 'success')
    return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/90 dark:border-emerald-800/50'
  if (type === 'warning')
    return 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/90 dark:border-amber-800/50'
  return 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 border border-sky-200/90 dark:border-sky-800/50'
}

/** Bandeja del dueño: lo que hacen los usuarios (altas y pagos), en tiempo real. */
export function ActivityNotificationsPage() {
  const { query, items, total, unreadCount, isLoading, setSearch, setAction, setStatus, setPage, setPageSize, markAllRead } =
    useAdminActivityNotifications()
  const [searchDraft, setSearchDraft] = useState(query.search)

  useEffect(() => {
    if (searchDraft === query.search) return
    const timer = window.setTimeout(() => setSearch(searchDraft), 300)
    return () => window.clearTimeout(timer)
  }, [searchDraft, query.search, setSearch])

  const pageSize = query.pageSize || 20
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const first = total > 0 ? (query.page - 1) * pageSize + 1 : 0
  const last = total > 0 ? Math.min(query.page * pageSize, total) : 0

  if (isLoading && items.length === 0) return <ActivityPageSkeleton />

  return (
    <section className="flex flex-col gap-space-lg">
      <div className="flex flex-wrap items-start justify-between gap-space-md">
        <div>
          <p className="font-label-sm text-label-sm uppercase tracking-wider text-primary font-semibold">Actividad</p>
          <h1 className="font-headline-lg text-headline-lg text-on-surface font-bold">Notificaciones del dueño</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Registros y pagos reportados por tus clientes. Llegan en tiempo real.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void markAllRead()}
          className="inline-flex items-center gap-space-xs px-space-md py-space-sm rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface font-label-md text-label-md transition-colors"
        >
          <MS name="done_all" className="text-[18px]" />
          Marcar todas como leídas
        </button>
      </div>

      <div className="grid grid-cols-1 gap-space-sm md:grid-cols-3">
        <label className="flex flex-col gap-1 md:col-span-1">
          <span className="font-label-sm text-label-sm font-semibold text-on-surface-variant">Buscar</span>
          <div className="relative">
            <MS name="search" className="absolute left-3 top-3 text-outline text-[18px]" />
            <input
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
              placeholder="Título, mensaje o usuario"
              className="w-full pl-9 pr-space-sm py-space-sm rounded-lg bg-surface-container-lowest border border-outline-variant/30 font-body-sm text-body-sm text-on-surface"
            />
          </div>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label-sm text-label-sm font-semibold text-on-surface-variant">Acción</span>
          <select
            value={query.action}
            onChange={(event) => setAction(event.target.value)}
            className="w-full px-space-sm py-space-sm rounded-lg bg-surface-container-lowest border border-outline-variant/30 font-body-sm text-body-sm text-on-surface"
          >
            {ACTIVITY_ACTION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label-sm text-label-sm font-semibold text-on-surface-variant">Estado</span>
          <select
            value={query.status}
            onChange={(event) => setStatus(event.target.value as typeof query.status)}
            className="w-full px-space-sm py-space-sm rounded-lg bg-surface-container-lowest border border-outline-variant/30 font-body-sm text-body-sm text-on-surface"
          >
            {ACTIVITY_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-space-xs font-body-sm text-body-sm text-on-surface-variant">
        <span>
          Mostrando {first}–{last} de {total} notificaciones
        </span>
        <span className="flex items-center gap-space-sm">
          <label className="inline-flex items-center gap-1">
            <span>Filas por página</span>
            <select
              value={pageSize}
              onChange={(event) => setPageSize(Number(event.target.value) as typeof pageSize)}
              className="rounded-lg border border-outline-variant/40 bg-surface-container-lowest px-2 py-1 font-label-sm text-label-sm"
            >
              {ACTIVITY_PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </label>
          {unreadCount} sin leer
        </span>
      </div>

      <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/20 overflow-hidden">
        {isLoading ? (
          <div className="py-space-xs">
            <ActivityListSkeleton rows={5} />
          </div>
        ) : items.length === 0 ? (
          <div className="p-space-lg text-center font-body-sm text-body-sm text-on-surface-variant">
            No hay actividad con estos filtros.
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/15">
            {items.map((item) => (
              <article key={item.id} className={`p-space-md flex gap-space-sm ${!item.isRead ? 'bg-primary-fixed/10' : ''}`}>
                <span className={`mt-0.5 w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${typeTone(item.type)}`}>
                  <MS name={item.icon || 'notifications'} className="text-[20px]" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-space-xs">
                    <h2 className="font-label-md text-label-md font-semibold text-on-surface">{item.title}</h2>
                    <span className={`px-2 py-0.5 rounded-full font-label-sm text-label-sm ${typeTone(item.type)}`}>
                      {typeLabel(item.type)}
                    </span>
                    {!item.isRead && <span className="w-2 h-2 rounded-full bg-error" aria-label="Sin leer" />}
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">{item.description}</p>
                  <div className="mt-space-xs flex flex-wrap items-center gap-space-sm font-label-sm text-label-sm text-outline">
                    <span>{formatDate(item.createdAt)}</span>
                    {item.actorUser && <span>{item.actorUser}</span>}
                    {item.link && (
                      <a href={item.link} onClick={(event) => { event.preventDefault(); navigate(item.link) }} className="text-primary hover:underline">
                        {item.linkLabel?.trim() || 'Abrir enlace'}
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-space-sm">
        <span className="font-body-sm text-body-sm text-on-surface-variant">Página {query.page} de {totalPages}</span>
        <div className="flex gap-space-xs">
          <button
            type="button"
            disabled={query.page <= 1 || isLoading}
            onClick={() => setPage(query.page - 1)}
            className="px-space-md py-space-xs rounded-lg bg-surface-container-low hover:bg-surface-container disabled:opacity-50 font-label-sm text-label-sm"
          >
            Anterior
          </button>
          <button
            type="button"
            disabled={query.page >= totalPages || isLoading}
            onClick={() => setPage(query.page + 1)}
            className="px-space-md py-space-xs rounded-lg bg-surface-container-low hover:bg-surface-container disabled:opacity-50 font-label-sm text-label-sm"
          >
            Siguiente
          </button>
        </div>
      </div>
    </section>
  )
}
