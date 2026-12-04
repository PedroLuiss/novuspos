import React from 'react'

interface BootstrapLanRoleFieldsProps {
  nodeRole: 'master' | 'satellite'
  masterAddress: string
  disabled: boolean
  canChangeRole: boolean
  onRoleChange: (role: 'master' | 'satellite') => void
  onMasterAddressChange: (address: string) => void
}

export const BootstrapLanRoleFields: React.FC<BootstrapLanRoleFieldsProps> = ({
  nodeRole,
  masterAddress,
  disabled,
  canChangeRole,
  onRoleChange,
  onMasterAddressChange
}) => (
  <div className="grid gap-3 md:grid-cols-2">
    <label className="flex flex-col gap-1 text-xs font-semibold">
      Función de esta computadora
      <select
        value={nodeRole}
        disabled={disabled || !canChangeRole}
        onChange={(event) => onRoleChange(event.target.value as 'master' | 'satellite')}
        className="h-10 rounded-md border border-[#D1D5DB] bg-white px-3 text-xs outline-none focus:shadow-[0_0_0_2px_#0067C0] disabled:bg-[#F3F3F3]"
      >
        <option value="master">Caja Maestra</option>
        <option value="satellite">Terminal Satélite</option>
      </select>
      <span className="text-[10px] font-normal text-[#5C5C5C]">
        {nodeRole === 'master'
          ? 'Esta computadora alojará los datos compartidos y debe permanecer encendida.'
          : 'Los cajeros y datos se consultarán en la Caja Maestra.'}
      </span>
    </label>
    {nodeRole === 'satellite' && (
      <label className="flex flex-col gap-1 text-xs font-semibold">
        Dirección IP de la Caja Maestra (opcional)
        <input
          value={masterAddress}
          onChange={(event) => onMasterAddressChange(event.target.value.trim())}
          placeholder="Ej. 192.168.1.10"
          disabled={disabled}
          className="h-10 rounded-md border border-[#D1D5DB] bg-white px-3 text-xs outline-none focus:shadow-[0_0_0_2px_#0067C0] disabled:bg-[#F3F3F3]"
        />
        <span className="text-[10px] font-normal text-[#5C5C5C]">
          Si se deja vacío, NovusPOS la buscará en la red local. Ambas PCs deben estar en la misma
          red; la Caja Maestra debe permitir conexiones entrantes de NovusPOS por TCP 3001 en el
          firewall de Windows para redes privadas.
        </span>
      </label>
    )}
  </div>
)
