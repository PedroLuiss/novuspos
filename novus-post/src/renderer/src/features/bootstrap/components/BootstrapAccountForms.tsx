import React from 'react'
import type { BootstrapCompanyInput, BootstrapResult, CloudAccountPreview } from '@shared/contracts'
import { DatabaseBackup, KeyRound, Lock, Mail } from '../../../shared/icons/Icons'
import { BootstrapAccountStatus } from './BootstrapAccountStatus'
import { BootstrapLanRoleFields } from './BootstrapLanRoleFields'
import { CompanyFields } from './CompanyFields'

interface BootstrapLoginFormProps {
  email: string
  password: string
  loading: boolean
  onEmailChange: (email: string) => void
  onPasswordChange: (password: string) => void
  onSubmit: (event: React.FormEvent) => void
}

export const BootstrapLoginForm: React.FC<BootstrapLoginFormProps> = ({
  email,
  password,
  loading,
  onEmailChange,
  onPasswordChange,
  onSubmit
}) => (
  <form onSubmit={(event) => onSubmit(event)} className="flex flex-col gap-3">
    <label className="flex flex-col gap-1 text-xs font-semibold">
      Correo de la landing *
      <div className="relative flex items-center">
        <Mail size={16} className="absolute left-3 text-[#717783]" />
        <input
          required
          type="email"
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          placeholder="su-cuenta@correo.com"
          className="w-full h-10 pl-9 pr-3 rounded-md bg-[#F3F3F3] text-xs outline-none focus:shadow-[0_0_0_2px_#0067C0]"
        />
      </div>
    </label>
    <label className="flex flex-col gap-1 text-xs font-semibold">
      Contraseña *
      <div className="relative flex items-center">
        <Lock size={16} className="absolute left-3 text-[#717783]" />
        <input
          required
          type="password"
          value={password}
          onChange={(event) => onPasswordChange(event.target.value)}
          placeholder="••••••••"
          className="w-full h-10 pl-9 pr-3 rounded-md bg-[#F3F3F3] text-xs outline-none focus:shadow-[0_0_0_2px_#0067C0]"
        />
      </div>
    </label>
    <button
      type="submit"
      disabled={loading}
      className="mt-2 h-10 rounded-md bg-[#0067C0] text-white text-xs font-semibold hover:bg-[#005A9E] disabled:opacity-60 cursor-pointer"
    >
      {loading ? 'Verificando cuenta y red local…' : 'Continuar'}
    </button>
  </form>
)

interface BootstrapConfigureFormProps {
  preview: CloudAccountPreview | null
  nodeRole: 'master' | 'satellite'
  masterAddress: string
  activationKey: string
  company: BootstrapCompanyInput
  fieldErrors: NonNullable<BootstrapResult['fieldErrors']>
  showCompany: boolean
  loading: boolean
  isReconnect: boolean
  onSubmit: (event: React.FormEvent) => void
  onChangeAccount: () => void
  onRoleChange: (role: 'master' | 'satellite') => void
  onMasterAddressChange: (address: string) => void
  onActivationKeyChange: (key: string) => void
  onToggleCompany: () => void
  onCompanyChange: (patch: Partial<BootstrapCompanyInput>) => void
}

export const BootstrapConfigureForm: React.FC<BootstrapConfigureFormProps> = ({
  preview,
  nodeRole,
  masterAddress,
  activationKey,
  company,
  fieldErrors,
  showCompany,
  loading,
  isReconnect,
  onSubmit,
  onChangeAccount,
  onRoleChange,
  onMasterAddressChange,
  onActivationKeyChange,
  onToggleCompany,
  onCompanyChange
}) => (
  <form onSubmit={(event) => onSubmit(event)} className="flex flex-col gap-4">
    {preview && <BootstrapAccountStatus preview={preview} />}

    <BootstrapLanRoleFields
      nodeRole={nodeRole}
      masterAddress={masterAddress}
      disabled={loading}
      canChangeRole={!preview?.hasLocalDatabase}
      onRoleChange={onRoleChange}
      onMasterAddressChange={onMasterAddressChange}
    />

    {isReconnect && (
      <div className="flex items-start gap-2 p-3 rounded-md bg-[#EFF6FC] border border-[#CDE3F5] text-xs text-[#0F548C]">
        <DatabaseBackup size={16} className="shrink-0 mt-0.5" />
        <span className="leading-relaxed">
          Se reutilizará la base de datos local con toda la información de esta cuenta.
          {preview?.existingExpiresAt
            ? ` Última vigencia registrada: ${preview.existingExpiresAt}.`
            : ''}
        </span>
      </div>
    )}

    <label className="flex flex-col gap-1 text-xs font-semibold">
      {preview?.subscriptionStatus === 'pending_review'
        ? 'KEY provisional (pago en revisión)'
        : 'Clave de activación (obtenida en la landing) *'}
      <div className="relative flex items-center">
        <KeyRound size={16} className="absolute left-3 text-[#717783]" />
        <input
          required={preview?.subscriptionStatus !== 'pending_review'}
          readOnly={preview?.subscriptionStatus === 'pending_review'}
          value={activationKey}
          onChange={(event) => onActivationKeyChange(event.target.value.toUpperCase())}
          placeholder={
            preview?.subscriptionStatus === 'pending_review'
              ? 'KEY provisional cargada desde la landing'
              : 'NVUS-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX'
          }
          className="w-full h-10 pl-9 pr-3 rounded-md bg-[#F3F3F3] text-xs font-mono outline-none focus:shadow-[0_0_0_2px_#0067C0]"
        />
      </div>
    </label>

    {(isReconnect || nodeRole === 'satellite') && (
      <button
        type="button"
        onClick={onToggleCompany}
        className="self-start text-[11px] font-semibold text-[#0067C0] hover:underline cursor-pointer"
      >
        {showCompany ? 'Ocultar datos de empresa' : 'Editar datos de empresa'}
      </button>
    )}

    {showCompany && (
      <CompanyFields
        value={company}
        errors={fieldErrors}
        showPin={!isReconnect || !/^\d{4}$/.test(company.pin)}
        onChange={onCompanyChange}
      />
    )}

    <div className="flex gap-2">
      <button
        type="button"
        onClick={onChangeAccount}
        className="h-10 px-4 rounded-md border border-[#D1D5DB] text-xs font-semibold hover:bg-[#F3F3F3] cursor-pointer"
      >
        Cambiar cuenta
      </button>
      <button
        type="submit"
        disabled={loading}
        className="flex-1 h-10 rounded-md bg-[#107C41] text-white text-xs font-semibold hover:bg-[#0E6D39] disabled:opacity-60 cursor-pointer"
      >
        {loading
          ? 'Configurando…'
          : isReconnect
            ? 'Reconectar y usar NovusPOS'
            : 'Activar y usar NovusPOS'}
      </button>
    </div>
  </form>
)
