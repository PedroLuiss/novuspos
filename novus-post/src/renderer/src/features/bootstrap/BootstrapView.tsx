import React, { useState } from 'react'
import type {
  BootstrapCompanyInput,
  BootstrapLoginInput,
  BootstrapLoginResult,
  BootstrapResult,
  CloudAccountPreview
} from '@shared/contracts'
import { AlertCircle } from '../../shared/icons/Icons'
import { bootstrapApi } from './api/bootstrap.api'
import { BootstrapBrandPanel } from './components/BootstrapBrandPanel'
import { BootstrapIntro } from './components/BootstrapIntro'
import { BootstrapConfigureForm, BootstrapLoginForm } from './components/BootstrapAccountForms'
import AuthHeader from '../auth/components/AuthHeader'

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
  onConfigured: (
    credentials: BootstrapLoginInput,
    nodeRole: 'master' | 'satellite'
  ) => Promise<void>
  reauthenticationRequired?: boolean
}

/** Afiliación inicial o revinculación con la cuenta del negocio. */
export const BootstrapView: React.FC<BootstrapViewProps> = ({
  onConfigured,
  reauthenticationRequired = false
}) => {
  const [step, setStep] = useState<'LOGIN' | 'CONFIGURE'>('LOGIN')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [preview, setPreview] = useState<CloudAccountPreview | null>(null)
  const [activationKey, setActivationKey] = useState('')
  const [nodeRole, setNodeRole] = useState<'master' | 'satellite'>('master')
  const [masterAddress, setMasterAddress] = useState('')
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
      const accountPreview = result.preview
      const discoveredMasterAddress = accountPreview.discoveredMasterAddress
      const satelliteCompany: BootstrapCompanyInput = accountPreview.existingCompany
        ? { ...initialCompany, ...accountPreview.existingCompany }
        : {
            ...initialCompany,
            legalName: accountPreview.organizationName || accountPreview.name,
            tradeName: accountPreview.organizationName || accountPreview.name,
            email: accountPreview.email
          }
      setPreview(accountPreview)
      setActivationKey(accountPreview.activationKey ?? '')
      setNodeRole(
        discoveredMasterAddress ? 'satellite' : (accountPreview.existingNodeRole ?? 'master')
      )
      setMasterAddress(discoveredMasterAddress ?? accountPreview.existingMasterAddress ?? '')
      if (accountPreview.existingCompany) {
        setCompany({
          ...initialCompany,
          ...accountPreview.existingCompany,
          email: accountPreview.existingCompany.email || accountPreview.email
        })
      } else {
        setCompany(
          discoveredMasterAddress
            ? satelliteCompany
            : (current) => ({ ...current, email: accountPreview.email })
        )
      }

      if (discoveredMasterAddress) {
        const configured = await bootstrapApi.configure({
          email,
          password,
          activationKey: accountPreview.activationKey ?? '',
          nodeRole: 'satellite',
          masterAddress: discoveredMasterAddress,
          company: satelliteCompany
        })
        if (configured.success) {
          try {
            await onConfigured({ email, password }, 'satellite')
          } catch (activationError) {
            setError(
              activationError instanceof Error
                ? `La terminal se conectó, pero no se pudo abrir la sesión: ${activationError.message}`
                : 'La terminal se conectó, pero no se pudo abrir la sesión local.'
            )
            setStep('CONFIGURE')
          }
          return
        }
        setShowCompany(Boolean(configured.fieldErrors))
        setError(configured.error ?? 'No se pudo conectar con la Caja Maestra.')
        setStep('CONFIGURE')
        return
      }

      setShowCompany(!accountPreview.hasLocalDatabase)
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
        nodeRole,
        masterAddress,
        company
      })
      if (!result.success) {
        setFieldErrors(result.fieldErrors ?? {})
        if (result.fieldErrors) setShowCompany(true)
        setError(result.fieldErrors ? null : (result.error ?? 'No se pudo configurar la cuenta.'))
        return
      }
      configured = true
      await onConfigured({ email, password }, nodeRole)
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
    <>
      <AuthHeader />
      <div className="fixed inset-0 z-0 w-full overflow-x-hidden overflow-y-auto bg-[#F3F3F3] text-[#1B1B1B] select-none">
        <div className="min-h-full w-full flex flex-col items-center justify-start p-3 sm:p-5 pt-14 sm:pt-16">
          <div className="my-auto w-full max-w-[980px] grid md:grid-cols-[300px_minmax(0,1fr)] bg-white rounded-xl shadow-2xl border border-[#D9DEE7] overflow-hidden animate-modal">
            <BootstrapBrandPanel />
            <section>
              <div className="h-1.5 w-full bg-gradient-to-r from-[#0067C0] via-[#0078D4] to-[#107C41]" />
              <div className="p-5 sm:p-6 md:p-8 flex flex-col gap-5">
                <BootstrapIntro
                  step={step}
                  reauthenticationRequired={reauthenticationRequired}
                  isReconnect={isReconnect}
                />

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
                  <BootstrapLoginForm
                    email={email}
                    password={password}
                    loading={loading}
                    onEmailChange={setEmail}
                    onPasswordChange={setPassword}
                    onSubmit={(event) => void handleLogin(event)}
                  />
                ) : (
                  <BootstrapConfigureForm
                    preview={preview}
                    nodeRole={nodeRole}
                    masterAddress={masterAddress}
                    activationKey={activationKey}
                    company={company}
                    fieldErrors={fieldErrors}
                    showCompany={showCompany}
                    loading={loading}
                    isReconnect={isReconnect}
                    onSubmit={(event) => void handleConfigure(event)}
                    onChangeAccount={() => {
                      setStep('LOGIN')
                      setError(null)
                    }}
                    onRoleChange={setNodeRole}
                    onMasterAddressChange={setMasterAddress}
                    onActivationKeyChange={setActivationKey}
                    onToggleCompany={() => setShowCompany((visible) => !visible)}
                    onCompanyChange={(patch) => setCompany((current) => ({ ...current, ...patch }))}
                  />
                )}
              </div>
            </section>
          </div>
          <p className="mt-4 text-[11px] text-[#717783] text-center">
            Datos de cada comercio aislados en una base local con respaldo asociado a su cuenta.
          </p>
        </div>
      </div>
    </>
  )
}
