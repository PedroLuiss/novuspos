import { useState } from 'react'
import { TextField } from '@/shared/ui/FormFields'
import { MS } from '@/shared/ui/MS'
import { useAdminSettings } from '../hooks/useAdminSettings'
import { normalizeLoginPath } from '@/features/admin/core/lib/adminSettings'
import { adminPrimaryButton } from '@/features/admin/core/lib/adminStyles'
import type { AdminSettings } from '../types'
import { SettingsSkeleton } from './SettingsSkeleton'
import { AdminAlert, AdminCard, AdminPageHeader } from '@/features/admin/core/ui/AdminUi'
import { PaymentMethodsSection } from './PaymentMethodsSection'
import { NotificationsSection } from './NotificationsSection'
import { NotificationTemplatesSection } from './NotificationTemplatesSection'
import { LOGIN_PATH_ERROR } from '../constants'
import { IS_DEMO_AUTH } from '@/shared/lib/env'

/** Datos de la empresa y ruta secreta del login maestro. */
export function SettingsPage() {
  const { settings, isLoading, isSaving, saved, error, save } = useAdminSettings()
  const [draft, setDraft] = useState<Partial<AdminSettings>>({})
  const [pathError, setPathError] = useState<string | null>(null)

  const form: AdminSettings = { ...settings, ...draft }

  const patch = <K extends keyof AdminSettings,>(key: K, value: AdminSettings[K]) =>
    setDraft((current) => ({ ...current, [key]: value }))
  const normalizedPath = normalizeLoginPath(form.loginPath) ?? settings.loginPath

  if (isLoading) return <SettingsSkeleton />

  return (
    <div className="flex flex-col gap-space-lg">
      <AdminPageHeader
        eyebrow="Configuración"
        title="Ajustes del dueño"
        description="Datos de la empresa, acceso, cobros y duración de la prueba para nuevas cuentas."
      />

      {IS_DEMO_AUTH && (
        <AdminAlert tone="warning">
          Estás en modo demostración. Estos ajustes se guardan solo en este navegador y no controlan
          el registro ni las suscripciones de Laravel. Para probar los días de prueba reales, configura
          <code className="mx-1 rounded bg-black/5 px-1">VITE_AUTH_MODE=api</code>
          y conecta la URL de la API.
        </AdminAlert>
      )}
      {error && <AdminAlert>{error}</AdminAlert>}
      {saved && <AdminAlert tone="success">Los ajustes se guardaron correctamente.</AdminAlert>}

      <form
        className="grid grid-cols-1 items-start gap-space-md lg:grid-cols-2"
        onSubmit={async (event) => {
          event.preventDefault()
          const path = normalizeLoginPath(form.loginPath)
          if (!path) {
            setPathError(LOGIN_PATH_ERROR)
            return
          }
          setPathError(null)
          const didSave = await save({ ...form, loginPath: path })
          if (didSave) setDraft({})
        }}
      >
        <AdminCard icon="business" title="Datos de la empresa" description="Información que identifica a NovusPOS">
          <div className="grid grid-cols-1 gap-space-sm sm:grid-cols-2">
            <TextField id="admin-company" label="Nombre de la empresa" icon="business" value={form.companyName} onChange={(value) => patch('companyName', value)} required />
            <TextField id="admin-contact" label="Correo de contacto" icon="mail" type="email" value={form.contactEmail} onChange={(value) => patch('contactEmail', value)} required />
            <TextField id="admin-phone" label="Teléfono" icon="call" value={form.phone} onChange={(value) => patch('phone', value)} />
            <TextField id="admin-address" label="Dirección" icon="location_on" value={form.address} onChange={(value) => patch('address', value)} />
          </div>
        </AdminCard>

        <AdminCard icon="key" title="Seguridad de acceso" description="Solo tú conoces este enlace de entrada">
          <div className="flex flex-col gap-space-sm">
            <TextField
              id="admin-login-path"
              label="Enlace de acceso maestro"
              icon="link"
              value={form.loginPath}
              onChange={(value) => patch('loginPath', value)}
              error={pathError ?? undefined}
              helper="Solo tú conoces este enlace. Ejemplo: /acceso-maestro"
              required
            />
            <div className="rounded-xl border border-primary/20 bg-primary-fixed/30 p-space-sm">
              <div className="flex items-center gap-space-xs text-on-primary-fixed">
                <MS name="shield" className="text-[18px]" />
                <span className="font-label-sm text-label-sm uppercase tracking-wider font-semibold">Enlace de acceso</span>
              </div>
              <a href={normalizedPath} className="mt-1 block break-all font-label-md text-label-md font-mono font-semibold text-primary hover:underline">
                {window.location.origin}{normalizedPath}
              </a>
              <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">
                Al guardar, el acceso anterior deja de responder y el panel te llevará al nuevo enlace.
              </p>
            </div>
          </div>
        </AdminCard>

        <AdminCard
          icon="schedule"
          title="Periodo de prueba"
          description="Esta duración se aplica solo a las cuentas nuevas."
        >
          <div className="flex flex-col gap-space-sm">
            <TextField
              id="admin-trial-days"
              label="Días de prueba gratuita"
              icon="hourglass_top"
              type="number"
              inputMode="numeric"
              min="0"
              max="3650"
              step="1"
              value={String(form.trialDays)}
              onChange={(value) => {
                const days = Number(value)
                if (Number.isInteger(days) && days >= 0 && days <= 3650) {
                  patch('trialDays', days)
                }
              }}
              required
              helper="Entre 0 y 3650 días. Con 0, el cliente debe pagar y obtener una suscripción activa antes de recibir su clave de escritorio."
            />
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Los usuarios que ya iniciaron una prueba conservan su fecha de vencimiento actual.
            </p>
          </div>
        </AdminCard>
        <div className="lg:col-span-2">
          <button type="submit" disabled={isSaving} className={adminPrimaryButton}>
            <MS name="save" className="text-[18px]" /> {isSaving ? 'Guardando…' : 'Guardar ajustes'}
          </button>
        </div>
      </form>

      <PaymentMethodsSection />

      <NotificationsSection />

      <NotificationTemplatesSection />
    </div>
  )
}
