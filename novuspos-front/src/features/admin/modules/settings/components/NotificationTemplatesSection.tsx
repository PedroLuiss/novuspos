import { useState } from 'react'
import { TextField, TextAreaField } from '@/shared/ui/FormFields'
import { MS } from '@/shared/ui/MS'
import { useNotificationTemplates } from '../hooks/useNotificationTemplates'
import type { NotificationTemplate } from '@/features/admin/core/types'
import { adminCompactButton, adminPrimaryButton, adminSecondaryButton } from '@/features/admin/core/lib/adminStyles'
import { AdminAlert, AdminBadge, AdminCard, AdminModal, AdminState } from '@/features/admin/core/ui/AdminUi'

const PLACEHOLDERS = '{name}, {planName}, {amount}, {currency}, {reference}, {renewsAt}, {reason}'

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-12 h-7 shrink-0 rounded-full transition-colors ${checked ? 'bg-primary' : 'bg-surface-container-high'}`}
    >
      <span className={`absolute top-1 w-5 h-5 rounded-full bg-surface-container-lowest shadow transition-all ${checked ? 'left-6' : 'left-1'}`} />
    </button>
  )
}

function TemplateEditor({
  template,
  onSave,
  onClose,
}: {
  template: NotificationTemplate
  onSave: (patch: Partial<NotificationTemplate>) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState<NotificationTemplate>({ ...template })
  const patch = (values: Partial<NotificationTemplate>) => setDraft((current) => ({ ...current, ...values }))

  return (
    <AdminModal
      title={`Personalizar: ${template.label}`}
      subtitle="Escribe los textos que recibirá tu cliente. Puedes usar los marcadores entre llaves."
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={adminSecondaryButton}>Cancelar</button>
          <button type="button" onClick={() => { onSave(draft); onClose() }} className={adminPrimaryButton}>
            <MS name="check" className="text-[18px]" /> Guardar plantilla
          </button>
        </>
      }
    >
      <div className="flex items-center justify-between gap-space-sm rounded-xl bg-surface-container-low px-space-sm py-space-xs">
        <span className="font-body-md text-body-md text-on-surface">Activar esta notificación</span>
        <Switch checked={draft.enabled} onChange={(enabled) => patch({ enabled })} label="Activar esta notificación" />
      </div>

      <div className="flex flex-col gap-space-sm">
        <div className="flex items-center justify-between gap-space-sm">
          <p className="font-label-md text-label-md font-semibold text-on-surface">Notificación push (campana del cliente)</p>
          <Switch checked={draft.pushEnabled} onChange={(pushEnabled) => patch({ pushEnabled })} label="Activar notificación push" />
        </div>
        <TextField id="template-push-title" label="Título" icon="title" value={draft.pushTitle} onChange={(pushTitle) => patch({ pushTitle })} disabled={!draft.enabled || !draft.pushEnabled} />
        <TextAreaField id="template-push-body" label="Mensaje" icon="notes" rows={3} value={draft.pushDescription} onChange={(pushDescription) => patch({ pushDescription })} helper={`Marcadores: ${PLACEHOLDERS}`} disabled={!draft.enabled || !draft.pushEnabled} />
      </div>

      <div className="flex flex-col gap-space-sm border-t border-outline-variant/40 pt-space-md">
        <div className="flex items-center justify-between gap-space-sm">
          <p className="font-label-md text-label-md font-semibold text-on-surface">Correo electrónico</p>
          <Switch checked={draft.emailEnabled} onChange={(emailEnabled) => patch({ emailEnabled })} label="Activar correo" />
        </div>
        <TextField id="template-email-subject" label="Asunto" icon="subject" value={draft.emailSubject} onChange={(emailSubject) => patch({ emailSubject })} disabled={!draft.enabled || !draft.emailEnabled} />
        <TextAreaField id="template-email-body" label="Cuerpo del correo" icon="mail" rows={6} value={draft.emailBody} onChange={(emailBody) => patch({ emailBody })} helper={`Marcadores: ${PLACEHOLDERS}`} disabled={!draft.enabled || !draft.emailEnabled} />
      </div>
    </AdminModal>
  )
}

/** Plantillas de aprobación y rechazo: el dueño decide canales y texto. */
export function NotificationTemplatesSection() {
  const { templates, isLoading, isSaving, isDirty, saved, error, update, save, reset } = useNotificationTemplates()
  const [editing, setEditing] = useState<NotificationTemplate | null>(null)

  return (
    <AdminCard
      icon="mail"
      title="Notificaciones de pagos"
      description="Personaliza el aviso que recibe tu cliente cuando apruebas o rechazas su pago. Push y correo se envían al instante."
    >
      {error && <AdminAlert>{error}</AdminAlert>}
      {saved && <AdminAlert tone="success">Plantillas guardadas. Los próximos avisos usarán estos textos.</AdminAlert>}

      {isLoading ? (
        <AdminState label="Cargando plantillas…" loading />
      ) : templates.length === 0 ? (
        <AdminState label="Todavía no hay plantillas configuradas." />
      ) : (
        <div className="flex flex-col gap-space-xs">
          {templates.map((template) => (
            <article key={template.key} className="flex flex-wrap items-center gap-space-sm rounded-xl border border-outline-variant/50 p-space-sm">
              <span className="w-10 h-10 shrink-0 rounded-xl bg-primary-fixed/60 text-primary flex items-center justify-center">
                <MS name={template.icon || 'notifications'} className="text-[20px]" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-space-xs">
                  <h3 className="font-label-md text-label-md font-semibold text-on-surface">{template.label}</h3>
                  <AdminBadge tone={template.enabled ? 'success' : 'neutral'}>
                    {template.enabled ? 'Activa' : 'Desactivada'}
                  </AdminBadge>
                  {template.enabled && (
                    <>
                      <AdminBadge tone={template.pushEnabled ? 'info' : 'neutral'}>Push {template.pushEnabled ? 'sí' : 'no'}</AdminBadge>
                      <AdminBadge tone={template.emailEnabled ? 'info' : 'neutral'}>Correo {template.emailEnabled ? 'sí' : 'no'}</AdminBadge>
                    </>
                  )}
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant">{template.description}</p>
              </div>
              <button type="button" onClick={() => setEditing(template)} className={adminCompactButton}>
                <MS name="edit" className="text-[15px]" /> Personalizar
              </button>
            </article>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-space-xs border-t border-outline-variant/50 pt-space-sm">
        <span className="font-body-sm text-body-sm text-on-surface-variant">
          {isDirty ? 'Tienes cambios sin guardar.' : 'Los cambios se aplican a los próximos pagos revisados.'}
        </span>
        <div className="flex flex-wrap gap-space-xs">
          <button type="button" onClick={reset} disabled={!isDirty || isSaving} className={adminSecondaryButton}>
            Descartar cambios
          </button>
          <button type="button" onClick={() => void save()} disabled={!isDirty || isSaving} className={adminPrimaryButton}>
            <MS name="save" className="text-[18px]" /> {isSaving ? 'Guardando…' : 'Guardar plantillas'}
          </button>
        </div>
      </div>

      {editing && (
        <TemplateEditor
          template={editing}
          onSave={(patch) => update(editing.key, patch)}
          onClose={() => setEditing(null)}
        />
      )}
    </AdminCard>
  )
}
