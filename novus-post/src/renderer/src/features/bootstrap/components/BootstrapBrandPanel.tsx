import React from 'react'
import { Lock } from '../../../shared/icons/Icons'
import logoWhite from '@resources/novuspos-logo-white.png'

export function BootstrapBrandPanel(): React.JSX.Element {
  return (
    <aside className="hidden md:flex flex-col justify-between bg-[#102A43] text-white p-7">
      <div>
        <img
          src={logoWhite}
          alt="NovusPOS"
          draggable={false}
          className="h-10 w-auto max-w-[200px] object-contain object-left"
        />
        <p className="mt-7 text-[10px] uppercase tracking-[0.2em] text-[#9BB4CA]">
          Plataforma comercial
        </p>
        <p className="mt-3 text-xs leading-relaxed text-[#D0DCE7]">
          Un espacio de trabajo seguro para administrar ventas, inventario y operaciones de su
          negocio.
        </p>
      </div>
      <div className="border-t border-white/15 pt-4 text-[11px] leading-relaxed text-[#B8C8D7]">
        <div className="flex items-center gap-2 font-semibold text-white">
          <Lock size={14} className="text-[#8CC8FF]" />
          Acceso protegido por suscripción
        </div>
        <p className="mt-2">La cuenta y la licencia se validan con el servicio oficial.</p>
      </div>
    </aside>
  )
}
