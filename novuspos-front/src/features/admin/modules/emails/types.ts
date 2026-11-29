import type { AdminEmail } from '@/features/admin/core/types'

export type {
  AdminEmail,
  EmailDraft,
  EmailPage,
  EmailPageSize,
  EmailQuery,
  EmailStats,
  UserOption,
} from '@/features/admin/core/types'

/** Correo listo para publicar: aún sin id ni fecha de creación. */
export type EmailInput = Omit<AdminEmail, 'id' | 'createdAt'> & {
  directEmail?: string
}
