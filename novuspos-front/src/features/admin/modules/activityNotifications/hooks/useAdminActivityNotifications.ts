import { useCallback, useEffect, useRef, useState } from 'react'
import { adminService } from '@/features/admin/core/services/adminService'
import type { AdminActivityNotification, AdminActivityQuery } from '@/features/admin/core/types'
import { DEFAULT_ACTIVITY_QUERY } from '../constants'
import { useRealtimeAdminNotifications } from './useRealtimeAdminNotifications'

/** Bandeja completa con filtros, paginación y recarga por WebSocket. */
export function useAdminActivityNotifications() {
  const [query, setQuery] = useState<AdminActivityQuery>(DEFAULT_ACTIVITY_QUERY)
  const [items, setItems] = useState<AdminActivityNotification[]>([])
  const [total, setTotal] = useState(0)
  const [unreadCount, setUnreadCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const requestRef = useRef(0)
  const queryRef = useRef(query)

  const load = useCallback(async (nextQuery: AdminActivityQuery) => {
    const requestId = ++requestRef.current
    setIsLoading(true)
    try {
      const result = await adminService.listActivityNotifications(nextQuery)
      if (requestRef.current !== requestId) return
      setItems(result.items)
      setTotal(result.total)
      setUnreadCount(result.unreadCount ?? 0)
    } catch {
      if (requestRef.current !== requestId) return
      setItems([])
      setTotal(0)
    } finally {
      if (requestRef.current === requestId) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    queryRef.current = query
    void load(query)
  }, [load, query])

  const onRealtime = useCallback(() => {
    void load(queryRef.current)
  }, [load])

  useRealtimeAdminNotifications(onRealtime)

  const updateQuery = useCallback((patch: Partial<AdminActivityQuery>) => {
    setQuery((current) => ({ ...current, ...patch, page: patch.page ?? 1 }))
  }, [])

  const markAllRead = useCallback(async () => {
    try {
      const result = await adminService.markAllActivityRead()
      setUnreadCount(result.unreadCount ?? 0)
      setItems((current) => current.map((item) => ({ ...item, isRead: true })))
    } catch {
      // La recarga por WebSocket corregirá el contador.
    }
  }, [])

  return {
    query,
    items,
    total,
    unreadCount,
    isLoading,
    setSearch: (search: string) => updateQuery({ search }),
    setAction: (action: string) => updateQuery({ action }),
    setStatus: (status: AdminActivityQuery['status']) => updateQuery({ status }),
    setPage: (page: number) => updateQuery({ page }),
    setPageSize: (pageSize: AdminActivityQuery['pageSize']) => updateQuery({ pageSize }),
    markAllRead,
  }
}
