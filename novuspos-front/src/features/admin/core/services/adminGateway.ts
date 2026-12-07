import type { LandingConfig, LandingDownload } from '@/shared/services/landing/types'
import type { PlanOption } from '@/shared/services/plans/types'
import type { PaymentMethodOption } from '@/shared/services/payment-methods/types'
import type {
  AdminActivityPage,
  AdminActivityQuery,
  AdminCreatePaymentPayload,
  AdminCreateUserPayload,
  AdminEmail,
  AdminNotification,
  AdminNotificationPreferences,
  AdminOverview,
  NotificationTemplates,
  AdminPasswordPayload,
  AdminProfile,
  EmailPage,
  EmailQuery,
  NotificationPage,
  NotificationQuery,
  AdminPayment,
  PaymentPage,
  PaymentQuery,
  ReportPage,
  ReportQuery,
  AdminSession,
  AdminSettings,
  AdminUser,
  UserOption,
  UserPage,
  UserPatch,
  UserQuery,
} from '../types'

/** Contrato único del super panel: demo y API cumplen la misma interfaz. */
export interface AdminGateway {
  login(email: string, password: string): Promise<AdminSession>
  getOverview(): Promise<AdminOverview>
  listPayments(query: PaymentQuery): Promise<PaymentPage>
  reviewPayment(paymentId: string, approved: boolean, note?: string): Promise<AdminPayment>
  createPayment(payload: AdminCreatePaymentPayload): Promise<AdminPayment>
  listUsers(query: UserQuery): Promise<UserPage>
  listUserOptions(params?: { withoutActiveSubscription?: boolean }): Promise<UserOption[]>
  createUser(payload: AdminCreateUserPayload): Promise<AdminUser>
  updateUser(userId: string, patch: UserPatch): Promise<AdminUser>
  deleteUser(userId: string): Promise<void>
  setSubscription(userId: string, planId: string, active: boolean): Promise<AdminUser>
  listReports(query: ReportQuery): Promise<ReportPage>
  getReportImage(reportId: string): Promise<Blob>
  listNotifications(query: NotificationQuery): Promise<NotificationPage>
  createNotification(input: Omit<AdminNotification, 'id' | 'createdAt'>): Promise<AdminNotification>
  /** Actividad de usuarios: bandeja del super admin y sus preferencias. */
  listActivityNotifications(query: AdminActivityQuery): Promise<AdminActivityPage>
  unreadActivityCount(): Promise<{ unreadCount: number }>
  markActivityRead(ids: string[]): Promise<{ marked: number; unreadCount: number }>
  markAllActivityRead(): Promise<{ marked: number; unreadCount: number }>
  getNotificationPreferences(): Promise<AdminNotificationPreferences>
  saveNotificationPreferences(preferences: AdminNotificationPreferences): Promise<AdminNotificationPreferences>
  /** Plantillas de push/correo enviadas al cliente al revisar su pago. */
  getNotificationTemplates(): Promise<NotificationTemplates>
  saveNotificationTemplates(templates: NotificationTemplates): Promise<NotificationTemplates>
  listEmails(query: EmailQuery): Promise<EmailPage>
  createEmail(input: Omit<AdminEmail, 'id' | 'createdAt'> & { directEmail?: string }): Promise<AdminEmail>
  sendTestEmail(input: { testEmail: string; subject: string; body: string }): Promise<{ success: boolean; message: string }>
  deleteEmail(id: string): Promise<void>
  getSettings(): Promise<AdminSettings>
  saveSettings(settings: AdminSettings): Promise<AdminSettings>
  /** Configuración completa de la landing (textos, colores, secciones y capturas). */
  getLanding(): Promise<LandingConfig>
  saveLanding(config: LandingConfig): Promise<LandingConfig>
  /** Sube el instalador .exe del escritorio y devuelve su metadata pública. */
  uploadLandingDownload(file: File, version?: string, onProgress?: (percent: number) => void): Promise<LandingDownload>
  /** Descarga el instalador publicado usando la sesión del super admin. */
  downloadLandingInstaller(): Promise<Blob>
  /** Elimina el instalador publicado de la landing. */
  deleteLandingDownload(): Promise<void>
  /** Catálogo completo de suscripciones, incluidas las ocultas. */
  listPlans(): Promise<PlanOption[]>
  savePlans(plans: PlanOption[]): Promise<PlanOption[]>
  /** Reemplaza el catálogo completo de cuentas y métodos que ve el usuario al pagar. */
  savePaymentMethods(methods: PaymentMethodOption[]): Promise<PaymentMethodOption[]>
  getProfile(): Promise<AdminProfile>
  updateProfile(profile: AdminProfile): Promise<AdminProfile>
  updatePassword(payload: AdminPasswordPayload): Promise<{ message: string }>
}
