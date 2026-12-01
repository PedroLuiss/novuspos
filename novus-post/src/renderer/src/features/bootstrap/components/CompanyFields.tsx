import React from 'react'
import {
  CURRENCY_OPTIONS,
  TAX_ID_TYPE_OPTIONS,
  type BootstrapCompanyInput,
  type BootstrapCompanyFieldErrors,
  type CurrencyCode,
  type TaxIdType
} from '@shared/contracts'

interface CompanyFieldsProps {
  value: BootstrapCompanyInput
  onChange: (patch: Partial<BootstrapCompanyInput>) => void
  errors?: BootstrapCompanyFieldErrors
  /** En revinculación el PIN ya existe en la SQLite local y no se reemplaza. */
  showPin?: boolean
}

const inputClass =
  'w-full h-9 px-3 rounded-md bg-[#F3F3F3] text-xs text-[#1B1B1B] placeholder:text-[#888] border border-transparent focus:bg-white focus:shadow-[0_0_0_2px_#0067C0] outline-none transition-all'
const labelClass = 'text-[11px] font-semibold text-[#1B1B1B] flex flex-col gap-1'
const sectionTitleClass =
  'text-[10px] font-extrabold uppercase tracking-wide text-[#0067C0] border-b border-[#E5E5E5] pb-1'

/** Datos de empresa/bodega equivalentes a los del módulo Ajustes del escritorio. */
export const CompanyFields: React.FC<CompanyFieldsProps> = ({
  value,
  onChange,
  errors = {},
  showPin = true
}) => {
  const controlClass = (hasError: boolean): string =>
    `${inputClass}${hasError ? ' border-[#C42B1C] bg-[#FEF2F2]' : ''}`

  const fieldError = (key: keyof BootstrapCompanyInput): React.ReactElement | null => {
    const message = errors[key]
    return message ? (
      <span
        id={`company-${key}-error`}
        role="alert"
        className="text-[10px] font-medium text-[#C42B1C]"
      >
        {message}
      </span>
    ) : null
  }

  const field = (
    key: keyof BootstrapCompanyInput,
    label: string,
    placeholder = ''
  ): React.ReactElement => (
    <label className={labelClass}>
      {label}
      <input
        className={controlClass(Boolean(errors[key]))}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `company-${key}-error` : undefined}
        value={value[key] as string}
        placeholder={placeholder}
        onChange={(event) => onChange({ [key]: event.target.value })}
      />
      {fieldError(key)}
    </label>
  )

  const section = (title: string, children: React.ReactNode): React.ReactElement => (
    <section className="flex flex-col gap-2">
      <h4 className={sectionTitleClass}>{title}</h4>
      {children}
    </section>
  )

  return (
    <div className="flex flex-col gap-3 max-h-[46vh] overflow-y-auto pr-1">
      <p className="text-[10px] text-[#5C5C5C]">
        * Obligatorio. Los campos sin asterisco son opcionales, excepto que debe completar la razón
        social o el nombre comercial.
      </p>
      {section(
        'Identidad legal',
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {field('legalName', 'Razón social', 'Comercial Los Andes C.A.')}
            {field('tradeName', 'Nombre comercial', 'Novus Market')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className={labelClass}>
              Tipo de documento *
              <select
                className={controlClass(Boolean(errors.taxIdType))}
                aria-invalid={Boolean(errors.taxIdType)}
                aria-describedby={errors.taxIdType ? 'company-taxIdType-error' : undefined}
                value={value.taxIdType}
                onChange={(event) => onChange({ taxIdType: event.target.value as TaxIdType })}
              >
                {TAX_ID_TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {fieldError('taxIdType')}
            </label>
            {field(
              'taxId',
              value.taxIdType === 'NONE' ? 'N.º de RIF (opcional)' : 'N.º de RIF *',
              'J-00000000-0'
            )}
            {field('taxRegime', 'Régimen tributario', 'Régimen General')}
          </div>
        </>
      )}

      {section(
        'Propietario / representante legal',
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {field('ownerName', 'Nombre del propietario', 'Carlos Morales')}
          {field('ownerTaxId', 'Cédula / RIF del propietario', 'V-12345678')}
        </div>
      )}

      {section(
        'Contacto',
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {field('email', 'Correo electrónico *', 'contacto@negocio.com.ve')}
            {field('website', 'Sitio web', 'https://www.negocio.com.ve')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {field('phone', 'Teléfono fijo', '+58 212-5550199')}
            {field('mobile', 'Celular / WhatsApp', '+58 412-5550199')}
            <label className={labelClass}>
              Moneda de operación *
              <select
                className={controlClass(Boolean(errors.currency))}
                aria-invalid={Boolean(errors.currency)}
                aria-describedby={errors.currency ? 'company-currency-error' : undefined}
                value={value.currency}
                onChange={(event) => onChange({ currency: event.target.value as CurrencyCode })}
              >
                {CURRENCY_OPTIONS.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.code} — {option.label}
                  </option>
                ))}
              </select>
              {fieldError('currency')}
            </label>
          </div>
        </>
      )}

      {section(
        'Domicilio fiscal',
        <>
          {field('address', 'Dirección (avenida, calle y número)', 'Av. Principal, Local 1')}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {field('district', 'Distrito / urbanización', 'El Paraíso')}
            {field('city', 'Ciudad', 'Caracas')}
            {field('state', 'Estado', 'Distrito Capital')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {field('municipality', 'Municipio', 'Libertador')}
            {field('parish', 'Parroquia', 'Altagracia')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {field('country', 'País', 'Venezuela')}
            {field('postalCode', 'Código postal', '1010')}
          </div>
        </>
      )}

      {section(
        'Operación en este equipo',
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {field('branch', 'Bodega / sucursal', 'Sucursal Central')}
          {field('station', 'Estación de caja', 'CAJA-01')}
          {showPin ? field('pin', 'PIN del administrador (4 dígitos) *', '1234') : null}
        </div>
      )}
    </div>
  )
}
