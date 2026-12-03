import { useState } from 'react'
import { MS } from '@/shared/ui/MS'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { useLandingEditor } from '../hooks/useLandingEditor'
import { adminPrimaryButton, adminSecondaryButton } from '@/features/admin/core/lib/adminStyles'
import { LandingSkeleton } from './LandingSkeleton'
import { AdminAlert, AdminCard, AdminPageHeader } from '@/features/admin/core/ui/AdminUi'
import { LandingAppearanceEditor } from './LandingAppearanceEditor'
import { LandingContentEditor } from './LandingContentEditor'
import { LandingDownloadEditor } from './LandingDownloadEditor'
import { LandingLogosEditor } from './LandingLogosEditor'
import { LandingPreview } from './LandingPreview'
import { LandingScreenshotsEditor } from './LandingScreenshotsEditor'
import { LandingSectionsEditor } from './LandingSectionsEditor'
import { LANDING_EDITOR_TABS } from '../constants'
import type { EditorTab } from '../types'

export function LandingBuilderPage() {
  const editor = useLandingEditor()
  const [tab, setTab] = useState<EditorTab>('content')
  const [pendingRestore, setPendingRestore] = useState(false)

  const restore = () => {
    editor.restoreDefaults()
    setPendingRestore(false)
  }

  if (editor.isLoading) return <LandingSkeleton />

  if (editor.loadError) {
    return (
      <div className="flex flex-col gap-5">
        <AdminPageHeader
          eyebrow="Sitio Web Público"
          title="Constructor de la Landing Page"
          description="La configuración publicada no está disponible en este momento."
        />
        <AdminAlert tone="error">{editor.error}</AdminAlert>
        <button type="button" onClick={() => void editor.retryLoad()} className={adminSecondaryButton}>
          <MS name="refresh" className="text-[16px]" />
          Reintentar carga
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        eyebrow="Sitio Web Público"
        title="Constructor de la Landing Page"
        description="Personaliza los textos, los colores de marca, las secciones visibles, las capturas del sistema y el instalador oficial. Cada cambio se refleja en tiempo real en la vista previa."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/?preview=1"
              target="_blank"
              rel="noreferrer"
              className={adminSecondaryButton}
              title="Abrir la landing en pestaña completa"
            >
              <MS name="open_in_new" className="text-[17px]" />
              <span className="hidden sm:inline">Ver sitio web</span>
            </a>

            <button
              type="button"
              onClick={() => void editor.save()}
              disabled={!editor.isDirty || editor.isSaving}
              className={`${adminPrimaryButton} ${
                editor.isDirty ? 'animate-pulse ring-2 ring-primary/30' : ''
              }`}
            >
              <MS name={editor.isSaving ? 'sync' : 'publish'} className={`text-[18px] ${editor.isSaving ? 'animate-spin' : ''}`} />
              <span>{editor.isSaving ? 'Publicando cambios…' : 'Publicar cambios'}</span>
            </button>
          </div>
        }
      />

      {editor.error && <AdminAlert tone="error">{editor.error}</AdminAlert>}
      {editor.saved && (
        <AdminAlert tone="success">
          Landing publicada con éxito. Los visitantes ya están viendo la versión actualizada en vivo.
        </AdminAlert>
      )}
      {editor.isDirty && !editor.saved && (
        <div className="flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-900 shadow-2xs">
          <div className="flex items-center gap-2">
            <MS name="edit_note" className="text-[18px] text-amber-700" />
            <span className="font-semibold">
              Tienes modificaciones pendientes sin publicar. La vista previa de la derecha ya los simula.
            </span>
          </div>
          <button
            type="button"
            onClick={() => void editor.save()}
            disabled={editor.isSaving}
            className="font-bold underline text-amber-950 hover:text-black cursor-pointer"
          >
            Publicar ahora
          </button>
        </div>
      )}

      {/* Main 2-Column Studio Grid: Editor Left, Live Preview Right */}
      <div className="grid items-start grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Studio Editor Panel (5 cols) */}
        <AdminCard
          className="xl:col-span-5 2xl:col-span-5 flex flex-col gap-3"
          icon="tune"
          title="Panel de personalización"
          description="Selecciona la pestaña a editar y realiza tus ajustes"
          action={
            editor.isDirty ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-[11px] font-bold font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse" />
                Borrador activo
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[11px] font-bold font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                Al día
              </span>
            )
          }
        >
          {/* Navigation Tabs Bar */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-surface-container-low p-1 sm:grid-cols-6 border border-outline-variant/40">
            {LANDING_EDITOR_TABS.map((item) => {
              const active = tab === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  aria-pressed={active}
                  className={`flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-surface text-primary shadow-2xs border border-outline-variant/40'
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                  }`}
                >
                  <MS name={item.icon} className="text-[18px]" />
                  <span className="text-[11px] truncate max-w-full">{item.label}</span>
                </button>
              )
            })}
          </div>

          {/* Active Tab Scrollable Content */}
          <div className="max-h-[calc(100vh-320px)] min-h-[500px] overflow-y-auto pr-1 py-1">
            {tab === 'content' ? (
              <LandingContentEditor copy={editor.draft.copy} patch={editor.patch} />
            ) : tab === 'sections' ? (
              <LandingSectionsEditor
                sections={editor.draft.sections}
                onChange={editor.setSections}
                onToggle={editor.toggleSection}
                onMove={editor.moveSection}
              />
            ) : tab === 'appearance' ? (
              <LandingAppearanceEditor theme={editor.draft.theme} onChange={editor.setTheme} />
            ) : tab === 'screenshots' ? (
              <LandingScreenshotsEditor
                screenshots={editor.draft.screenshots}
                onChange={editor.setScreenshots}
              />
            ) : tab === 'logos' ? (
              <LandingLogosEditor logos={editor.draft.logos} onChange={editor.setLogos} />
            ) : (
              <LandingDownloadEditor
                download={editor.draft.download}
                isUploading={editor.isUploadingDownload}
                uploadProgress={editor.downloadProgress}
                onUpload={editor.uploadDownload}
                onDelete={editor.deleteDownload}
                onDownload={editor.downloadInstaller}
              />
            )}
          </div>

          {/* Editor Footer Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/50 pt-3">
            <button
              type="button"
              className={adminSecondaryButton}
              onClick={editor.reset}
              disabled={!editor.isDirty || editor.isSaving}
            >
              <MS name="undo" className="text-[16px]" /> Descartar cambios
            </button>

            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-on-surface-variant hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
              onClick={() => setPendingRestore(true)}
              disabled={editor.isSaving}
            >
              <MS name="restart_alt" className="text-[16px]" /> Restaurar valores de fábrica
            </button>
          </div>
        </AdminCard>

        {/* Right Studio Live Preview Panel (7 cols) */}
        <div className="xl:col-span-7 2xl:col-span-7 sticky top-4">
          <AdminCard
            icon="visibility"
            title="Vista previa interactiva"
            description="Visualiza los cambios antes de publicarlos. Puedes probar la vista en computadora, tablet o móvil."
            action={
              <span className="text-[11px] font-mono font-semibold text-outline">
                Ruta: /?preview=1
              </span>
            }
          >
            <LandingPreview config={editor.draft} />
          </AdminCard>
        </div>
      </div>

      {/* Confirmation Dialog for Restoring Defaults */}
      {pendingRestore && (
        <ConfirmDialog
          title="¿Restaurar la landing original de fábrica?"
          message="Esta acción reestablecerá los textos, los colores originales, el orden de secciones, las capturas de demostración y los logos iniciales de NovusPOS. Deberás presionar 'Publicar' para confirmarlo."
          confirmLabel="Sí, restaurar original"
          onConfirm={restore}
          onClose={() => setPendingRestore(false)}
        />
      )}
    </div>
  )
}
