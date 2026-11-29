import { useState, type FormEvent } from 'react'
import { SelectField, TextField } from '@/shared/ui/FormFields'
import { MS } from '@/shared/ui/MS'
import { adminPrimaryButton, adminSecondaryButton } from '@/features/admin/core/lib/adminStyles'
import { htmlToText, sanitizeEmailHtml } from '../lib/emailHtml'
import type { EmailDraft, EmailInput, UserOption } from '../types'
import { EmailEditor } from './EmailEditor'
import { AdminAlert, AdminBadge, AdminCard, AdminModal } from '@/features/admin/core/ui/AdminUi'
import type { EmailTemplatePreset } from '../constants'

interface Props {
  users: UserOption[]
  draft: EmailDraft
  isSubmitting: boolean
  isTesting?: boolean
  onDraftChange: (draft: EmailDraft) => void
  onSubmit: (input: EmailInput) => Promise<boolean>
  onSendTest?: (testEmail: string, subject: string, body: string) => Promise<{ success: boolean; message: string }>
  onNotice: (message: string) => void
}

export function EmailComposer({
  users,
  draft,
  isSubmitting,
  isTesting = false,
  onDraftChange,
  onSubmit,
  onSendTest,
  onNotice,
}: Props) {
  const [error, setError] = useState<string | null>(null)
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [showTestModal, setShowTestModal] = useState(false)
  const [testEmail, setTestEmail] = useState('admin@novuspos.com')
  const [directEmail, setDirectEmail] = useState('')
  const [audienceType, setAudienceType] = useState<string>('all')

  // Resolve audience label
  let audienceLabel = 'Todos los usuarios'
  if (audienceType === 'active') {
    audienceLabel = 'Usuarios con suscripción activa'
  } else if (audienceType === 'trial') {
    audienceLabel = 'Usuarios en periodo de prueba / demo'
  } else if (audienceType === 'direct') {
    audienceLabel = directEmail ? `Directo: ${directEmail}` : 'Correo directo'
  } else if (audienceType !== 'all') {
    const found = users.find((item) => item.id === audienceType)
    audienceLabel = found ? `${found.businessName} (${found.name})` : 'Usuario específico'
  }

  const changeSubject = (next: string) => {
    onDraftChange({ ...draft, subject: next })
  }

  const changeBody = (next: string) => {
    onDraftChange({ ...draft, html: next })
  }

  const handleAudienceChange = (val: string) => {
    setAudienceType(val)
    onDraftChange({ ...draft, audience: val })
  }

  const handleTemplateSelected = (tpl: EmailTemplatePreset) => {
    onDraftChange({
      ...draft,
      subject: draft.subject ? draft.subject : tpl.defaultSubject,
      html: tpl.html,
    })
    onNotice(`Plantilla "${tpl.name}" aplicada al redactor.`)
  }

  const reset = () => {
    onDraftChange({ subject: '', html: '', audience: 'all' })
    setAudienceType('all')
    setDirectEmail('')
  }

  const handleOpenConfirm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!draft.subject.trim()) {
      setError('Por favor escribe el asunto del correo.')
      return
    }
    if (!htmlToText(draft.html)) {
      setError('Por favor escribe el contenido del mensaje antes de enviar.')
      return
    }
    if (audienceType === 'direct' && !directEmail.trim()) {
      setError('Escribe el correo electrónico del destinatario directo.')
      return
    }
    setError(null)
    setShowConfirmModal(true)
  }

  const executeSend = async () => {
    setShowConfirmModal(false)
    const body = sanitizeEmailHtml(draft.html)
    const ok = await onSubmit({
      subject: draft.subject.trim(),
      body,
      bodyText: htmlToText(body),
      audience: audienceType,
      audienceLabel,
      directEmail: audienceType === 'direct' ? directEmail.trim() : undefined,
    })

    if (ok) {
      setError(null)
      reset()
      onNotice('Comunicado enviado exitosamente a los destinatarios.')
    }
  }

  const executeSendTest = async () => {
    if (!testEmail.trim() || !testEmail.includes('@')) {
      setError('Ingresa una dirección de correo válida para la prueba.')
      return
    }
    if (!draft.subject.trim()) {
      setError('Escribe un asunto antes de enviar la prueba.')
      return
    }
    if (!htmlToText(draft.html)) {
      setError('Escribe un mensaje antes de enviar la prueba.')
      return
    }

    if (!onSendTest) return

    const res = await onSendTest(testEmail.trim(), draft.subject.trim(), sanitizeEmailHtml(draft.html))
    if (res.success) {
      setShowTestModal(false)
      onNotice(res.message || `Correo de prueba enviado a ${testEmail}.`)
    } else {
      setError(res.message)
    }
  }

  return (
    <AdminCard
      className="lg:col-span-7 xl:col-span-8"
      icon="mail"
      title="Redactor de comunicados"
      description="Diseña y envía correos enriquecidos a tus clientes o usuarios específicos"
      action={
        <div className="flex items-center gap-1.5">
          <AdminBadge tone="info">Editor Pro</AdminBadge>
        </div>
      }
    >
      <form className="flex flex-col gap-3" onSubmit={handleOpenConfirm}>
        {error && <AdminAlert tone="error">{error}</AdminAlert>}

        {/* Destinatarios y Asunto */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Audience selection */}
          <div className="md:col-span-5">
            <SelectField
              id="admin-mail-audience"
              label="Destinatarios"
              icon="group"
              value={audienceType}
              onChange={handleAudienceChange}
              options={[
                { value: 'all', label: '👥 Todos los usuarios' },
                { value: 'active', label: '🟢 Solo suscripción activa' },
                { value: 'trial', label: '🟡 En periodo de prueba / demo' },
                { value: 'direct', label: '✉️ Correo directo manual' },
                ...users.map((item) => ({
                  value: item.id,
                  label: `👤 ${item.businessName} (${item.name})`,
                })),
              ]}
            />
          </div>

          {/* If direct email is selected */}
          {audienceType === 'direct' ? (
            <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <TextField
                id="admin-mail-direct"
                label="Correo directo"
                icon="alternate_email"
                type="email"
                value={directEmail}
                onChange={setDirectEmail}
                placeholder="cliente@empresa.com"
              />
              <TextField
                id="admin-mail-subject"
                label="Asunto"
                icon="subject"
                value={draft.subject}
                onChange={changeSubject}
                placeholder="Novedades para tu negocio"
              />
            </div>
          ) : (
            <div className="md:col-span-7">
              <TextField
                id="admin-mail-subject"
                label="Asunto del correo"
                icon="subject"
                value={draft.subject}
                onChange={changeSubject}
                placeholder="Ej: Nuevas actualizaciones y mejoras para tu punto de venta"
              />
            </div>
          )}
        </div>

        {/* Editor Body */}
        <div className="flex flex-col gap-1 rounded-xl border border-outline-variant/50 bg-surface-container-lowest p-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
            <span className="font-semibold text-xs text-on-surface flex items-center gap-1">
              <MS name="edit_note" className="text-[17px] text-primary" /> Cuerpo del mensaje
            </span>
            <span className="text-[11px] text-on-surface-variant font-mono">
              Diseño enriquecido &bull; Soporte HTML y estilos
            </span>
          </div>

          <EmailEditor
            id="admin-mail-body-editor"
            value={draft.html}
            onChange={changeBody}
            onSelectTemplate={handleTemplateSelected}
          />
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/50 pt-3">
          <div className="flex items-center gap-2 text-xs text-on-surface-variant">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>
              Destinatario: <strong className="text-on-surface">{audienceLabel}</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSubmitting || isTesting}
              onClick={() => setShowTestModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-outline-variant/60 bg-surface text-on-surface-variant hover:text-primary hover:bg-surface-container transition active:scale-95 cursor-pointer"
            >
              <MS name="send_time_extension" className="text-[16px]" />
              <span>Enviar prueba</span>
            </button>

            <button
              type="submit"
              disabled={isSubmitting || isTesting}
              className={`${adminPrimaryButton} text-xs py-1.5 px-4 shadow-sm`}
            >
              <MS name="send" className="text-[17px]" />
              <span>{isSubmitting ? 'Enviando comunicado…' : 'Enviar comunicado'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Confirmation Send Modal */}
      {showConfirmModal && (
        <AdminModal
          title="Confirmar envío de comunicado"
          subtitle="Por favor revisa los detalles antes de iniciar la transmisión."
          onClose={() => setShowConfirmModal(false)}
          footer={
            <>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setShowConfirmModal(false)}
                className={adminSecondaryButton}
              >
                Volver a editar
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={executeSend}
                className={adminPrimaryButton}
              >
                <MS name="send" className="text-[16px]" />
                {isSubmitting ? 'Transmitiendo…' : 'Confirmar y enviar'}
              </button>
            </>
          }
        >
          <div className="flex flex-col gap-3 py-1">
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 flex items-start gap-3">
              <span className="w-8 h-8 rounded-lg bg-[#0067C0] text-white flex items-center justify-center shrink-0">
                <MS name="campaign" className="text-[18px]" />
              </span>
              <div className="text-xs text-blue-950">
                <p className="font-bold text-sm mb-1">Transmisión oficial de correo</p>
                <p className="leading-relaxed">
                  Estás a punto de enviar este correo a <strong>{audienceLabel}</strong>. Cada destinatario
                  recibirá el mensaje personalizado con los datos de su cuenta.
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-outline-variant/60 bg-surface-container-low p-3 flex flex-col gap-2 text-xs">
              <div className="flex justify-between border-b border-outline-variant/40 pb-1.5">
                <span className="text-on-surface-variant font-medium">Asunto:</span>
                <span className="font-bold text-on-surface text-right">{draft.subject}</span>
              </div>
              <div className="flex justify-between border-b border-outline-variant/40 pb-1.5">
                <span className="text-on-surface-variant font-medium">Destinatarios:</span>
                <AdminBadge tone="info">{audienceLabel}</AdminBadge>
              </div>
              <div className="flex justify-between pt-0.5">
                <span className="text-on-surface-variant font-medium">Remitente:</span>
                <span className="font-mono text-outline">NovusPOS &lt;notificaciones@novuspos.com&gt;</span>
              </div>
            </div>
          </div>
        </AdminModal>
      )}

      {/* Test Email Modal */}
      {showTestModal && (
        <AdminModal
          title="Enviar correo de prueba"
          subtitle="Recibe una copia en tu bandeja de entrada personal para validar el diseño antes del envío masivo."
          onClose={() => setShowTestModal(false)}
          footer={
            <>
              <button
                type="button"
                disabled={isTesting}
                onClick={() => setShowTestModal(false)}
                className={adminSecondaryButton}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isTesting}
                onClick={executeSendTest}
                className={adminPrimaryButton}
              >
                <MS name="mark_email_read" className="text-[16px]" />
                {isTesting ? 'Enviando prueba…' : 'Enviar prueba ahora'}
              </button>
            </>
          }
        >
          <div className="flex flex-col gap-3 py-1">
            <TextField
              id="admin-test-email-address"
              label="Dirección de correo para la prueba"
              icon="mail"
              type="email"
              value={testEmail}
              onChange={setTestEmail}
              placeholder="tu-correo@gmail.com"
            />
            <p className="text-xs text-on-surface-variant leading-relaxed">
              El correo se enviará con el asunto <strong>[PRUEBA] {draft.subject || 'Sin asunto'}</strong> y
              con datos de ejemplo en las variables dinámicas para que verifiques la visualización en tu cliente de correo.
            </p>
          </div>
        </AdminModal>
      )}
    </AdminCard>
  )
}
