import React from 'react'
import { Store } from '../../../shared/icons/Icons'

interface BootstrapIntroProps {
  step: 'LOGIN' | 'CONFIGURE'
  reauthenticationRequired: boolean
  isReconnect: boolean
}

export const BootstrapIntro: React.FC<BootstrapIntroProps> = ({
  step,
  reauthenticationRequired,
  isReconnect
}) => (
  <div className="flex flex-col items-center text-center gap-1.5">
    <div className="md:hidden w-12 h-12 rounded-lg bg-gradient-to-tr from-[#0067C0] to-[#0078D4] flex items-center justify-center text-white shadow-md">
      <Store size={24} />
    </div>
    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0067C0]">
      Configuración inicial
    </p>
    <h2 className="text-xl font-bold tracking-tight">
      {step === 'LOGIN'
        ? reauthenticationRequired
          ? 'Vuelva a iniciar sesión'
          : 'Vincule su cuenta'
        : 'Active su espacio de trabajo'}
    </h2>
    <p className="text-xs text-[#5C5C5C] max-w-md leading-relaxed">
      {step === 'LOGIN'
        ? reauthenticationRequired
          ? 'La sesión afiliada fue rechazada por el servicio oficial. Inicie sesión nuevamente; la base de datos local y su información se conservarán.'
          : 'Use las credenciales de la cuenta registrada en el sitio oficial. Se requiere conexión a internet.'
        : isReconnect
          ? 'Encontramos la base de datos local de esta cuenta. Ingrese su clave de activación para volver a entrar.'
          : 'Complete los datos de su empresa/bodega y la clave de activación de su suscripción.'}
    </p>
  </div>
)
