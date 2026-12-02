import React from 'react'
import { Barcode, X } from '../../../shared/icons/Icons'

interface BarcodeLabelHeaderProps {
  onClose: () => void
}

const BarcodeLabelHeader: React.FC<BarcodeLabelHeaderProps> = ({ onClose }) => (
  <div className="shrink-0 flex items-center justify-between gap-2 px-3 sm:px-5 py-3 bg-[#F9F9F9] border-b border-[#E5E5E5] select-none">
    <div className="flex min-w-0 items-center gap-2.5">
      <div className="shrink-0 w-8 h-8 rounded-[4px] bg-[#0067C0]/10 text-[#0067C0] flex items-center justify-center">
        <Barcode size={18} />
      </div>
      <div className="min-w-0">
        <h2 className="text-sm font-extrabold text-[#1B1B1B] tracking-tight">
          Generador de Etiquetas y Códigos de Barras
        </h2>
        <p className="text-[11px] text-[#717783]">
          Configuración de dimensiones térmicas para impresoras de etiquetas (Zebra / Xprinter)
        </p>
      </div>
    </div>
    <div className="shrink-0 flex items-center gap-2">
      <span className="kbd-badge">ESC</span>
      <button
        onClick={onClose}
        className="text-[#717783] hover:text-[#C42B1C] hover:bg-[#F3F3F3] p-1 rounded transition-colors cursor-pointer"
      >
        <X size={16} />
      </button>
    </div>
  </div>
)

export default BarcodeLabelHeader
