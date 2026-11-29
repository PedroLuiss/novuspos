import { useCallback, useEffect, useState } from 'react'
import { adminService } from '@/features/admin/core/services/adminService'
import type { AdminNotificationAction } from '@/features/admin/core/types'

/** Borrador de los switches con snapshot para saber si hay cambios sin guardar. */
export function useAdminNotificationPreferences() {
  const [actions, setActions] = useState<AdminNotificationAction[]>([])
  const [snapshot, setSnapshot] = useState('[]')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      const result = await adminService.getNotificationPreferences()
      const list = Array.isArray(result.actions) ? result.actions : []
      setActions(list)
      setSnapshot(JSON.stringify(list))
    } catch {
      setError('No pudimos cargar tus preferencias de notificaciones.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const toggle = useCallback((action: string, enabled: boolean) => {
    setError(null)
    setSaved(false)
    setActions((current) => current.map((item) => (item.action === action ? { ...item, enabled } : item)))
  }, [])

  const save = useCallback(async () => {
    setIsSaving(true)
    setError(null)
    setSaved(false)
    try {
      const result = await adminService.saveNotificationPreferences({ actions })
      setActions(result.actions)
      setSnapshot(JSON.stringify(result.actions))
      setSaved(true)
    } catch {
      setError('No pudimos guardar tus preferencias. Inténtalo de nuevo.')
    } finally {
      setIsSaving(false)
    }
  }, [actions])

  const reset = useCallback(() => {
    setActions(JSON.parse(snapshot) as AdminNotificationAction[])
    setSaved(false)
    setError(null)
  }, [snapshot])

  const isDirty = JSON.stringify(actions) !== snapshot

  return { actions, isLoading, isSaving, isDirty, saved, error, toggle, save, reset }
}
