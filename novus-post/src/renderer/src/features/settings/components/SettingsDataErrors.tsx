import React from 'react'

interface SettingsDataErrorsProps {
  businessError: string | null
  onRetryBusiness: () => void
}

export function SettingsDataErrors({
  businessError,
  onRetryBusiness
}: SettingsDataErrorsProps): React.JSX.Element | null {
  if (!businessError) return null

  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
    >
      <span>No se pudo leer la configuración guardada: {businessError}</span>
      <button
        type="button"
        onClick={onRetryBusiness}
        className="shrink-0 rounded border border-red-300 bg-white px-2.5 py-1 font-semibold hover:bg-red-100"
      >
        Reintentar
      </button>
    </div>
  )
}
