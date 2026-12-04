import React from 'react'
import type { CurrencyCode } from '@shared/contracts'
import { Sparkles } from '../../../shared/icons/Icons'
import { formatCurrency } from '../../../shared/lib/currency'
import { roundMoney } from '@shared/lib/tax'

interface StockEntryPricingFieldsProps {
  currency: CurrencyCode
  currentCostPrice: number
  currentSalePrice: number
  costPriceDraft: string
  profitMarginPercent: number
  onCostPriceChange: (value: string) => void
  onProfitMarginChange: (value: number) => void
}

const PRESET_MARGINS = [10, 15, 20, 25, 30, 50]

export const StockEntryPricingFields: React.FC<StockEntryPricingFieldsProps> = ({
  currency,
  currentCostPrice,
  currentSalePrice,
  costPriceDraft,
  profitMarginPercent,
  onCostPriceChange,
  onProfitMarginChange
}) => {
  const parsedCostPrice = costPriceDraft.trim() === '' ? undefined : Number(costPriceDraft)
  const invalidCostPrice =
    parsedCostPrice !== undefined && (!Number.isFinite(parsedCostPrice) || parsedCostPrice < 0)
  const hasNewCost = parsedCostPrice !== undefined && !invalidCostPrice
  const canCalculateMargin = hasNewCost && parsedCostPrice > 0
  const effectiveCostPrice = hasNewCost ? parsedCostPrice : currentCostPrice
  const salePrice =
    canCalculateMargin && parsedCostPrice !== undefined
      ? roundMoney(parsedCostPrice * (1 + profitMarginPercent / 100))
      : currentSalePrice
  const profit = salePrice - effectiveCostPrice
  const currentMargin =
    currentCostPrice > 0
      ? Number((((currentSalePrice - currentCostPrice) / currentCostPrice) * 100).toFixed(1))
      : null
  const displayedMargin = canCalculateMargin
    ? profitMarginPercent
    : hasNewCost
      ? null
      : currentMargin

  return (
    <div className="space-y-3 rounded border border-emerald-200 bg-emerald-50/30 p-3">
      <div>
        <label className="mb-1 block font-semibold text-slate-700">
          Nuevo costo unitario de compra ({currency}){' '}
          <span className="font-normal text-slate-400">Opcional</span>
        </label>
        <input
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          value={costPriceDraft}
          onChange={(event) => onCostPriceChange(event.target.value)}
          placeholder="Dejar vacío para conservarlo"
          className="w-full rounded-sm border border-slate-300 bg-white px-3 py-2 font-mono focus:border-[#0078D4]"
        />
        <p className="mt-1 text-[11px] text-slate-500">
          Costo actual: {formatCurrency(currentCostPrice, currency)}. Si lo deja vacío, se
          conservarán el costo y el precio de venta actuales.
        </p>
        {invalidCostPrice && (
          <p className="mt-1 text-[11px] text-red-600" role="alert">
            Ingrese un costo válido igual o mayor que cero.
          </p>
        )}
      </div>

      <div>
        <label className="mb-1 block font-semibold text-slate-700">Ganancia (%)</label>
        <div className="relative">
          <input
            type="number"
            min="0"
            step="0.5"
            value={canCalculateMargin ? profitMarginPercent : (currentMargin ?? 10)}
            onChange={(event) => onProfitMarginChange(Number(event.target.value) || 0)}
            disabled={!canCalculateMargin}
            className="w-full rounded-sm border border-emerald-300 bg-white py-2 pl-3 pr-8 font-mono font-bold text-emerald-700 disabled:bg-slate-100 disabled:text-slate-500"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-700">%</span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="flex items-center gap-1 text-[11px] text-slate-500">
            <Sparkles size={12} className="text-[#0067C0]" />
            Sugeridos:
          </span>
          {PRESET_MARGINS.map((margin) => (
            <button
              key={margin}
              type="button"
              onClick={() => onProfitMarginChange(margin)}
              disabled={!canCalculateMargin}
              className={`rounded border px-2 py-0.5 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
                canCalculateMargin && profitMarginPercent === margin
                  ? 'border-[#107C41] bg-[#107C41] text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-emerald-50'
              }`}
            >
              +{margin}%
            </button>
          ))}
        </div>
        {hasNewCost && parsedCostPrice === 0 && (
          <p className="mt-1 text-[11px] text-slate-500">
            Con costo cero se conservará el precio de venta actual.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-emerald-200 bg-white p-3">
        <div>
          <span className="block text-[10px] font-semibold uppercase text-slate-500">
            Precio de venta calculado
          </span>
          <span className="font-mono text-lg font-extrabold text-[#107C41]">
            {formatCurrency(salePrice, currency)}
          </span>
        </div>
        <div className="text-right">
          <span className="block text-[10px] font-semibold uppercase text-slate-500">
            {profit < 0 ? 'Pérdida estimada' : 'Ganancia estimada'}
          </span>
          <span className="font-mono text-xs font-bold text-[#107C41]">
            {profit < 0 ? '−' : '+'}
            {formatCurrency(Math.abs(profit), currency)} (
            {displayedMargin === null ? '—' : `${displayedMargin.toFixed(1)}%`})
          </span>
        </div>
      </div>
    </div>
  )
}

export default StockEntryPricingFields
