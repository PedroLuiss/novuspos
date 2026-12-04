import React from 'react'
import type { ProductBatch } from '@shared/contracts'
import { daysToExpiry, isBatchExpired } from '../../../shared/hooks/useProductBatches'

interface BatchExpiryBadgeProps {
  batch: ProductBatch
}

export const BatchExpiryBadge: React.FC<BatchExpiryBadgeProps> = ({ batch }) => {
  if (isBatchExpired(batch)) {
    return (
      <span className="inline-block text-[9px] font-bold text-[#C42B1C] bg-red-50 border border-red-200 rounded-[3px] px-1">
        VENCIDO
      </span>
    )
  }
  const days = daysToExpiry(batch)
  if (days === null) return <span className="text-[9px] text-slate-400">Sin vencimiento</span>
  if (days <= 7) {
    return (
      <span className="inline-block text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-[3px] px-1">
        Vence en {days}d
      </span>
    )
  }
  return <span className="text-[9px] text-slate-500">Vence {batch.expirationDate}</span>
}

export default BatchExpiryBadge
