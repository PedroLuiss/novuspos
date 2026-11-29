import { useState } from 'react'
import { MS } from '@/shared/ui/MS'
import { TextField } from '@/shared/ui/FormFields'
import { adminPrimaryButton, adminSecondaryButton } from '@/features/admin/core/lib/adminStyles'
import type { AdminCreateUserPayload } from '../types'
import { AdminModal } from '@/features/admin/core/ui/AdminUi'

interface Props {
  busy: boolean
  onClose: () => void
  onCreate: (payload: AdminCreateUserPayload) => void
}

const INITIAL: AdminCreateUserPayload = {
  name: '',
  email: '',
  password: '',
  businessName: '',
  businessType: '',
}

const COMMON_BUSINESS_TYPES = [
  'Restaurante / Café',
  'Retail / Ropa',
  'Supermercado / Bodega',
  'Farmacia',
  'Ferretería',
  'Servicios Generales',
]

export function UserCreateModal({ busy, onClose, onCreate }: Props) {
  const [form, setForm] = useState<AdminCreateUserPayload>(INITIAL)
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$'
    let generated = ''
    for (let i = 0; i < 12; i++) {
      generated += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    setForm((prev) => ({ ...prev, password: generated }))
    setConfirm(generated)
    setShowPassword(true)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError(null)

    if (!form.name.trim() || !form.email.trim() || !form.businessName.trim()) {
      setLocalError('Por favor completa todos los campos obligatorios.')
      return
    }

    if (form.password.length < 8 || form.password.length > 20) {
      setLocalError('La contraseña debe tener entre 8 y 20 caracteres.')
      return
    }
    if (form.password !== confirm) {
      setLocalError('Las contraseñas no coinciden.')
      return
    }
    onCreate(form)
  }

  return (
    <AdminModal
      wide
      title="Registrar Nuevo Comercio"
      subtitle="Crea una cuenta comercial para gestionar su suscripción, módulos y pagos desde el panel."
      onClose={() => {
        if (!busy) onClose()
      }}
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <button type="button" onClick={onClose} disabled={busy} className={adminSecondaryButton}>
            Cancelar
          </button>
          <button
            type="submit"
            form="admin-user-create-form"
            disabled={busy}
            className={adminPrimaryButton}
          >
            <MS name="person_add" className="text-[18px]" />
            <span>{busy ? 'Creando cuenta…' : 'Crear comercio'}</span>
          </button>
        </div>
      }
    >
      <form id="admin-user-create-form" className="flex flex-col gap-4 py-1" onSubmit={submit}>
        {localError && (
          <div className="flex items-center gap-2 rounded-lg bg-error/10 border border-error/20 p-2.5 text-xs text-error font-medium">
            <MS name="error" className="text-[18px] shrink-0" />
            <span>{localError}</span>
          </div>
        )}

        {/* Section 1: Business info */}
        <div className="rounded-xl border border-outline-variant/60 bg-surface-container-low/40 p-3.5 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-on-surface uppercase tracking-wider">
            <MS name="storefront" className="text-[18px] text-primary" />
            <span>Información del Establecimiento</span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              id="admin-new-user-business"
              label="Nombre del comercio / Razón social"
              icon="storefront"
              placeholder="Ej. Comercial Los Andes C.A."
              value={form.businessName}
              onChange={(businessName) => setForm({ ...form, businessName })}
              required
            />
            <div>
              <TextField
                id="admin-new-user-type"
                label="Rubro o Tipo de Comercio"
                icon="category"
                placeholder="Ej. Restaurante, Retail, Farmacia…"
                value={form.businessType ?? ''}
                onChange={(businessType) => setForm({ ...form, businessType })}
              />
              <div className="flex flex-wrap gap-1 mt-1.5">
                {COMMON_BUSINESS_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, businessType: type }))}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-white hover:bg-sky-50 text-slate-600 hover:text-sky-700 transition border border-slate-200 hover:border-sky-300 font-medium"
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Contact info */}
        <div className="rounded-xl border border-outline-variant/60 bg-surface-container-low/40 p-3.5 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-on-surface uppercase tracking-wider">
            <MS name="person" className="text-[18px] text-primary" />
            <span>Titular o Administrador</span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              id="admin-new-user-name"
              label="Nombre completo del titular"
              icon="person"
              placeholder="Ej. Juan Pérez"
              value={form.name}
              onChange={(name) => setForm({ ...form, name })}
              required
            />
            <TextField
              id="admin-new-user-email"
              label="Correo electrónico corporativo"
              icon="mail"
              type="email"
              placeholder="contacto@comercio.com"
              value={form.email}
              onChange={(email) => setForm({ ...form, email })}
              required
            />
          </div>
        </div>

        {/* Section 3: Credentials */}
        <div className="rounded-xl border border-outline-variant/60 bg-surface-container-low/40 p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-on-surface uppercase tracking-wider">
              <MS name="lock" className="text-[18px] text-primary" />
              <span>Contraseña de Acceso</span>
            </div>
            <button
              type="button"
              onClick={generatePassword}
              className="text-xs text-primary hover:underline flex items-center gap-1 font-medium cursor-pointer"
            >
              <MS name="auto_mode" className="text-[15px]" />
              <span>Generar contraseña segura</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="relative">
              <TextField
                id="admin-new-user-password"
                label="Contraseña (8 a 20 caracteres)"
                icon="lock"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(password) => setForm({ ...form, password })}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-8 text-on-surface-variant hover:text-on-surface"
                tabIndex={-1}
              >
                <MS name={showPassword ? 'visibility_off' : 'visibility'} className="text-[18px]" />
              </button>
            </div>
            <div>
              <TextField
                id="admin-new-user-confirm"
                label="Confirmar contraseña"
                icon="lock"
                type={showPassword ? 'text' : 'password'}
                value={confirm}
                onChange={setConfirm}
                required
              />
            </div>
          </div>
          <p className="text-[11px] text-on-surface-variant">
            Se enviará confirmación al correo indicado o el titular podrá iniciar sesión de inmediato con estas credenciales.
          </p>
        </div>
      </form>
    </AdminModal>
  )
}
