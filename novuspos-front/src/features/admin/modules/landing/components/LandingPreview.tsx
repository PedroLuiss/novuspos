import { useEffect, useRef, useState } from 'react'
import { postPreviewConfig } from '@/shared/services/landing/landingPreview'
import type { LandingConfig } from '@/shared/services/landing/types'
import { MS } from '@/shared/ui/MS'

type Viewport = 'desktop' | 'tablet' | 'mobile'

export function LandingPreview({ config }: { config: LandingConfig }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [viewport, setViewport] = useState<Viewport>('desktop')
  const [isRefreshing, setIsRefreshing] = useState(false)

  useEffect(() => {
    postPreviewConfig(config, frame.current?.contentWindow)
  }, [config])

  const handleRefresh = () => {
    setIsRefreshing(true)
    if (frame.current) {
      frame.current.src = '/?preview=1'
    }
    setTimeout(() => {
      postPreviewConfig(config, frame.current?.contentWindow)
      setIsRefreshing(false)
    }, 600)
  }

  const getContainerWidth = () => {
    switch (viewport) {
      case 'mobile':
        return 'max-w-[390px]'
      case 'tablet':
        return 'max-w-[768px]'
      case 'desktop':
      default:
        return 'max-w-full'
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      {/* Top Preview Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-container-low px-3 py-2 border border-outline-variant/50">
        {/* Device Switcher */}
        <div className="flex items-center rounded-lg border border-outline-variant/60 bg-surface p-0.5 shadow-2xs">
          <button
            type="button"
            title="Vista Escritorio (100%)"
            onClick={() => setViewport('desktop')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
              viewport === 'desktop'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <MS name="desktop_windows" className="text-[16px]" />
            <span className="hidden sm:inline">Escritorio</span>
          </button>

          <button
            type="button"
            title="Vista Tablet (768px)"
            onClick={() => setViewport('tablet')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
              viewport === 'tablet'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <MS name="tablet_mac" className="text-[16px]" />
            <span className="hidden sm:inline">Tablet</span>
          </button>

          <button
            type="button"
            title="Vista Móvil (390px)"
            onClick={() => setViewport('mobile')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
              viewport === 'mobile'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <MS name="smartphone" className="text-[16px]" />
            <span className="hidden sm:inline">Móvil</span>
          </button>
        </div>

        {/* Status indicator and actions */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Sincronizado en vivo</span>
          </div>

          <button
            type="button"
            title="Recargar vista previa"
            onClick={handleRefresh}
            className="w-8 h-8 rounded-lg border border-outline-variant/60 bg-surface flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-surface-container transition cursor-pointer"
          >
            <MS name="refresh" className={`text-[17px] ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>

          <a
            href="/?preview=1"
            target="_blank"
            rel="noreferrer"
            title="Abrir en pestaña nueva"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-outline-variant/60 bg-surface text-xs font-semibold text-primary hover:bg-surface-container transition cursor-pointer shadow-2xs"
          >
            <MS name="open_in_new" className="text-[14px]" />
            <span className="hidden md:inline">Pantalla completa</span>
          </a>
        </div>
      </div>

      {/* Frame Wrapper with Realistic Device Styling */}
      <div className="flex justify-center w-full bg-slate-100/70 p-3 sm:p-5 rounded-xl border border-outline-variant/50 overflow-hidden">
        <div
          className={`w-full transition-all duration-300 ${getContainerWidth()} ${
            viewport === 'mobile'
              ? 'rounded-[32px] border-[8px] border-slate-800 shadow-2xl overflow-hidden bg-white'
              : viewport === 'tablet'
              ? 'rounded-[20px] border-[6px] border-slate-700 shadow-xl overflow-hidden bg-white'
              : 'rounded-xl border border-slate-300 shadow-sm bg-white overflow-hidden'
          }`}
        >
          {viewport === 'mobile' && (
            <div className="h-4 bg-slate-800 w-full flex items-center justify-center">
              <div className="w-16 h-2 bg-slate-700 rounded-full" />
            </div>
          )}

          <iframe
            ref={frame}
            src="/?preview=1"
            title="Vista previa en vivo de la landing"
            onLoad={() => postPreviewConfig(config, frame.current?.contentWindow)}
            className={`w-full bg-white transition-all ${
              viewport === 'mobile' ? 'h-[680px]' : 'h-[780px]'
            }`}
          />
        </div>
      </div>
    </div>
  )
}
