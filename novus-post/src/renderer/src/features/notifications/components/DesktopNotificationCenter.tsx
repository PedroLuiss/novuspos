import { useEffect, useState } from 'react'
import type {
  DesktopNotificationReadInput,
  DesktopNotificationsSnapshot,
  User
} from '@shared/contracts'
import { Bell, Check, CheckCheck, Circle, RefreshCw, X } from '../../../shared/icons/Icons'

interface DesktopNotificationCenterProps {
  currentUser: User
  snapshot: DesktopNotificationsSnapshot
  isLoading: boolean
  error: string | null
  onRefresh: () => Promise<void>
  onMarkRead: (input: DesktopNotificationReadInput) => Promise<void>
  onMarkAllRead: () => Promise<void>
}

function formatCreatedAt(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Fecha no disponible'
  return new Intl.DateTimeFormat('es-VE', {
    dateStyle: 'short',
    timeStyle: 'short'
  }).format(date)
}

export function DesktopNotificationCenter({
  currentUser,
  snapshot,
  isLoading,
  error,
  onRefresh,
  onMarkRead,
  onMarkAllRead
}: DesktopNotificationCenterProps): React.JSX.Element | null {
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [isOpen])

  if (currentUser.role !== 'ADMIN') return null

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`Notificaciones${snapshot.unreadCount ? `, ${snapshot.unreadCount} sin leer` : ''}`}
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen((open) => !open)
          if (!isOpen) void onRefresh()
        }}
        className="relative flex h-8 w-9 items-center justify-center rounded-[4px] border border-[#E5E5E5] bg-[#F9F9F9] text-[#5C5C5C] transition-colors hover:bg-[#EBF0F5]"
        title="Avisos del escritorio"
      >
        <Bell size={16} />
        {snapshot.unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-[#C42B1C] px-1 text-[9px] font-bold leading-4 text-white">
            {snapshot.unreadCount > 99 ? '99+' : snapshot.unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <section
          role="dialog"
          aria-label="Bandeja de notificaciones"
          className="absolute right-0 top-10 z-50 w-[min(390px,calc(100vw-24px))] overflow-hidden rounded-md border border-[#D1D1D1] bg-white shadow-xl"
        >
          <header className="flex items-center justify-between border-b border-[#E5E5E5] px-3 py-2.5">
            <div>
              <h2 className="text-xs font-bold text-[#1B1B1B]">Notificaciones</h2>
              <p className="text-[10px] text-[#717783]">
                Avisos de inventario y superadministración
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void onMarkAllRead()}
                disabled={snapshot.unreadCount === 0}
                className="rounded p-1.5 text-[#0067C0] hover:bg-[#EFF6FC] disabled:cursor-not-allowed disabled:opacity-40"
                title="Marcar todas como leídas"
                aria-label="Marcar todas como leídas"
              >
                <CheckCheck size={15} />
              </button>
              <button
                type="button"
                onClick={() => void onRefresh()}
                disabled={isLoading}
                className="rounded p-1.5 text-[#5C5C5C] hover:bg-[#F3F3F3] disabled:opacity-40"
                title="Actualizar"
                aria-label="Actualizar notificaciones"
              >
                <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded p-1.5 text-[#5C5C5C] hover:bg-[#F3F3F3]"
                title="Cerrar bandeja"
                aria-label="Cerrar bandeja"
              >
                <X size={15} />
              </button>
            </div>
          </header>

          {(error || snapshot.remoteError) && (
            <p
              role="alert"
              className="border-b border-amber-200 bg-amber-50 px-3 py-2 text-[10px] text-amber-800"
            >
              {error ?? snapshot.remoteError}
            </p>
          )}

          <div className="max-h-[min(440px,65vh)] overflow-y-auto">
            {snapshot.items.length === 0 && !isLoading ? (
              <div className="px-4 py-10 text-center text-xs text-[#717783]">
                No hay avisos nuevos.
              </div>
            ) : (
              snapshot.items.map((notification) => (
                <article
                  key={`${notification.source}:${notification.id}`}
                  className={`flex gap-2.5 border-b border-[#E5E5E5] px-3 py-3 last:border-b-0 ${
                    notification.isRead ? 'bg-white' : 'bg-[#EFF6FC]/70'
                  }`}
                >
                  <div className="mt-0.5 shrink-0 text-[#0067C0]">
                    {notification.isRead ? <Circle size={12} /> : <Bell size={14} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[11px] font-bold text-[#1B1B1B]">{notification.title}</h3>
                      {!notification.isRead && (
                        <button
                          type="button"
                          onClick={() =>
                            void onMarkRead({
                              source: notification.source,
                              id: notification.id
                            })
                          }
                          className="shrink-0 rounded p-1 text-[#0067C0] hover:bg-[#DCEBFA]"
                          title="Marcar como leída"
                          aria-label="Marcar como leída"
                        >
                          <Check size={13} />
                        </button>
                      )}
                    </div>
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-[#5C5C5C]">
                      {notification.description}
                    </p>
                    <p className="mt-1 text-[9px] text-[#717783]">
                      {notification.source === 'stock' ? 'Stock mínimo' : 'Superadministrador'}
                      {' · '}
                      {formatCreatedAt(notification.createdAt)}
                    </p>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  )
}
