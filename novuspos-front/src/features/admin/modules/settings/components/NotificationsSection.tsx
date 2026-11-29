import { MS } from '@/shared/ui/MS'
import { useAdminNotificationPreferences } from '../hooks/useAdminNotificationPreferences'
import { adminPrimaryButton, adminSecondaryButton } from '@/features/admin/core/lib/adminStyles'
import { AdminAlert, AdminCard, AdminState } from '@/features/admin/core/ui/AdminUi'

/** Catálogo de acciones notificables: el super admin decide cuáles recibe. */
export function NotificationsSection() {
  const { actions, isLoading, isSaving, isDirty, saved, error, toggle, save, reset } = useAdminNotificationPreferences()

  return (
    <AdminCard
      icon="notifications_active"
      title="Notificaciones"
      description="Elige qué acciones de tus clientes te avisan en tiempo real. Los cambios se aplican al guardar."
    >
      {error && <AdminAlert>{error}</AdminAlert>}
      {saved && <AdminAlert tone="success">Preferencias guardadas. Las notificaciones se ajustaron al instante.</AdminAlert>}

      {isLoading ? (
        <AdminState label="Cargando preferencias…" loading />
      ) : actions.length === 0 ? (
        <AdminState label="Todavía no hay acciones notificables configuradas." />
      ) : (
        <div className="divide-y divide-outline-variant/30 rounded-xl border border-outline-variant/50">
          {actions.map((item) => (
            <div key={item.action} className="flex items-center gap-space-sm px-space-sm py-space-sm">
              <span className="w-10 h-10 shrink-0 rounded-xl bg-primary-fixed/60 text-primary flex items-center justify-center">
                <MS name={item.icon || 'notifications'} className="text-[20px]" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-label-md text-label-md font-semibold text-on-surface">{item.label}</p>
                <p className="font-body-sm text-body-sm text-on-surface-variant">{item.description}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={item.enabled}
                aria-label={`${item.enabled ? 'Desactivar' : 'Activar'} ${item.label}`}
                onClick={() => toggle(item.action, !item.enabled)}
                className={`relative w-12 h-7 shrink-0 rounded-full transition-colors ${
                  item.enabled ? 'bg-primary' : 'bg-surface-container-high'
                }`}
              >
                <span
                  className={`absolute top-1 w-5 h-5 rounded-full bg-surface-container-lowest shadow transition-all ${
                    item.enabled ? 'left-6' : 'left-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-space-xs border-t border-outline-variant/50 pt-space-sm">
        <span className="font-body-sm text-body-sm text-on-surface-variant">
          {isDirty ? 'Tienes cambios sin guardar.' : 'Las acciones activas avisan en la campana del panel maestro.'}
        </span>
        <div className="flex flex-wrap gap-space-xs">
          <button type="button" onClick={reset} disabled={!isDirty || isSaving} className={adminSecondaryButton}>
            Descartar cambios
          </button>
          <button type="button" onClick={() => void save()} disabled={!isDirty || isSaving} className={adminPrimaryButton}>
            <MS name="save" className="text-[18px]" /> {isSaving ? 'Guardando…' : 'Guardar notificaciones'}
          </button>
        </div>
      </div>
    </AdminCard>
  )
}
