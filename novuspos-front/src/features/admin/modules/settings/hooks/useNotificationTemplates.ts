import { useCallback, useEffect, useState } from 'react'
import { adminService } from '@/features/admin/core/services/adminService'
import type { NotificationTemplate } from '@/features/admin/core/types'

/** Borrador de plantillas con snapshot: solo se envía al guardar. */
export function useNotificationTemplates() {
  const [templates, setTemplates] = useState<NotificationTemplate[]>([])
  const [snapshot, setSnapshot] = useState('[]')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      const result = await adminService.getNotificationTemplates()
      const list = Array.isArray(result.templates) ? result.templates : []
      setTemplates(list)
      setSnapshot(JSON.stringify(list))
    } catch {
      setError('No pudimos cargar las plantillas de notificaciones.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const update = useCallback((key: string, patch: Partial<NotificationTemplate>) => {
    setError(null)
    setSaved(false)
    setTemplates((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)))
  }, [])

  const save = useCallback(async () => {
    setIsSaving(true)
    setError(null)
    setSaved(false)
    try {
      const result = await adminService.saveNotificationTemplates({ templates })
      setTemplates(result.templates)
      setSnapshot(JSON.stringify(result.templates))
      setSaved(true)
    } catch {
      setError('No pudimos guardar las plantillas. Inténtalo de nuevo.')
    } finally {
      setIsSaving(false)
    }
  }, [templates])

  const reset = useCallback(() => {
    setTemplates(JSON.parse(snapshot) as NotificationTemplate[])
    setSaved(false)
    setError(null)
  }, [snapshot])

  const isDirty = JSON.stringify(templates) !== snapshot

  return { templates, isLoading, isSaving, isDirty, saved, error, update, save, reset }
}
