import { useCallback, useEffect, useRef, useState } from 'react'
import { adminService } from '@/features/admin/core/services/adminService'
import type { AdminActivityNotification } from '@/features/admin/core/types'
import { useRealtimeAdminNotifications } from './useRealtimeAdminNotifications'

const PAGE_SIZE = 20

/** Estado de la campana del dueño: 20 a 20, no leídas primero, marcar al cerrar. */
export function useAdminActivityBell() {
  const [open, setOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [items, setItems] = useState<AdminActivityNotification[]>([])
  const [total, setTotal] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const loadedPagesRef = useRef(0)
  const openRef = useRef(false)
  const itemsRef = useRef<AdminActivityNotification[]>([])

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  const fetchUnreadCount = useCallback(async () => {
    try {
      const result = await adminService.unreadActivityCount()
      setUnreadCount(result.unreadCount ?? 0)
    } catch {
      // El badge se reintentará al abrir la campana.
    }
  }, [])

  const loadPage = useCallback(async (pageToLoad: number, append: boolean) => {
    if (append) setIsLoadingMore(true)
    else setIsLoading(true)

    try {
      const result = await adminService.listActivityNotifications({
        page: pageToLoad,
        pageSize: PAGE_SIZE,
        search: '',
        action: '',
        status: 'all',
      })
      setItems((current) => {
        if (!append) return result.items
        const seen = new Set(current.map((item) => item.id))
        return [...current, ...result.items.filter((item) => !seen.has(item.id))]
      })
      setTotal(result.total)
      setUnreadCount(result.unreadCount ?? 0)
      loadedPagesRef.current = pageToLoad
    } catch {
      // Mantener el estado actual; se puede reintentar con scroll o al abrir.
    } finally {
      setIsLoading(false)
      setIsLoadingMore(false)
    }
  }, [])

  useEffect(() => {
    void fetchUnreadCount()
  }, [fetchUnreadCount])

  const onRealtime = useCallback(() => {
    void fetchUnreadCount()
    if (openRef.current) void loadPage(1, false)
  }, [fetchUnreadCount, loadPage])

  useRealtimeAdminNotifications(onRealtime)

  const markVisibleAsRead = useCallback(async () => {
    const unreadIds = itemsRef.current.filter((item) => !item.isRead).map((item) => item.id)
    if (unreadIds.length === 0) return

    try {
      const result = await adminService.markActivityRead(unreadIds)
      setUnreadCount(result.unreadCount ?? 0)
      setItems((current) => current.map((item) => (unreadIds.includes(item.id) ? { ...item, isRead: true } : item)))
    } catch {
      // Se sincronizará en la próxima carga.
    }
  }, [])

  const close = useCallback(() => {
    setOpen(false)
    openRef.current = false
    void markVisibleAsRead()
  }, [markVisibleAsRead])

  const toggle = useCallback(() => {
    setOpen((current) => {
      const next = !current
      openRef.current = next
      if (next) void loadPage(1, false)
      else void markVisibleAsRead()
      return next
    })
  }, [loadPage, markVisibleAsRead])

  const loadMore = useCallback(() => {
    if (isLoading || isLoadingMore || items.length >= total) return
    void loadPage(loadedPagesRef.current + 1, true)
  }, [isLoading, isLoadingMore, items.length, loadPage, total])

  return {
    open,
    unreadCount,
    items,
    isLoading,
    isLoadingMore,
    hasMore: items.length < total,
    toggle,
    close,
    loadMore,
  }
}
