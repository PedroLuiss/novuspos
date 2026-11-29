import { useEffect, useState } from 'react'
import { businessSectors } from '@/features/auth/data/auth-data'
import { MS } from '@/shared/ui/MS'
import { SelectField, TextField } from '@/shared/ui/FormFields'
import { useProfile } from '../hooks/useProfile'

export function ProfileOverview() {
  const {
    user,
    isSaving,
    isSendingVerification,
    fieldErrors,
    formError,
    successMessage,
    verificationMessage,
    saveProfile,
    sendVerification,
  } = useProfile()

  const [name, setName] = useState(user?.name ?? '')
  const [organizationName, setOrganizationName] = useState(user?.organizationName ?? '')
  const [businessSector, setBusinessSector] = useState(user?.businessSector ?? '')

  useEffect(() => {
    setName(user?.name ?? '')
    setOrganizationName(user?.organizationName ?? '')
    setBusinessSector(user?.businessSector ?? '')
  }, [user?.name, user?.organizationName, user?.businessSector])

  const isVerified = Boolean(user?.emailVerifiedAt)

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <MS name="manage_accounts" className="text-[24px]" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-on-surface">Configuración y Perfil del Comercio</h1>
          <p className="text-xs sm:text-sm text-on-surface-variant">
            Administra los datos comerciales de tu cuenta y el estado de verificación de seguridad.
          </p>
        </div>
      </div>

      <div className="grid gap-6">
        {/* Verification & Security Card */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 p-6 shadow-sm flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-surface-container flex items-center justify-center text-on-surface-variant">
                <MS name="shield" className="text-[20px]" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-on-surface">Seguridad del Correo Electrónico</h2>
                <p className="text-xs text-on-surface-variant font-mono">{user?.email}</p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold self-start sm:self-auto ${
                isVerified
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40'
                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40'
              }`}
            >
              <MS name={isVerified ? 'verified' : 'mark_email_unread'} className="text-[16px]" />
              {isVerified ? 'Correo Verificado' : 'Pendiente de Verificación'}
            </span>
          </div>

          {!isVerified && (
            <div className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-on-surface-variant leading-relaxed">
                <strong className="text-on-surface block font-semibold mb-0.5">
                  Protege tu cuenta y activa tus compras
                </strong>
                Verificar tu correo confirma que eres el legítimo propietario de la licencia comercial y asegura la recepción de comprobantes.
              </div>
              <button
                type="button"
                onClick={sendVerification}
                disabled={isSendingVerification}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition disabled:opacity-60 shrink-0 shadow-xs cursor-pointer"
              >
                <MS name="forward_to_inbox" className="text-[18px]" />
                <span>{isSendingVerification ? 'Enviando enlace…' : 'Enviar enlace de verificación'}</span>
              </button>
            </div>
          )}

          {verificationMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100 text-xs font-medium flex items-center gap-2.5 border border-emerald-200/90 dark:border-emerald-800/60 shadow-xs">
              <MS name="check_circle" className="text-emerald-600 dark:text-emerald-400 text-[20px] shrink-0" />
              <span>{verificationMessage}</span>
            </div>
          )}

          {isVerified && user?.emailVerifiedAt && (
            <p className="text-[11px] text-on-surface-variant flex items-center gap-1">
              <MS name="check" className="text-[14px] text-emerald-600" />
              Verificado el {new Date(user.emailVerifiedAt).toLocaleString('es-VE')}
            </p>
          )}
        </div>

        {/* Business & Personal Info Form */}
        <form
          className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 p-6 sm:p-7 shadow-sm flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            saveProfile({
              name,
              organization_name: organizationName,
              business_sector: businessSector || null,
            })
          }}
        >
          <div className="flex items-center gap-2.5">
            <MS name="store" className="text-primary text-[22px]" />
            <div>
              <h2 className="text-base font-bold text-on-surface">Información Comercial</h2>
              <span className="text-xs text-on-surface-variant">Datos que identifican tu negocio en reportes y tickets</span>
            </div>
          </div>

          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-50/90 dark:bg-rose-950/30 border border-rose-200/90 dark:border-rose-800/60 text-rose-900 dark:text-rose-100 text-xs font-medium flex items-center gap-2.5 shadow-xs" role="alert">
              <MS name="error" className="text-rose-600 dark:text-rose-400 text-[20px] shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/30 border border-emerald-200/90 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-100 text-xs font-medium flex items-center gap-2.5 shadow-xs" role="status">
              <MS name="check_circle" className="text-emerald-600 dark:text-emerald-400 text-[20px] shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              id="profileName"
              label="Nombre y Apellido del Titular"
              icon="person"
              value={name}
              onChange={setName}
              error={fieldErrors.name?.[0]}
              disabled={isSaving}
              required
            />
            <TextField
              id="profileBusiness"
              label="Nombre de tu Negocio / Establecimiento"
              icon="storefront"
              value={organizationName}
              onChange={setOrganizationName}
              error={fieldErrors.organization_name?.[0]}
              disabled={isSaving}
              required
            />
            <SelectField
              id="profileSector"
              label="Rubro o Tipo de Comercio"
              icon="category"
              value={businessSector}
              onChange={setBusinessSector}
              error={fieldErrors.business_sector?.[0]}
              disabled={isSaving}
              options={[{ value: '', label: 'Selecciona el tipo de comercio' }, ...businessSectors]}
            />
            <TextField
              id="profileEmail"
              label="Correo Electrónico (Principal)"
              icon="mail"
              type="email"
              value={user?.email ?? ''}
              onChange={() => {}}
              disabled
              helper="El correo principal está vinculado a tu licencia y no puede modificarse directamente."
            />
          </div>

          <div className="pt-3 border-t border-outline-variant/40 flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-white font-semibold text-xs hover:bg-primary/90 transition-all disabled:opacity-60 shadow-xs cursor-pointer"
            >
              <MS name="save" className="text-[18px]" />
              <span>{isSaving ? 'Guardando cambios…' : 'Guardar información'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
