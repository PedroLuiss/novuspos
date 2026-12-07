/** Tipos públicos del panel del super administrador. */

export type AdminSubscriptionStatus = 'active' | 'pending' | 'inactive' | 'expired' | 'cancelled'
export type AdminPaymentStatus = 'pending' | 'approved' | 'rejected'
export type AdminReportStatus = 'open' | 'resolved'
export type AdminNoticeType = 'info' | 'success' | 'warning'
export type AdminNoticeTypeFilter = AdminNoticeType | 'all'
export type NotificationPageSize = 20 | 50 | 100

/** Filtros del historial. `audience: ''` = todos; `'all'` = avisos globales; cualquier otro id = ese comercio. */
export interface NotificationQuery {
  page: number
  pageSize: NotificationPageSize
  search: string
  type: AdminNoticeTypeFilter
  audience: string
}

/** Respuesta paginada: Laravel debe filtrar y cortar en servidor, no enviar miles de filas. */
export interface NotificationPage {
  items: AdminNotification[]
  total: number
  page: number
  pageSize: NotificationPageSize
}

export type EmailPageSize = 20 | 50 | 100

/** Filtros del historial de correos. `audience: ''` = todos; `'all'` = correos globales; cualquier otro id = ese comercio. */
export interface EmailQuery {
  page: number
  pageSize: EmailPageSize
  search: string
  audience: string
}

export interface EmailStats {
  totalEmails: number
  totalRecipients: number
  lastSentAt?: string
  lastAudienceLabel?: string
}

export interface EmailPage {
  items: AdminEmail[]
  total: number
  page: number
  pageSize: EmailPageSize
  stats?: EmailStats
}

export interface AdminUser {
  id: string
  name: string
  email: string
  emailVerifiedAt?: string | null
  businessName: string
  businessType: string
  planId: string
  planName: string
  subscriptionStatus: AdminSubscriptionStatus
  /** Fechas originales del pago; se conservan al desactivar y reactivar. */
  startedAt?: string | null
  renewsAt?: string | null
  joinedAt: string
  lastPaymentAt: string | null
  openReports: number
}

export type UserStatusFilter = AdminSubscriptionStatus | 'all'
export type UserVerificationFilter = 'all' | 'verified' | 'unverified'
export type UserPageSize = 20 | 50 | 100

/** Filtros del directorio. `status: 'all'` = todos; cualquier otro = ese estado. */
export interface UserQuery {
  page: number
  pageSize: UserPageSize
  search: string
  status: UserStatusFilter
  verification: UserVerificationFilter
}

/** Conteos globales para las tarjetas, sin importar filtros ni página. */
export interface UserSummary {
  active: number
  pending: number
  inactive: number
  total: number
}

export interface UserPage {
  items: AdminUser[]
  total: number
  page: number
  pageSize: UserPageSize
  summary: UserSummary
}

/** Lista ligera para los selectores de destinatarios de avisos y correos. */
export type UserOption = Pick<AdminUser, 'id' | 'businessName' | 'name' | 'email'>

export interface AdminPayment {
  id: string
  userId: string
  userName: string
  planId: string
  planName: string
  /** Clave del catálogo de cobro configurado por el dueño. */
  method: string
  reference: string
  bank: string
  paidAt: string
  amount: number
  currency: string
  exchangeRate?: number | null
  amountBsTotal?: number | null
  status: AdminPaymentStatus
  proofUrl: string
  parts?: AdminPaymentPart[]
  reviewNote?: string
  createdAt: string
}

export interface AdminPaymentPart {
  id: string
  reference: string
  bankCode: string
  bankName: string
  bank: string
  paidAt: string
  amountBs: number
  proofName?: string | null
  proofUrl: string
}

export type PaymentStatusFilter = AdminPaymentStatus | 'all'
export type PaymentPageSize = 20 | 50 | 100

/** Filtros del historial de pagos. `status: 'all'` = todos; cualquier otro = ese estado. */
export interface PaymentQuery {
  page: number
  pageSize: PaymentPageSize
  search: string
  status: PaymentStatusFilter
}

/** Conteos globales, sin importar filtros ni página. Alimentan las tarjetas del resumen. */
export interface PaymentSummary {
  pending: number
  approved: number
  rejected: number
  total: number
}

export interface PaymentPage {
  items: AdminPayment[]
  total: number
  page: number
  pageSize: PaymentPageSize
  summary: PaymentSummary
}

export interface AdminReport {
  id: string
  userId: string
  userName: string
  subject: string
  description: string
  hasImage?: boolean
  source: 'web' | 'desktop'
  status: AdminReportStatus
  createdAt: string
}

export type ReportSourceFilter = AdminReport['source'] | 'all'
export type ReportStatusFilter = AdminReportStatus | 'all'
export type ReportPageSize = 20 | 50 | 100

/** Filtros del historial. `all` en origen o estado = sin filtro. */
export interface ReportQuery {
  page: number
  pageSize: ReportPageSize
  search: string
  source: ReportSourceFilter
  status: ReportStatusFilter
}

/** Conteos globales para las tarjetas, sin importar filtros ni página. */
export interface ReportSummary {
  total: number
  open: number
  resolved: number
  web: number
  desktop: number
}

export interface ReportPage {
  items: AdminReport[]
  total: number
  page: number
  pageSize: ReportPageSize
  summary: ReportSummary
}

export interface AdminNotification {
  id: string
  title: string
  description: string
  link: string
  linkLabel: string
  icon: string
  type: AdminNoticeType
  audience: 'all' | string
  audienceLabel: string
  createdAt: string
}

export interface AdminEmail {
  id: string
  subject: string
  /** HTML saneado, listo para enviar por correo. */
  body: string
  /** Texto plano derivado; opcional para registros antiguos del modo demo. */
  bodyText?: string
  audience: 'all' | string
  audienceLabel: string
  status?: 'sent' | 'failed' | 'partial' | string
  recipientsCount?: number
  createdAt: string
}

export interface EmailDraft {
  subject: string
  html: string
  audience: string
}

export interface AdminSettings {
  companyName: string
  contactEmail: string
  phone: string
  address: string
  loginPath: string
  trialDays: number
}

export interface AdminOverview {
  totalUsers: number
  unpaidUsers: number
  pendingPayments: number
  approvedPayments: number
  revenueUsd: number
  openReports: number
  planSales: { planName: string; count: number }[]
  recentPayments: AdminPayment[]
}

export interface AdminSession {
  email: string
  name: string
  token: string
}

export interface AdminProfile {
  name: string
  email: string
}

export interface AdminPasswordPayload {
  password: string
  passwordConfirmation: string
}

export interface UserPatch {
  name?: string
  email?: string
  businessName?: string
  businessType?: string
  password?: string
}

export interface AdminCreateUserPayload {
  name: string
  email: string
  password: string
  businessName: string
  businessType?: string
}

export interface AdminCreatePaymentPayload {
  userId: string
  planId: string
  amount?: number
  currency?: string
  method: string
  reference: string
  bank?: string
  paidAt: string
  status: 'approved' | 'pending'
  note?: string
  proofDataUrl?: string
}

/** Aviso generado automáticamente por una acción de un usuario. */
export interface AdminActivityNotification {
  id: string
  action: string
  title: string
  description: string
  link: string
  linkLabel: string
  icon: string
  type: AdminNoticeType
  actorUser: string
  createdAt: string
  isRead: boolean
  readAt: string | null
}

export interface AdminActivityQuery {
  page: number
  pageSize: NotificationPageSize
  search: string
  action: string
  status: 'all' | 'unread' | 'read'
}

export interface AdminActivityPage {
  items: AdminActivityNotification[]
  total: number
  page: number
  pageSize: NotificationPageSize
  unreadCount: number
}

/** Una acción notificable; el backend es la fuente del catálogo. */
export interface AdminNotificationAction {
  action: string
  label: string
  description: string
  icon: string
  type: AdminNoticeType
  link: string
  linkLabel: string
  enabled: boolean
}

export interface AdminNotificationPreferences {
  actions: AdminNotificationAction[]
}

/** Plantilla editable de un aviso al cliente (push y correo). */
export interface NotificationTemplate {
  key: string
  label: string
  description: string
  icon: string
  type: AdminNoticeType
  link: string
  linkLabel: string
  enabled: boolean
  pushEnabled: boolean
  pushTitle: string
  pushDescription: string
  emailEnabled: boolean
  emailSubject: string
  emailBody: string
}

export interface NotificationTemplates {
  templates: NotificationTemplate[]
}
