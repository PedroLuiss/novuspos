import React from 'react'
import { Lock, Store } from '../../../shared/icons/Icons'

export function BootstrapBrandPanel(): React.JSX.Element {
  return (
    <aside className="hidden md:flex flex-col justify-between bg-[#102A43] text-white p-7">
      <div>
        <div className="w-12 h-12 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-[#8CC8FF]">
          <Store size={25} />
        </div>
        <p className="mt-7 text-[10px] uppercase tracking-[0.2em] text-[#9BB4CA]">
          Plataforma comercial
        </p>
        <h1 className="mt-2 text-2xl font-semibold leading-tight">NovusPOS Desktop</h1>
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
