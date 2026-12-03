import React, { useState } from 'react'
import type {
  BootstrapCompanyInput,
  BootstrapLoginInput,
  BootstrapLoginResult,
  BootstrapResult,
  CloudAccountPreview
} from '@shared/contracts'
import {
  AlertCircle,
  CheckCircle2,
  DatabaseBackup,
  KeyRound,
  Lock,
  Mail,
  Store
} from '../../shared/icons/Icons'
import { bootstrapApi } from './api/bootstrap.api'
import { BootstrapBrandPanel } from './components/BootstrapBrandPanel'
import { CompanyFields } from './components/CompanyFields'

const initialCompany: BootstrapCompanyInput = {
  legalName: '',
  tradeName: '',
  taxIdType: 'RIF',
  taxId: '',
  taxRegime: '',
  ownerName: '',
  ownerTaxId: '',
  address: '',
  district: '',
  city: '',
  state: '',
  municipality: '',
  parish: '',
  country: 'Venezuela',
  postalCode: '',
  currency: 'VES',
  email: '',
  phone: '',
  mobile: '',
  website: '',
  branch: 'Sucursal Central',
  station: 'CAJA-01',
  pin: ''
}

interface BootstrapViewProps {
  onConfigured: (credentials: BootstrapLoginInput) => Promise<void>
}

/** Afiliación inicial o revinculación con la cuenta del negocio. */
export const BootstrapView: React.FC<BootstrapViewProps> = ({ onConfigured }) => {
  const [step, setStep] = useState<'LOGIN' | 'CONFIGURE'>('LOGIN')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [preview, setPreview] = useState<CloudAccountPreview | null>(null)
  const [activationKey, setActivationKey] = useState('')
  const [company, setCompany] = useState<BootstrapCompanyInput>(initialCompany)
  const [fieldErrors, setFieldErrors] = useState<NonNullable<BootstrapResult['fieldErrors']>>({})
  const [showCompany, setShowCompany] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isReconnect = Boolean(preview?.hasLocalDatabase)

  const handleLogin = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const result: BootstrapLoginResult = await bootstrapApi.login({ email, password })
      if (!result.success) {
        setError(result.error)
        return
      }
      setPreview(result.preview)
      setActivationKey(result.preview.activationKey ?? '')
      if (result.preview.existingCompany) {
        setCompany({
          ...initialCompany,
          ...result.preview.existingCompany,
          email: result.preview.existingCompany.email || result.preview.email
        })
      } else {
        setCompany((current) => ({ ...current, email: result.preview.email }))
      }
      setShowCompany(!result.preview.hasLocalDatabase)
      setStep('CONFIGURE')
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : 'No se pudo validar la cuenta con el servicio oficial.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleConfigure = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    setFieldErrors({})
    let configured = false
    try {
      const result = await bootstrapApi.configure({
        email,
        password,
        activationKey,
        company
      })
      if (!result.success) {
        setFieldErrors(result.fieldErrors ?? {})
        if (result.fieldErrors) setShowCompany(true)
        setError(result.fieldErrors ? null : (result.error ?? 'No se pudo configurar la cuenta.'))
        return
      }
      configured = true
      await onConfigured({ email, password })
    } catch (configureError) {
      setError(
        configureError instanceof Error
          ? configured
            ? `La cuenta se activó, pero no se pudo abrir la sesión: ${configureError.message}`
            : configureError.message
          : configured
            ? 'La cuenta se activó, pero no se pudo abrir la sesión local.'
            : 'No se pudo configurar la cuenta.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#F3F3F3] text-[#1B1B1B] p-5 select-none">
      <div className="w-full max-w-[980px] grid md:grid-cols-[300px_minmax(0,1fr)] bg-white rounded-xl shadow-2xl border border-[#D9DEE7] overflow-hidden animate-modal">
        <BootstrapBrandPanel />
        <section>
          <div className="h-1.5 w-full bg-gradient-to-r from-[#0067C0] via-[#0078D4] to-[#107C41]" />
          <div className="p-6 md:p-8 flex flex-col gap-5">
            <div className="flex flex-col items-center text-center gap-1.5">
              <div className="md:hidden w-12 h-12 rounded-lg bg-gradient-to-tr from-[#0067C0] to-[#0078D4] flex items-center justify-center text-white shadow-md">
                <Store size={24} />
              </div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0067C0]">
                Configuración inicial
              </p>
              <h2 className="text-xl font-bold tracking-tight">
                {step === 'LOGIN' ? 'Vincule su cuenta' : 'Active su espacio de trabajo'}
              </h2>
              <p className="text-xs text-[#5C5C5C] max-w-md leading-relaxed">
                {step === 'LOGIN'
                  ? 'Use las credenciales de la cuenta registrada en el sitio oficial. Se requiere conexión a internet.'
                  : isReconnect
                    ? 'Encontramos la base de datos local de esta cuenta. Ingrese su clave de activación para volver a entrar.'
                    : 'Complete los datos de su empresa/bodega y la clave de activación de su suscripción.'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 bg-[#FDE8E8] border border-[#F5C2C7] rounded-md text-[#C42B1C] text-xs"
              >
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">{error}</span>
              </div>
            )}

            {step === 'LOGIN' ? (
              <form onSubmit={(event) => void handleLogin(event)} className="flex flex-col gap-3">
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  Correo de la landing *
                  <div className="relative flex items-center">
                    <Mail size={16} className="absolute left-3 text-[#717783]" />
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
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
                      onChange={(event) => setPassword(event.target.value)}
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
                  {loading ? 'Verificando cuenta…' : 'Continuar'}
                </button>
              </form>
            ) : (
              <form
                onSubmit={(event) => void handleConfigure(event)}
                className="flex flex-col gap-4"
              >
                <div className="flex items-center gap-2 p-3 rounded-md bg-[#E8F5E9] border border-[#C8E6C9] text-xs text-[#107C41]">
                  <CheckCircle2 size={16} />
                  <span>
                    Cuenta verificada: <strong>{preview?.email}</strong> · {preview?.planName}
                  </span>
                </div>

                {preview?.subscriptionStatus === 'pending_review' && (
                  <div className="flex items-start gap-2 p-3 rounded-md bg-[#FFF7E0] border border-[#F2D28B] text-xs text-[#694B00]">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span className="leading-relaxed">
                      El pago está en revisión. La KEY provisional ya está cargada y permite activar el escritorio
                      mientras se decide; si el pago se rechaza, NovusPOS se bloqueará hasta registrar un pago válido.
                    </span>
                  </div>
                )}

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
                      onChange={(event) => setActivationKey(event.target.value.toUpperCase())}
                      placeholder={
                        preview?.subscriptionStatus === 'pending_review'
                          ? 'KEY provisional cargada desde la landing'
                          : 'NVUS-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX'
                      }
                      className="w-full h-10 pl-9 pr-3 rounded-md bg-[#F3F3F3] text-xs font-mono outline-none focus:shadow-[0_0_0_2px_#0067C0]"
                    />
                  </div>
                </label>

                {isReconnect ? (
                  <button
                    type="button"
                    onClick={() => setShowCompany((visible) => !visible)}
                    className="self-start text-[11px] font-semibold text-[#0067C0] hover:underline cursor-pointer"
                  >
                    {showCompany ? 'Ocultar datos de empresa' : 'Editar datos de empresa'}
                  </button>
                ) : null}

                {showCompany && (
                  <CompanyFields
                    value={company}
                    errors={fieldErrors}
                    showPin={!isReconnect || !/^\d{4}$/.test(company.pin)}
                    onChange={(patch) => setCompany((current) => ({ ...current, ...patch }))}
                  />
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('LOGIN')
                      setError(null)
                    }}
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
            )}
          </div>
        </section>
      </div>
      <p className="mt-4 text-[11px] text-[#717783] text-center">
        Datos de cada comercio aislados en una base local con respaldo asociado a su cuenta.
      </p>
    </div>
  )
}
