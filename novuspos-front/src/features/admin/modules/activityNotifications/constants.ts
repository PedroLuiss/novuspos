import type { AdminActivityQuery } from '@/features/admin/core/types'

export const ACTIVITY_PAGE_SIZES: readonly AdminActivityQuery['pageSize'][] = [20, 50, 100]

export const DEFAULT_ACTIVITY_QUERY: AdminActivityQuery = {
  page: 1,
  pageSize: 20,
  search: '',
  action: '',
  status: 'all',
}

export const ACTIVITY_ACTION_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Todas las acciones' },
  { value: 'user_registered', label: 'Nuevos registros' },
  { value: 'subscription_paid', label: 'Pagos reportados' },
]

export const ACTIVITY_STATUS_OPTIONS: { value: AdminActivityQuery['status']; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'unread', label: 'Sin leer' },
  { value: 'read', label: 'Leídas' },
]
