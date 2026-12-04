import { Monitor, Volume2, VolumeX } from '../../../shared/icons/Icons'
import { useDesktopPreferences } from '../../../shared/hooks/useDesktopPreferences'

interface DesktopPreferencesModalProps {
  isOpen: boolean
  onClose: () => void
}

interface PreferenceToggleProps {
  title: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
}

function PreferenceToggle({
  title,
  description,
  checked,
  onChange
}: PreferenceToggleProps): React.JSX.Element {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 border-b border-[#E5E5E5] py-3 last:border-b-0">
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-[#1B1B1B]">{title}</span>
        <span className="mt-0.5 block text-[11px] leading-relaxed text-[#717783]">
          {description}
        </span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[#0067C0]"
      />
    </label>
  )
}

export function DesktopPreferencesModal({
  isOpen,
  onClose
}: DesktopPreferencesModalProps): React.JSX.Element | null {
  const { preferences, updatePreferences } = useDesktopPreferences()
  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="desktop-preferences-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="w-full max-w-xl overflow-hidden rounded-md border border-[#D1D1D1] bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-[#E5E5E5] px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded bg-[#0067C0]/10 text-[#0067C0]">
              <Monitor size={18} />
            </span>
            <div>
              <h2 id="desktop-preferences-title" className="text-sm font-bold text-[#1B1B1B]">
                Preferencias del escritorio
              </h2>
              <p className="text-[11px] text-[#717783]">Se guardan en esta instalación</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-xs font-semibold text-[#5C5C5C] hover:bg-[#F3F3F3]"
          >
            Listo
          </button>
        </header>

        <div className="max-h-[75vh] space-y-5 overflow-y-auto p-5">
          <section>
            <h3 className="text-[11px] font-bold uppercase tracking-wide text-[#5C5C5C]">Sonido</h3>
            <div className="mt-1 flex items-center gap-2 rounded border border-[#E5E5E5] bg-[#F9F9F9] px-3">
              {preferences.soundOnProductAdded ? (
                <Volume2 size={16} className="shrink-0 text-[#0067C0]" />
              ) : (
                <VolumeX size={16} className="shrink-0 text-[#717783]" />
              )}
              <PreferenceToggle
                title="Sonido al agregar producto"
                description="Reproduce un tono discreto al añadir un artículo al carrito del POS."
                checked={preferences.soundOnProductAdded}
                onChange={(checked) => updatePreferences({ soundOnProductAdded: checked })}
              />
            </div>
          </section>

          <section>
            <h3 className="text-[11px] font-bold uppercase tracking-wide text-[#5C5C5C]">
              Notificaciones dentro de NovusPOS
            </h3>
            <div className="mt-1 divide-y-0 rounded border border-[#E5E5E5] bg-[#F9F9F9] px-3">
              <PreferenceToggle
                title="Alertas de stock mínimo"
                description="Avisar cuando el stock efectivo llegue al mínimo configurado. Se generan solo en la Caja Maestra."
                checked={preferences.lowStockNotificationsEnabled}
                onChange={(checked) => updatePreferences({ lowStockNotificationsEnabled: checked })}
              />
              <PreferenceToggle
                title="Avisos del superadministrador"
                description="Recibir en la bandeja los avisos enviados a esta cuenta desde el panel web."
                checked={preferences.superadminNotificationsEnabled}
                onChange={(checked) =>
                  updatePreferences({ superadminNotificationsEnabled: checked })
                }
              />
            </div>
            <p className="mt-2 text-[10px] text-[#717783]">
              La bandeja es visible solo para usuarios locales con rol Administrador. No se muestran
              notificaciones nativas de Windows.
            </p>
          </section>
        </div>
      </section>
    </div>
  )
}
