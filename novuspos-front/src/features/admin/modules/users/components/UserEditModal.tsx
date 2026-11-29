import { useEffect, useState } from 'react'
import { MS } from '@/shared/ui/MS'
import { TextField } from '@/shared/ui/FormFields'
import { adminInput, adminPrimaryButton, adminSecondaryButton } from '@/features/admin/core/lib/adminStyles'
import type { AdminUser, UserPatch } from '../types'
import { AdminAvatar, AdminBadge, AdminModal } from '@/features/admin/core/ui/AdminUi'
import { formatAdminDate, statusLabels, subscriptionTone } from '@/features/admin/core/lib/adminFormatters'
import { adminService } from '@/features/admin/core/services/adminService'
import type { PlanOption } from '@/shared/services/plans/types'

interface Props {
  user: AdminUser
  busy: boolean
  onClose: () => void
  onSave: (patch: UserPatch) => void
  onSubscription: (planId: string, active: boolean) => void
  onDelete?: () => void
}

export function UserEditModal({ user, busy, onClose, onSave, onSubscription, onDelete }: Props) {
  const [patch, setPatch] = useState<UserPatch>({
    name: user.name,
    email: user.email,
    businessName: user.businessName,
    businessType: user.businessType,
  })

  const [plans, setPlans] = useState<PlanOption[]>([])
  const [plansLoading, setPlansLoading] = useState(true)
  const [planId, setPlanId] = useState(user.planId || '')
  const [newPassword, setNewPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'info' | 'subscription' | 'security'>('info')

  useEffect(() => {
    let active = true
    adminService
      .listPlans()
      .then((data) => {
        if (!active) return
        setPlans(data.filter((p) => p.active))
        if (!user.planId && data.length > 0) {
          setPlanId(data[0].id)
        }
      })
      .catch(() => { })
      .finally(() => {
        if (active) setPlansLoading(false)
      })
    return () => {
      active = false
    }
  }, [user.planId])

  const inactive = user.subscriptionStatus === 'inactive'
  const alreadyActive = user.subscriptionStatus === 'active'

  const handleSaveInfo = (event: React.FormEvent) => {
    event.preventDefault()
    const payload: UserPatch = { ...patch }
    if (newPassword.trim()) {
      if (newPassword.length < 8) {
        setPasswordNotice('La contraseña debe tener al menos 8 caracteres.')
        return
      }
      payload.password = newPassword.trim()
    }
    onSave(payload)
  }

  return (
    <AdminModal
      wide
      title="Gestión del Comercio"
      subtitle={`ID: ${user.id} · ${user.email}`}
      onClose={() => {
        if (!busy) onClose()
      }}
      footer={
        <div className="flex flex-wrap items-center justify-between w-full gap-2">
          {onDelete ? (
            <button
              type="button"
              disabled={busy}
              onClick={onDelete}
              className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 px-2.5 py-1.5 rounded-lg border border-red-200 transition cursor-pointer"
            >
              <MS name="delete_forever" className="text-[16px]" />
              <span>Eliminar comercio</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className={adminSecondaryButton}>
              Cerrar
            </button>
            <button
              type="submit"
              form="admin-user-edit-form"
              disabled={busy}
              className={adminPrimaryButton}
            >
              <MS name="save" className="text-[17px]" />
              <span>{busy ? 'Guardando…' : 'Guardar cambios'}</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-3 py-1">
        {/* User Summary Header Header */}
        <div className="flex items-center justify-between gap-3 rounded-xl bg-surface-container p-3 border border-outline-variant/50">
          <div className="flex items-center gap-3 min-w-0">
            <AdminAvatar name={user.businessName} tone="secondary" />
            <div className="min-w-0 flex-1">
              <span className="block truncate font-bold text-sm text-on-surface">
                {user.businessName}
              </span>
              <span className="block text-xs text-on-surface-variant truncate">
                {user.name} &bull; {user.businessType || 'Comercio general'}
              </span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <AdminBadge tone={subscriptionTone(user.subscriptionStatus)}>
              {statusLabels[user.subscriptionStatus]}
            </AdminBadge>
            <span className="text-[10px] text-outline font-mono">
              Miembro desde {formatAdminDate(user.joinedAt)}
            </span>
          </div>
        </div>

        {/* Modal Section Tabs */}
        <div className="flex items-center gap-1 border-b border-outline-variant/40 pb-1">
          <button
            type="button"
            onClick={() => setActiveTab('info')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${activeTab === 'info'
                ? 'bg-primary/10 text-primary border border-primary/20'
                : 'text-on-surface-variant hover:text-on-surface'
              }`}
          >
            <MS name="storefront" className="text-[16px]" />
            <span>Datos del Comercio</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('subscription')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${activeTab === 'subscription'
                ? 'bg-primary/10 text-primary border border-primary/20'
                : 'text-on-surface-variant hover:text-on-surface'
              }`}
          >
            <MS name="card_membership" className="text-[16px]" />
            <span>Suscripción y Plan</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${activeTab === 'security'
                ? 'bg-primary/10 text-primary border border-primary/20'
                : 'text-on-surface-variant hover:text-on-surface'
              }`}
          >
            <MS name="lock_reset" className="text-[16px]" />
            <span>Seguridad y Contraseña</span>
          </button>
        </div>

        {/* Form Container */}
        <form id="admin-user-edit-form" className="flex flex-col gap-3" onSubmit={handleSaveInfo}>
          {/* TAB 1: Business Information */}
          {activeTab === 'info' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField
                id="admin-user-business"
                label="Nombre del comercio / empresa"
                icon="storefront"
                value={patch.businessName}
                onChange={(businessName) => setPatch({ ...patch, businessName })}
                required
              />
              <TextField
                id="admin-user-type"
                label="Rubro o sector comercial"
                icon="category"
                placeholder="Ej: Bodegón, Farmacia, Ferretería"
                value={patch.businessType}
                onChange={(businessType) => setPatch({ ...patch, businessType })}
              />
              <TextField
                id="admin-user-name"
                label="Nombre del dueño o contacto"
                icon="person"
                value={patch.name}
                onChange={(name) => setPatch({ ...patch, name })}
                required
              />
              <TextField
                id="admin-user-email"
                label="Correo electrónico"
                icon="mail"
                type="email"
                value={patch.email}
                onChange={(email) => setPatch({ ...patch, email })}
                required
              />
            </div>
          )}

          {/* TAB 2: Subscription Management */}
          {activeTab === 'subscription' && (
            <div className="flex flex-col gap-3 rounded-xl border border-outline-variant/50 p-3 bg-surface-container-lowest">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant/30 pb-2">
                <div>
                  <span className="text-xs font-bold text-on-surface uppercase tracking-wider block">
                    Control de Suscripción
                  </span>
                  <span className="text-[11px] text-on-surface-variant">
                    {user.startedAt || user.renewsAt
                      ? `Inició: ${user.startedAt ? formatAdminDate(user.startedAt) : '—'} · Próxima renovación: ${user.renewsAt ? formatAdminDate(user.renewsAt) : '—'}`
                      : 'Sin historial previo de fechas.'}
                  </span>
                </div>
                <AdminBadge tone={subscriptionTone(user.subscriptionStatus)}>
                  {statusLabels[user.subscriptionStatus]}
                </AdminBadge>
              </div>

              {/* Dynamic Plans Select */}
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-on-surface">Plan asignado</span>
                <select
                  value={planId}
                  onChange={(event) => setPlanId(event.target.value)}
                  aria-label="Plan del usuario"
                  className={`${adminInput} text-xs`}
                  disabled={plansLoading}
                >
                  {plans.length === 0 ? (
                    <option value={user.planId || 'novus-mensual'}>
                      {user.planName || 'Plan Predeterminado'}
                    </option>
                  ) : (
                    plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {p.currency} {p.price} ({p.interval === 'year' ? 'Anual' : 'Mensual'})
                      </option>
                    ))
                  )}
                </select>
              </label>

              <div className="rounded-lg bg-surface-container-low p-2.5 text-xs text-on-surface-variant leading-relaxed border border-outline-variant/40">
                <p>
                  <strong>Pausa temporal:</strong> Si desactivas la suscripción, se conservará la fecha de pago y el vencimiento original. Al reactivar, el cliente recupera acceso sin perder sus días pagados.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={busy || alreadyActive}
                  onClick={() => onSubscription(planId, true)}
                  className={`${adminPrimaryButton} bg-[#107C41] hover:bg-[#0E6C38] border-[#107C41] text-xs py-1.5 px-3`}
                >
                  <MS name="check_circle" className="text-[16px]" />
                  <span>Activar suscripción ahora</span>
                </button>

                <button
                  type="button"
                  disabled={busy || inactive}
                  onClick={() => onSubscription(planId, false)}
                  className={`${adminSecondaryButton} text-xs py-1.5 px-3`}
                >
                  <MS name="pause_circle" className="text-[16px]" />
                  <span>Pausar suscripción</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: Security & Password Reset */}
          {activeTab === 'security' && (
            <div className="flex flex-col gap-3 rounded-xl border border-outline-variant/50 p-3 bg-surface-container-lowest">
              <div>
                <span className="text-xs font-bold text-on-surface uppercase tracking-wider block">
                  Restablecer Contraseña de Acceso
                </span>
                <span className="text-[11px] text-on-surface-variant">
                  Si el cliente olvidó su clave, puedes definir una nueva contraseña aquí y pulsar "Guardar cambios".
                </span>
              </div>

              {passwordNotice && (
                <div className="p-3.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/90 dark:border-amber-800/60 text-amber-900 dark:text-amber-100 text-xs font-medium flex items-center gap-2.5 shadow-xs">
                  <MS name="warning" className="text-amber-600 dark:text-amber-400 text-[18px] shrink-0" />
                  <span>{passwordNotice}</span>
                </div>
              )}

              <div className="relative">
                <TextField
                  id="admin-user-new-password"
                  label="Nueva contraseña para el usuario"
                  icon="lock"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Mínimo 8 caracteres (dejar en blanco para no cambiar)"
                  value={newPassword}
                  onChange={(pwd) => {
                    setNewPassword(pwd)
                    setPasswordNotice(null)
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-8 text-outline hover:text-on-surface cursor-pointer"
                >
                  <MS name={showPassword ? 'visibility_off' : 'visibility'} className="text-[18px]" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const temp = `Novus#${Math.floor(1000 + Math.random() * 9000)}`
                    setNewPassword(temp)
                    setShowPassword(true)
                  }}
                  className="inline-flex items-center gap-1 text-xs text-primary font-semibold hover:underline cursor-pointer"
                >
                  <MS name="shuffle" className="text-[14px]" /> Generar clave temporal sugerida
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </AdminModal>
  )
}
