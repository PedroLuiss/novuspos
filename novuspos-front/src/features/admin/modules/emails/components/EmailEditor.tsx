import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { TextField } from '@/shared/ui/FormFields'
import { MS } from '@/shared/ui/MS'
import { adminPrimaryButton, adminSecondaryButton } from '@/features/admin/core/lib/adminStyles'
import { htmlToText, isValidEmailUrl } from '../lib/emailHtml'
import { EMAIL_TEMPLATES, EMAIL_VARIABLES, type EmailTemplatePreset } from '../constants'
import { AdminModal } from '@/features/admin/core/ui/AdminUi'

interface Props {
  id: string
  value: string
  onChange: (html: string) => void
  onSelectTemplate?: (template: EmailTemplatePreset) => void
  error?: string
}

type Dialog = 'link' | 'image' | 'templates' | null

const toolButton =
  'h-8 px-2.5 rounded-md text-on-surface-variant flex items-center gap-1.5 transition hover:bg-surface-container-high hover:text-primary text-xs font-medium cursor-pointer border border-transparent hover:border-outline-variant/40 active:scale-95'

const keepEditorFocus = (event: MouseEvent<HTMLButtonElement>) => event.preventDefault()

const getEditor = (id: string) => document.getElementById(id) as HTMLDivElement | null

export function EmailEditor({ id, value, onChange, onSelectTemplate, error }: Props) {
  const savedRangeRef = useRef<Range | null>(null)
  const [dialog, setDialog] = useState<Dialog>(null)
  const [url, setUrl] = useState('')
  const [dialogError, setDialogError] = useState<string | null>(null)

  useEffect(() => {
    const node = getEditor(id)
    if (node && node.innerHTML !== value) node.innerHTML = value
  }, [id, value])

  const emit = () => onChange(getEditor(id)?.innerHTML ?? '')

  const run = (command: string, commandValue?: string) => {
    getEditor(id)?.focus()
    document.execCommand(command, false, commandValue)
    emit()
  }

  const insertVariable = (variableTag: string) => {
    getEditor(id)?.focus()
    document.execCommand('insertText', false, variableTag)
    emit()
  }

  const openDialog = (next: Exclude<Dialog, null>) => {
    const selection = window.getSelection()
    savedRangeRef.current = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null
    setUrl('')
    setDialogError(null)
    setDialog(next)
  }

  const restoreSelection = () => {
    const selection = window.getSelection()
    getEditor(id)?.focus()
    if (!savedRangeRef.current || !selection) return
    selection.removeAllRanges()
    selection.addRange(savedRangeRef.current)
  }

  const insertDialog = () => {
    if (!dialog) return
    if (!isValidEmailUrl(url, dialog === 'image')) {
      setDialogError(
        dialog === 'image'
          ? 'Escribe una URL de imagen válida (https://…).'
          : 'Escribe un enlace válido (https://… o correo@ejemplo.com).'
      )
      return
    }

    restoreSelection()
    if (dialog === 'link') {
      const label = savedRangeRef.current?.toString().trim() || url.trim()
      const anchor = document.createElement('a')
      anchor.href = url.trim()
      anchor.target = '_blank'
      anchor.rel = 'noopener noreferrer'
      anchor.textContent = label
      document.execCommand('insertHTML', false, anchor.outerHTML)
    } else {
      const image = document.createElement('img')
      image.src = url.trim()
      image.alt = 'Imagen del correo'
      image.style.setProperty('max-width', '100%')
      image.style.setProperty('height', 'auto')
      image.style.setProperty('border-radius', '8px')
      document.execCommand('insertHTML', false, image.outerHTML)
    }
    emit()
    setDialog(null)
  }

  const handleApplyTemplate = (tpl: EmailTemplatePreset) => {
    if (onSelectTemplate) {
      onSelectTemplate(tpl)
    } else {
      run('insertHTML', tpl.html)
    }
    setDialog(null)
  }

  const textContent = htmlToText(value)
  const wordCount = textContent ? textContent.trim().split(/\s+/).length : 0
  const charCount = textContent.length

  return (
    <div className="flex flex-col gap-2">
      {/* Dynamic Variables Bar */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-surface-container-low px-2.5 py-1.5 border border-outline-variant/40">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant flex items-center gap-1">
          <MS name="data_object" className="text-[14px] text-primary" /> Variables dinámicas:
        </span>
        {EMAIL_VARIABLES.map((v) => (
          <button
            key={v.tag}
            type="button"
            title={`Inserta ${v.label} (Ej: ${v.example})`}
            onClick={() => insertVariable(v.tag)}
            className="inline-flex items-center gap-1 rounded bg-surface-container-highest/70 hover:bg-primary/10 hover:text-primary px-2 py-0.5 text-[11px] font-mono text-on-surface transition border border-outline-variant/30 active:scale-95 cursor-pointer"
          >
            <span>{v.tag}</span>
          </button>
        ))}
      </div>

      {/* Editor Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-1 rounded-t-xl border border-outline-variant/70 bg-surface-container px-2 py-1.5">
        <div className="flex flex-wrap items-center gap-0.5">
          <button
            type="button"
            title="Título Principal (H2)"
            aria-label="Título Principal"
            onClick={() => run('formatBlock', '<h2>')}
            onMouseDown={keepEditorFocus}
            className={toolButton}
          >
            <MS name="title" className="text-[18px]" />
            <span className="hidden sm:inline">H2</span>
          </button>
          <button
            type="button"
            title="Subtítulo (H3)"
            aria-label="Subtítulo"
            onClick={() => run('formatBlock', '<h3>')}
            onMouseDown={keepEditorFocus}
            className={toolButton}
          >
            <MS name="subtitles" className="text-[18px]" />
            <span className="hidden sm:inline">H3</span>
          </button>

          <span className="mx-1 h-4 w-[1px] bg-outline-variant/60" />

          <button
            type="button"
            title="Negrita"
            aria-label="Negrita"
            onClick={() => run('bold')}
            onMouseDown={keepEditorFocus}
            className={toolButton}
          >
            <MS name="format_bold" className="text-[18px]" />
          </button>
          <button
            type="button"
            title="Cursiva"
            aria-label="Cursiva"
            onClick={() => run('italic')}
            onMouseDown={keepEditorFocus}
            className={toolButton}
          >
            <MS name="format_italic" className="text-[18px]" />
          </button>
          <button
            type="button"
            title="Subrayado"
            aria-label="Subrayado"
            onClick={() => run('underline')}
            onMouseDown={keepEditorFocus}
            className={toolButton}
          >
            <MS name="format_underlined" className="text-[18px]" />
          </button>

          <span className="mx-1 h-4 w-[1px] bg-outline-variant/60" />

          <button
            type="button"
            title="Lista con viñetas"
            aria-label="Lista con viñetas"
            onClick={() => run('insertUnorderedList')}
            onMouseDown={keepEditorFocus}
            className={toolButton}
          >
            <MS name="format_list_bulleted" className="text-[18px]" />
          </button>
          <button
            type="button"
            title="Lista numerada"
            aria-label="Lista numerada"
            onClick={() => run('insertOrderedList')}
            onMouseDown={keepEditorFocus}
            className={toolButton}
          >
            <MS name="format_list_numbered" className="text-[18px]" />
          </button>
          <button
            type="button"
            title="Cita destacada"
            aria-label="Cita destacada"
            onClick={() => run('formatBlock', '<blockquote>')}
            onMouseDown={keepEditorFocus}
            className={toolButton}
          >
            <MS name="format_quote" className="text-[18px]" />
          </button>

          <span className="mx-1 h-4 w-[1px] bg-outline-variant/60" />

          <button
            type="button"
            title="Insertar enlace"
            aria-label="Insertar enlace"
            onClick={() => openDialog('link')}
            onMouseDown={keepEditorFocus}
            className={toolButton}
          >
            <MS name="link" className="text-[18px]" />
          </button>
          <button
            type="button"
            title="Insertar imagen"
            aria-label="Insertar imagen"
            onClick={() => openDialog('image')}
            onMouseDown={keepEditorFocus}
            className={toolButton}
          >
            <MS name="image" className="text-[18px]" />
          </button>

          <button
            type="button"
            title="Limpiar formato"
            aria-label="Limpiar formato"
            onClick={() => run('removeFormat')}
            onMouseDown={keepEditorFocus}
            className={toolButton}
          >
            <MS name="format_clear" className="text-[18px]" />
          </button>
        </div>

        {/* Templates Launcher */}
        <button
          type="button"
          onClick={() => setDialog('templates')}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary px-2.5 py-1 text-xs font-semibold transition active:scale-95 cursor-pointer border border-primary/20"
        >
          <MS name="auto_fix_high" className="text-[16px]" />
          <span>Plantillas listas</span>
        </button>
      </div>

      {/* Editor Content Area */}
      <div className="relative">
        {!textContent && (
          <span className="pointer-events-none absolute left-3 top-3 font-body-md text-body-md text-outline">
            Redacta aquí tu comunicado para los usuarios…
          </span>
        )}
        <div
          id={id}
          role="textbox"
          aria-label="Mensaje del correo"
          aria-multiline="true"
          contentEditable
          suppressContentEditableWarning
          onInput={emit}
          onBlur={emit}
          className="min-h-[280px] max-h-[500px] overflow-y-auto w-full rounded-b-xl border border-outline-variant/70 bg-surface-container-lowest p-3 font-body-md text-body-md leading-relaxed text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 [&_a]:text-primary [&_a]:underline [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-on-surface [&_h2]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-on-surface [&_h3]:mb-1.5 [&_img]:my-2 [&_img]:max-w-full [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_blockquote]:border-l-4 [&_blockquote]:border-primary [&_blockquote]:bg-primary/5 [&_blockquote]:py-1.5 [&_blockquote]:px-3 [&_blockquote]:my-3 [&_blockquote]:rounded-r-md [&_blockquote]:italic"
        />
      </div>

      {/* Bottom Counter Bar */}
      <div className="flex items-center justify-between px-1 text-[11px] text-on-surface-variant font-mono">
        <span>{wordCount} palabras &bull; {charCount} caracteres</span>
        <span className="text-outline">Compatible con Gmail, Outlook y móviles</span>
      </div>

      {error && <span className="px-1 font-body-sm text-body-sm text-error">{error}</span>}

      {/* Link / Image Modal */}
      {(dialog === 'link' || dialog === 'image') && (
        <AdminModal
          title={dialog === 'link' ? 'Insertar enlace' : 'Insertar imagen'}
          subtitle={
            dialog === 'link'
              ? 'El texto seleccionado se convertirá en un enlace cliqueable.'
              : 'Pega la URL de una imagen pública (ej: logotipo, captura).'
          }
          onClose={() => setDialog(null)}
          footer={
            <>
              <button type="button" onClick={() => setDialog(null)} className={adminSecondaryButton}>
                Cancelar
              </button>
              <button type="button" onClick={insertDialog} className={adminPrimaryButton}>
                {dialog === 'link' ? 'Insertar enlace' : 'Insertar imagen'}
              </button>
            </>
          }
        >
          <TextField
            id={dialog === 'link' ? 'admin-email-link-url' : 'admin-email-image-url'}
            label={dialog === 'link' ? 'Enlace web o correo' : 'URL de la imagen (HTTPS)'}
            icon={dialog === 'link' ? 'link' : 'image'}
            placeholder={dialog === 'link' ? 'https://novuspos.com/soporte' : 'https://…/logo.png'}
            value={url}
            onChange={(next) => {
              setUrl(next)
              setDialogError(null)
            }}
            error={dialogError ?? undefined}
          />
        </AdminModal>
      )}

      {/* Templates Selector Modal */}
      {dialog === 'templates' && (
        <AdminModal
          title="Plantillas empresariales predefinidas"
          subtitle="Selecciona una estructura lista para redactar rápidamente tu comunicado."
          onClose={() => setDialog(null)}
          footer={
            <button type="button" onClick={() => setDialog(null)} className={adminSecondaryButton}>
              Cerrar
            </button>
          }
        >
          <div className="grid grid-cols-1 gap-2.5 max-h-[60vh] overflow-y-auto pr-1">
            {EMAIL_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                onClick={() => handleApplyTemplate(tpl)}
                className="flex items-start gap-3 p-3 rounded-xl border border-outline-variant/60 bg-surface hover:bg-surface-container-high transition cursor-pointer hover:border-primary/50 group"
              >
                <span className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-on-primary transition">
                  <MS name={tpl.icon} className="text-[20px]" />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-on-surface group-hover:text-primary transition">
                      {tpl.name}
                    </span>
                    <span className="text-xs text-primary font-medium flex items-center gap-0.5">
                      Usar <MS name="arrow_forward" className="text-[14px]" />
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-0.5">{tpl.description}</p>
                  <p className="text-[11px] text-outline truncate mt-1 font-mono">
                    Asunto: {tpl.defaultSubject}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </AdminModal>
      )}
    </div>
  )
}
