import type { UserPageSize, UserStatusFilter, UserSummary, UserVerificationFilter } from './types'

export const USER_PAGE_SIZES: readonly UserPageSize[] = [20, 50, 100]

export const USER_STATUS_OPTIONS: readonly { value: UserStatusFilter; label: string }[] = [
  { value: 'all', label: 'Todos los estados' },
  { value: 'active', label: 'Activas' },
  { value: 'pending', label: 'Pendientes' },
  { value: 'inactive', label: 'Desactivadas' },
  { value: 'expired', label: 'Vencidas' },
  { value: 'cancelled', label: 'Canceladas' },
]

export const USER_VERIFICATION_OPTIONS: readonly { value: UserVerificationFilter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'verified', label: 'Verificados' },
  { value: 'unverified', label: 'Pendientes de verificación' },
]

export interface UserSummaryCard {
  label: string
  key: keyof UserSummary
  icon: string
  tone: string
  bg: string
  border: string
}

export const USER_SUMMARY_CARDS: readonly UserSummaryCard[] = [
  {
    label: 'Total Comercios',
    key: 'total',
    icon: 'storefront',
    tone: 'text-primary',
    bg: 'bg-primary/10',
    border: 'border-primary/20',
  },
  {
    label: 'Suscripciones Activas',
    key: 'active',
    icon: 'verified_user',
    tone: 'text-emerald-600',
    bg: 'bg-emerald-50 dark:bg-emerald-950/30',
    border: 'border-emerald-200 dark:border-emerald-800/40',
  },
  {
    label: 'Pago en Revisión',
    key: 'pending',
    icon: 'pending_actions',
    tone: 'text-amber-600',
    bg: 'bg-amber-50 dark:bg-amber-950/30',
    border: 'border-amber-200 dark:border-amber-800/40',
  },
  {
    label: 'Sin Suscripción / Inactivas',
    key: 'inactive',
    icon: 'person_off',
    tone: 'text-rose-600',
    bg: 'bg-rose-50 dark:bg-rose-950/30',
    border: 'border-rose-200 dark:border-rose-800/40',
  },
]
