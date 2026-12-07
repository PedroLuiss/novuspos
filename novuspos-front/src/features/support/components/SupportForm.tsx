import { SelectField, TextAreaField, TextField } from '@/shared/ui/FormFields'
import { MS } from '@/shared/ui/MS'
import { supportTopics } from '../data/support-data'
import type { SupportDraft, SupportFieldErrors } from '../types'

interface Props {
  draft: SupportDraft
  fieldErrors: SupportFieldErrors
  formError: string | null
  isSubmitting: boolean
  onChange: <K extends keyof SupportDraft>(field: K, value: SupportDraft[K]) => void
  onSubmit: () => void
}

/** Formulario presentacional corporativo de soporte técnico. */
export function SupportForm({ draft, fieldErrors, formError, isSubmitting, onChange, onSubmit }: Props) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
      className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-6 sm:p-7 shadow-sm flex flex-col gap-5"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <MS name="support_agent" className="text-[22px]" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-on-surface">Ticket de Asistencia Técnica</h2>
          <span className="text-xs text-on-surface-variant">
            Nuestro equipo de soporte especializado revisará tu solicitud y te contactará de inmediato.
          </span>
        </div>
      </div>

      {formError && (
        <div className="p-3.5 rounded-xl bg-rose-50/90 dark:bg-rose-950/30 border border-rose-200/90 dark:border-rose-800/60 text-rose-900 dark:text-rose-100 text-xs font-medium flex items-center gap-2.5 shadow-xs" role="alert">
          <MS name="error" className="text-rose-600 dark:text-rose-400 text-[20px] shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TextField
          id="support-email"
          label="Correo de Contacto"
          icon="mail"
          type="email"
          autoComplete="email"
          placeholder="tucorreo@comercio.com"
          value={draft.email}
          onChange={(value) => onChange('email', value)}
          error={fieldErrors.email}
        />
        <SelectField
          id="support-topic"
          label="Categoría del Requerimiento"
          icon="category"
          options={[{ value: '', label: 'Selecciona una categoría' }, ...supportTopics]}
          value={draft.topic}
          onChange={(value) => onChange('topic', value as SupportDraft['topic'])}
          error={fieldErrors.topic}
        />
      </div>

      <TextField
        id="support-subject"
        label="Asunto Resumido"
        icon="subject"
        placeholder="Ej. Incidencia al sincronizar inventario o registrar venta"
        value={draft.subject}
        onChange={(value) => onChange('subject', value)}
        error={fieldErrors.subject}
        helper="Escribe un título claro que nos ayude a clasificar tu solicitud."
      />

      <div className="flex flex-col gap-1">
        <TextAreaField
          id="support-description"
          label="Descripción Detallada del Problema"
          icon="notes"
          rows={5}
          placeholder="Describe los pasos que realizaste, qué mensaje o pantalla apareció y qué resultado esperabas…"
          value={draft.description}
          onChange={(value) => onChange('description', value)}
          error={fieldErrors.description}
        />
        <div className="flex items-center justify-between text-[11px] text-on-surface-variant px-1 mt-0.5">
          <span>Mínimo 20 caracteres con el mayor detalle posible.</span>
          <span className={`font-mono ${draft.description.length < 20 ? 'text-amber-600' : 'text-emerald-600 font-semibold'}`}>
            {draft.description.length} / 1000
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="support-image" className="text-sm font-semibold text-on-surface">
          Imagen (opcional)
        </label>
        <input
          id="support-image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => onChange('image', event.currentTarget.files?.[0] ?? null)}
          aria-describedby="support-image-help"
          className="w-full rounded-xl border border-outline-variant/70 bg-surface-container-lowest px-3 py-2 text-xs text-on-surface file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-primary"
        />
        <span id="support-image-help" className="text-[11px] text-on-surface-variant">
          Adjunta una captura JPEG, PNG o WebP de hasta 5 MB.
        </span>
        {draft.image && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-surface-container-low px-3 py-2">
            <span className="truncate text-xs text-on-surface-variant">{draft.image.name}</span>
            <button
              type="button"
              onClick={() => onChange('image', null)}
              className="shrink-0 text-xs font-semibold text-primary hover:underline"
            >
              Quitar
            </button>
          </div>
        )}
        {fieldErrors.image && <span className="text-xs text-error">{fieldErrors.image}</span>}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-outline-variant/40">
        <span className="text-xs text-on-surface-variant flex items-center gap-1.5">
          <MS name="mark_email_read" className="text-[16px] text-primary" />
          Te responderemos al correo proporcionado y recibirás una copia en tu bandeja.
        </span>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-60 shadow-xs cursor-pointer shrink-0"
        >
          <MS name={isSubmitting ? 'progress_activity' : 'send'} className={`text-[18px] ${isSubmitting ? 'animate-spin' : ''}`} />
          <span>{isSubmitting ? 'Enviando reporte…' : 'Enviar ticket de soporte'}</span>
        </button>
      </div>
    </form>
  )
}
