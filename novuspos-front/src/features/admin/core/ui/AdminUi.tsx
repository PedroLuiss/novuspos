import type { ReactNode } from 'react'
import { MS } from '@/shared/ui/MS'
import { adminAvatar, adminCardPadded, adminEyebrow } from '@/features/admin/core/lib/adminStyles'

type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'error'

const badgeTones: Record<Tone, string> = {
  neutral:
    'bg-slate-100 text-slate-700 border border-slate-200/90 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700/60',
  info:
    'bg-sky-50 text-sky-700 border border-sky-200/90 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60',
  success:
    'bg-emerald-50 text-emerald-700 border border-emerald-200/90 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
  warning:
    'bg-amber-50 text-amber-700 border border-amber-200/90 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
  error:
    'bg-rose-50 text-rose-700 border border-rose-200/90 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60',
}

const badgeDots: Record<Tone, string> = {
  neutral: 'bg-slate-400',
  info: 'bg-sky-500',
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  error: 'bg-rose-500',
}

const alertStyles: Record<
  Tone,
  { container: string; iconColor: string; defaultIcon: string }
> = {
  neutral: {
    container:
      'bg-slate-50/90 dark:bg-slate-900/40 border-slate-200/90 dark:border-slate-800 text-slate-800 dark:text-slate-200',
    iconColor: 'text-slate-500 dark:text-slate-400',
    defaultIcon: 'info',
  },
  info: {
    container:
      'bg-sky-50/90 dark:bg-sky-950/30 border-sky-200/90 dark:border-sky-800/60 text-sky-900 dark:text-sky-100',
    iconColor: 'text-sky-600 dark:text-sky-400',
    defaultIcon: 'info',
  },
  success: {
    container:
      'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200/90 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-100',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    defaultIcon: 'check_circle',
  },
  warning: {
    container:
      'bg-amber-50/90 dark:bg-amber-950/30 border-amber-200/90 dark:border-amber-800/60 text-amber-900 dark:text-amber-100',
    iconColor: 'text-amber-600 dark:text-amber-400',
    defaultIcon: 'warning',
  },
  error: {
    container:
      'bg-rose-50/90 dark:bg-rose-950/30 border-rose-200/90 dark:border-rose-800/60 text-rose-900 dark:text-rose-100',
    iconColor: 'text-rose-600 dark:text-rose-400',
    defaultIcon: 'error',
  },
}

/** Cabecera homogénea para cada módulo del panel maestro. */
export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string
  title: string
  description: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-space-sm md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-1">
        <span className={adminEyebrow}>{eyebrow}</span>
        <h1 className="font-headline-md text-headline-md text-on-surface font-bold tracking-tight">{title}</h1>
        <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-space-xs">{actions}</div>}
    </div>
  )
}

/** Tarjeta base con cabecera opcional. */
export function AdminCard({
  title,
  description,
  icon,
  action,
  children,
  className = '',
}: {
  title?: string
  description?: string
  icon?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`${adminCardPadded} flex flex-col gap-space-md ${className}`}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-space-sm">
          <div className="flex items-start gap-space-sm">
            {icon && (
              <span className="w-10 h-10 shrink-0 rounded-xl bg-primary-fixed/60 text-primary flex items-center justify-center">
                <MS name={icon} className="text-[20px]" />
              </span>
            )}
            <div className="flex flex-col">
              {title && <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">{title}</h2>}
              {description && <p className="font-body-sm text-body-sm text-on-surface-variant">{description}</p>}
            </div>
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

/** Etiqueta de estado con color semántico y punto indicador. */
export function AdminBadge({
  children,
  tone = 'neutral',
  dot = true,
}: {
  children: ReactNode
  tone?: Tone
  dot?: boolean
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-tight shadow-2xs ${badgeTones[tone]}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${badgeDots[tone]}`} />}
      <span>{children}</span>
    </span>
  )
}

/** Iniciales del usuario, sin depender de imágenes externas. */
export function AdminAvatar({ name, tone = 'primary' }: { name: string; tone?: 'primary' | 'secondary' | 'neutral' }) {
  const tones = {
    primary: 'bg-primary-fixed text-on-primary-fixed',
    secondary: 'bg-secondary-container text-on-secondary-container',
    neutral: 'bg-surface-container-high text-on-surface-variant',
  }
  return (
    <span className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center font-label-md text-label-md font-bold ${tones[tone]}`}>
      {adminAvatar(name)}
    </span>
  )
}

export function AdminFilterChip({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-space-sm py-1.5 font-label-md text-label-md font-semibold transition ${
        active ? 'bg-primary text-on-primary shadow-sm' : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
      }`}
    >
      {label}
    </button>
  )
}

export function AdminAlert({
  children,
  tone = 'error',
  icon,
  className = '',
}: {
  children: ReactNode
  tone?: Tone
  icon?: string
  className?: string
}) {
  const config = alertStyles[tone]
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border p-3.5 sm:p-4 text-xs font-medium leading-relaxed shadow-xs transition-all ${config.container} ${className}`}
    >
      <MS
        name={icon ?? config.defaultIcon}
        className={`text-[20px] shrink-0 mt-0.5 ${config.iconColor}`}
      />
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  )
}

export function AdminState({ label, loading = false }: { label: string; loading?: boolean }) {
  return (
    <div className="flex items-center justify-center gap-space-xs py-space-xl font-body-md text-body-md text-on-surface-variant">
      <MS name={loading ? 'progress_activity' : 'inbox'} className={loading ? 'animate-spin text-primary text-xl' : 'text-[22px]'} />
      {label}
    </div>
  )
}

/** Contenedor de diálogo con encabezado y pie consistentes. */
export function AdminModal({
  title,
  subtitle,
  onClose,
  children,
  footer,
  wide = false,
  size,
}: {
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
  size?: 'md' | 'lg' | 'xl'
}) {
  const widthClass = size === 'xl' ? 'max-w-6xl' : size === 'lg' || wide ? 'max-w-4xl' : 'max-w-xl'

  return (
    <div
      className="fixed inset-0 z-[80] bg-on-surface/50 backdrop-blur-sm flex items-center justify-center p-space-md"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`max-h-[92vh] w-full overflow-y-auto rounded-2xl border border-outline-variant/40 bg-surface-container-lowest shadow-2xl flex flex-col ${widthClass}`}
      >
        <div className="flex items-start justify-between gap-space-sm border-b border-outline-variant/50 px-space-lg py-space-md">
          <div>
            <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">{title}</h2>
            {subtitle && <p className="font-body-sm text-body-sm text-on-surface-variant">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="w-8 h-8 shrink-0 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center hover:text-error">
            <MS name="close" className="text-[18px]" />
          </button>
        </div>
        <div className="flex flex-col gap-space-md p-space-lg">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-space-xs border-t border-outline-variant/50 px-space-lg py-space-md">{footer}</div>}
      </div>
    </div>
  )
}

