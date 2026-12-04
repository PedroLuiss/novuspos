import React, { useState } from 'react'
import { GitBranch } from '../../../shared/icons/Icons'
import {
  parseProductAttributes,
  serializeVariantAttributeNames
} from '@shared/lib/product-variants'

interface VariantAttributesSetupProps {
  variantAttrs: string
  onChange: (json: string) => void
}

const inputClass =
  'w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-[4px] focus:border-[#0067C0] focus:ring-1 focus:ring-[#0067C0]'

export const VariantAttributesSetup: React.FC<VariantAttributesSetupProps> = ({
  variantAttrs,
  onChange
}) => {
  const [attributeNames, setAttributeNames] = useState(() =>
    parseProductAttributes(variantAttrs)
      .map((attribute) => attribute.name)
      .join(', ')
  )

  const applyAttributeNames = (): void => {
    const names = attributeNames
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean)
    onChange(serializeVariantAttributeNames(names))
  }

  const handleAttributeNamesChange = (value: string): void => {
    setAttributeNames(value)
    onChange(
      serializeVariantAttributeNames(
        value
          .split(',')
          .map((name) => name.trim())
          .filter(Boolean)
      )
    )
  }

  return (
    <div className="space-y-2">
      <span className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-700">
        <GitBranch size={13} className="text-[#0067C0]" />
        Variantes
      </span>
      <div className="p-2 bg-slate-50 border border-slate-200 rounded-[4px]">
        <label className="block text-[10px] font-semibold text-slate-700 mb-0.5">
          Atributos (separados por coma)
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={attributeNames}
            onChange={(event) => handleAttributeNamesChange(event.target.value)}
            onBlur={applyAttributeNames}
            placeholder="Ej. Talla, Color"
            className={inputClass}
          />
          <button
            type="button"
            onClick={applyAttributeNames}
            className="px-2.5 py-1.5 text-[10px] font-bold text-white bg-[#0067C0] rounded-[4px] cursor-pointer shrink-0"
          >
            Aplicar
          </button>
        </div>
        <p className="mt-1 text-[10px] text-slate-500">
          Guarde el producto para agregar variantes con estos atributos.
        </p>
      </div>
    </div>
  )
}

export default VariantAttributesSetup
