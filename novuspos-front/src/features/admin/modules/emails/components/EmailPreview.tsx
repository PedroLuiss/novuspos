import { useMemo, useState } from 'react'
import { MS } from '@/shared/ui/MS'
import { htmlToText, sanitizeEmailHtml } from '../lib/emailHtml'
import { AdminBadge, AdminState } from '@/features/admin/core/ui/AdminUi'

interface Props {
  subject: string
  html: string
  audienceLabel: string
}

export function EmailPreview({ subject, html, audienceLabel }: Props) {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop')
  const safeHtml = useMemo(() => sanitizeEmailHtml(html), [html])
  const formattedTime = useMemo(
    () => `Hoy, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    []
  )
  const currentYear = useMemo(() => new Date().getFullYear(), [])

  if (!htmlToText(safeHtml)) {
    return <AdminState label="La vista previa aparecerá mientras redactas tu mensaje o seleccionas una plantilla." />
  }

  return (
    <div className="flex flex-col gap-2">
      {/* Device Switcher */}
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant flex items-center gap-1">
          <MS name="devices" className="text-[15px] text-primary" /> Vista cliente
        </span>
        <div className="flex items-center rounded-lg border border-outline-variant/60 bg-surface-container-low p-0.5">
          <button
            type="button"
            title="Vista Escritorio"
            onClick={() => setDevice('desktop')}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition cursor-pointer ${
              device === 'desktop'
                ? 'bg-surface text-primary shadow-2xs font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <MS name="desktop_windows" className="text-[15px]" />
            <span className="hidden sm:inline">Escritorio</span>
          </button>
          <button
            type="button"
            title="Vista Móvil"
            onClick={() => setDevice('mobile')}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition cursor-pointer ${
              device === 'mobile'
                ? 'bg-surface text-primary shadow-2xs font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <MS name="smartphone" className="text-[15px]" />
            <span className="hidden sm:inline">Móvil</span>
          </button>
        </div>
      </div>

      {/* Simulated Email Client Container */}
      <div
        className={`mx-auto w-full transition-all duration-200 overflow-hidden rounded-xl border border-outline-variant/60 bg-slate-50 shadow-xs ${
          device === 'mobile' ? 'max-w-[375px]' : 'max-w-full'
        }`}
      >
        {/* Email Client Header Bar */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-[#0067C0] text-white flex items-center justify-center font-black text-xs font-mono">
              N
            </span>
            <span className="text-xs font-bold text-slate-800">
              Novus<span className="text-[#0067C0]">POS</span> Mail
            </span>
          </div>
          <span className="text-[10px] text-slate-500 font-mono">Vista previa real</span>
        </div>

        {/* Envelope Metadata */}
        <div className="flex flex-col gap-1.5 border-b border-slate-200 bg-white p-3 text-xs">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Asunto</span>
            <span className="text-[11px] text-slate-400 font-mono">{formattedTime}</span>
          </div>
          <h2 className="font-bold text-sm text-slate-900 leading-tight">
            {subject.trim() || 'Sin asunto'}
          </h2>

          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <div className="flex items-center gap-1">
              <span className="text-slate-400">De:</span>
              <span className="font-medium text-slate-700">NovusPOS &lt;notificaciones@novuspos.com&gt;</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-slate-400">Para:</span>
              <AdminBadge tone="info">{audienceLabel}</AdminBadge>
            </div>
          </div>
        </div>

        {/* Rendered Email Body in Email-Card Style */}
        <div className="p-3 sm:p-4 bg-slate-100/70">
          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
            {/* Top decorative stripe */}
            <div className="h-1 w-full bg-gradient-to-r from-[#0067C0] via-[#0EA5E9] to-[#10B981] rounded-full mb-3" />

            {/* Email title */}
            <h1 className="text-base sm:text-lg font-bold text-slate-900 mb-3 leading-snug">
              {subject.trim() || 'Comunicado Oficial'}
            </h1>

            {/* Rendered HTML */}
            <div
              className="text-xs sm:text-sm text-slate-700 leading-relaxed font-sans [&_a]:text-[#0067C0] [&_a]:underline [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-slate-900 [&_h2]:mt-3 [&_h2]:mb-1.5 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-slate-900 [&_h3]:mt-2.5 [&_h3]:mb-1 [&_img]:my-2 [&_img]:max-w-full [&_img]:rounded-lg [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2.5 [&_ul]:list-disc [&_ul]:pl-5 [&_blockquote]:border-l-4 [&_blockquote]:border-[#0067C0] [&_blockquote]:bg-blue-50/60 [&_blockquote]:py-1.5 [&_blockquote]:px-3 [&_blockquote]:my-2.5 [&_blockquote]:rounded-r-md [&_blockquote]:italic"
              dangerouslySetInnerHTML={{ __html: safeHtml }}
            />

            {/* Simulated footer */}
            <div className="mt-5 pt-3 border-t border-slate-100 text-center text-[10px] text-slate-400 leading-normal">
              <p className="m-0">Has recibido este correo como parte de tu servicio en <strong>NovusPOS</strong>.</p>
              <p className="m-0 mt-0.5">&copy; {currentYear} NovusPOS &bull; Todos los derechos reservados.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
