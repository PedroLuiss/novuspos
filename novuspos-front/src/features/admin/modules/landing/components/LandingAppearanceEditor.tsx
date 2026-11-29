import { LANDING_DEFAULTS } from '@/shared/services/landing/defaults'
import { themeToStyle } from '@/shared/services/landing/landingPreview'
import type { LandingTheme } from '@/shared/services/landing/types'
import { FieldGroup, LandingField } from './LandingField'
import { MS } from '@/shared/ui/MS'

const colorFields: { key: keyof LandingTheme; label: string; hint: string }[] = [
  { key: 'primary', label: 'Color primario (CTA y destacados)', hint: 'Botones principales, enlaces y acentos visuales.' },
  { key: 'primaryContainer', label: 'Contenedor primario', hint: 'Toque complementario del tono de marca.' },
  { key: 'secondary', label: 'Color de apoyo (Éxito y beneficios)', hint: 'Iconos de ventajas, checks de planes y badges de garantía.' },
  { key: 'surface', label: 'Fondo del sitio', hint: 'Color base de fondo de toda la landing.' },
  { key: 'onSurface', label: 'Color de texto', hint: 'Color del texto y títulos sobre el fondo.' },
]

const PALETTE_PRESETS: { name: string; icon: string; theme: LandingTheme }[] = [
  {
    name: 'Azul NovusPOS (Oficial)',
    icon: 'verified',
    theme: {
      primary: '#003ec7',
      primaryContainer: '#0067c0',
      secondary: '#107c41',
      surface: '#f9f9fb',
      onSurface: '#1b1b1f',
    },
  },
  {
    name: 'Esmeralda Fintech',
    icon: 'eco',
    theme: {
      primary: '#047857',
      primaryContainer: '#059669',
      secondary: '#0284c7',
      surface: '#f8fafc',
      onSurface: '#0f172a',
    },
  },
  {
    name: 'Índigo Moderno',
    icon: 'auto_awesome',
    theme: {
      primary: '#4338ca',
      primaryContainer: '#6366f1',
      secondary: '#0d9488',
      surface: '#fafaf9',
      onSurface: '#18181b',
    },
  },
  {
    name: 'Azul Real & Grafito',
    icon: 'diamond',
    theme: {
      primary: '#1d4ed8',
      primaryContainer: '#2563eb',
      secondary: '#ea580c',
      surface: '#f8fafc',
      onSurface: '#0f172a',
    },
  },
]

export function LandingAppearanceEditor({
  theme,
  onChange,
}: {
  theme: LandingTheme
  onChange: (changes: Partial<LandingTheme>) => void
}) {
  return (
    <div className="flex flex-col gap-4">
      {/* Preset Palettes */}
      <FieldGroup
        title="Paletas predefinidas recomendadas"
        description="Aplica combinaciones corporativas de alto contraste con un solo clic."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {PALETTE_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => onChange(preset.theme)}
              className="flex items-center justify-between p-2.5 rounded-xl border border-outline-variant/50 bg-surface-container-lowest hover:bg-surface-container transition cursor-pointer hover:border-primary/50 text-left group"
            >
              <div className="flex items-center gap-2 min-w-0">
                <MS name={preset.icon} className="text-[17px] text-primary" />
                <span className="text-xs font-semibold text-on-surface group-hover:text-primary transition truncate">
                  {preset.name}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0 ml-2">
                <span
                  className="w-4 h-4 rounded-full border border-black/10 shadow-2xs"
                  style={{ backgroundColor: preset.theme.primary }}
                />
                <span
                  className="w-4 h-4 rounded-full border border-black/10 shadow-2xs"
                  style={{ backgroundColor: preset.theme.secondary }}
                />
                <span
                  className="w-4 h-4 rounded-full border border-black/10 shadow-2xs"
                  style={{ backgroundColor: preset.theme.surface }}
                />
              </div>
            </button>
          ))}
        </div>
      </FieldGroup>

      {/* Custom Color Controls */}
      <FieldGroup
        title="Ajuste manual de colores"
        description="Selecciona un color visualmente o introduce el código hexadecimal (#HEX)."
      >
        <div className="flex flex-col gap-3">
          {colorFields.map((field) => (
            <div key={field.key} className="flex items-end gap-2.5 p-2 rounded-xl bg-surface-container-low/50 border border-outline-variant/30">
              <div className="flex flex-col items-center gap-1">
                <input
                  type="color"
                  aria-label={`Selector de ${field.label.toLowerCase()}`}
                  value={/^#[0-9a-f]{6}$/i.test(theme[field.key]) ? theme[field.key] : '#000000'}
                  onChange={(event) => onChange({ [field.key]: event.target.value })}
                  className="h-9 w-11 shrink-0 cursor-pointer rounded-lg border border-outline-variant/60 bg-transparent p-0.5 shadow-2xs"
                />
              </div>
              <div className="min-w-0 flex-1">
                <LandingField
                  label={field.label}
                  value={theme[field.key]}
                  hint={field.hint}
                  onChange={(value) => onChange({ [field.key]: value.trim() })}
                />
              </div>
            </div>
          ))}
        </div>
      </FieldGroup>

      {/* Button & Accent Preview */}
      <FieldGroup title="Muestra visual de componentes" description="Comprueba el contraste entre texto, botones y fondo.">
        <div className="rounded-xl p-4 border border-outline-variant/50 shadow-inner" style={themeToStyle(theme)}>
          <span className="text-xs font-semibold" style={{ color: theme.onSurface }}>
            Texto sobre el fondo elegido ({theme.surface})
          </span>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span
              className="rounded-lg px-3 py-1.5 text-xs font-bold shadow-sm"
              style={{ backgroundColor: theme.primary, color: '#ffffff' }}
            >
              Descargar para Windows
            </span>
            <span className="text-xs font-bold" style={{ color: theme.secondary }}>
              ✓ Beneficio destacado
            </span>
          </div>
        </div>
      </FieldGroup>

      {/* Restore Button */}
      <div className="flex justify-start">
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant/60 bg-surface px-3 py-1.5 text-xs font-semibold text-on-surface-variant hover:text-primary hover:bg-surface-container transition cursor-pointer"
          onClick={() => onChange({ ...LANDING_DEFAULTS.theme })}
        >
          <MS name="restart_alt" className="text-[16px]" />
          <span>Restaurar paleta original</span>
        </button>
      </div>
    </div>
  )
}
