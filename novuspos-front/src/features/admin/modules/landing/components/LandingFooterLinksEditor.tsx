import type { LandingFooterLink } from '@/shared/services/landing/types'
import { MS } from '@/shared/ui/MS'
import { adminCompactButton } from '@/features/admin/core/lib/adminStyles'
import { LandingField } from './LandingField'

export function LandingFooterLinksEditor({
  links,
  onChange,
}: {
  links: LandingFooterLink[]
  onChange: (links: LandingFooterLink[]) => void
}) {
  const update = (index: number, patch: Partial<LandingFooterLink>) => {
    onChange(links.map((link, position) => (position === index ? { ...link, ...patch } : link)))
  }

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= links.length) return
    const next = [...links]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  return (
    <div className="flex flex-col gap-space-xs">
      {links.map((link, index) => (
        <div key={`${link.label}-${index}`} className="flex flex-col gap-space-xs rounded-lg border border-outline-variant/50 bg-surface-container-lowest p-space-sm">
          <div className="flex items-center justify-between gap-space-xs">
            <span className="truncate font-label-sm text-label-sm font-bold text-primary">
              {link.label || `Enlace ${index + 1}`}
            </span>
            <div className="flex shrink-0 gap-1">
              <button type="button" aria-label="Subir enlace" className={adminCompactButton} disabled={index === 0} onClick={() => move(index, -1)}>
                <MS name="arrow_upward" className="text-[14px]" />
              </button>
              <button type="button" aria-label="Bajar enlace" className={adminCompactButton} disabled={index === links.length - 1} onClick={() => move(index, 1)}>
                <MS name="arrow_downward" className="text-[14px]" />
              </button>
              <button type="button" aria-label="Eliminar enlace" className={adminCompactButton} onClick={() => onChange(links.filter((_, position) => position !== index))}>
                <MS name="delete_outline" className="text-[14px]" />
              </button>
            </div>
          </div>
          <LandingField label="Texto del enlace" value={link.label} onChange={(label) => update(index, { label })} />
          <LandingField
            label="Destino"
            value={link.href}
            hint="Usa una sección (#precios), una ruta (/ayuda) o una URL segura (https://...)."
            onChange={(href) => update(index, { href })}
          />
        </div>
      ))}
      <button
        type="button"
        className={adminCompactButton}
        onClick={() => onChange([...links, { label: 'Nuevo enlace', href: '' }])}
      >
        <MS name="add" className="text-[15px]" /> Agregar enlace
      </button>
    </div>
  )
}
