import React from 'react'
import type { CloudAccountPreview } from '@shared/contracts'
import { AlertCircle, CheckCircle2 } from '../../../shared/icons/Icons'

interface BootstrapAccountStatusProps {
  preview: Pick<CloudAccountPreview, 'email' | 'planName' | 'subscriptionStatus'>
}

export const BootstrapAccountStatus: React.FC<BootstrapAccountStatusProps> = ({ preview }) => (
  <>
    <div className="flex items-center gap-2 p-3 rounded-md bg-[#E8F5E9] border border-[#C8E6C9] text-xs text-[#107C41]">
      <CheckCircle2 size={16} />
      <span>
        Cuenta verificada: <strong>{preview.email}</strong> · {preview.planName}
      </span>
    </div>

    {preview.subscriptionStatus === 'pending_review' && (
      <div className="flex items-start gap-2 p-3 rounded-md bg-[#FFF7E0] border border-[#F2D28B] text-xs text-[#694B00]">
        <AlertCircle size={16} className="shrink-0 mt-0.5" />
        <span className="leading-relaxed">
          El pago está en revisión. La KEY provisional ya está cargada y permite activar el
          escritorio mientras se decide; si el pago se rechaza, NovusPOS se bloqueará hasta
          registrar un pago válido.
        </span>
      </div>
    )}
  </>
)
