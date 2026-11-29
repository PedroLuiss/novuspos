import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { MS } from '@/shared/ui/MS'
import { TextField } from '@/shared/ui/FormFields'
import { apiClient } from '@/shared/services/apiClient'
import { EXCHANGE_RATE_ENDPOINTS } from '@/shared/services/endpoints'
import { adminService } from '@/features/admin/core/services/adminService'
import { adminInput, adminPrimaryButton, adminSecondaryButton } from '@/features/admin/core/lib/adminStyles'
import type { AdminCreatePaymentPayload, UserOption } from '../types'
import type { PlanOption } from '@/shared/services/plans/types'
import type { PaymentMethodOption } from '@/shared/services/payment-methods/types'
import { AdminModal } from '@/features/admin/core/ui/AdminUi'
import { Skeleton } from '@/shared/ui/Skeleton'

type ExchangeRate = { rate: number; currency: string; date: string; source?: string; fallback?: boolean }

interface Props {
  busy: boolean
  methods: PaymentMethodOption[]
  onClose: () => void
  onCreate: (payload: AdminCreatePaymentPayload) => void
}

function formatBs(amount: number): string {
  return new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)
}

export function PaymentCreateModal({ busy, methods, onClose, onCreate }: Props) {
  const [users, setUsers] = useState<UserOption[]>([])
  const [plans, setPlans] = useState<PlanOption[]>([])
  const [loading, setLoading] = useState(true)
  const [exchangeRate, setExchangeRate] = useState<ExchangeRate | null>(null)
  const [userSearch, setUserSearch] = useState('')
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [proofPreview, setProofPreview] = useState<string | null>(null)

  const [form, setForm] = useState<AdminCreatePaymentPayload>({
    userId: '',
    planId: '',
    amount: undefined,
    currency: 'USD',
    method: methods[0]?.id ?? 'transferencia',
    reference: '',
    bank: '',
    paidAt: new Date().toISOString().slice(0, 10),
    status: 'approved',
    note: '',
    proofDataUrl: undefined,
  })

  useEffect(() => {
    let active = true
    Promise.all([
      adminService.listUserOptions({ withoutActiveSubscription: true }),
      adminService.listPlans(),
      apiClient.get<ExchangeRate>(EXCHANGE_RATE_ENDPOINTS.today, { auth: false }).catch(() => null),
    ])
      .then(([u, p, rate]) => {
        if (!active) return
        setUsers(u)
        setPlans(p.filter((plan) => plan.active))
        setExchangeRate(rate)
        setForm((current) => ({
          ...current,
          userId: current.userId || u[0]?.id || '',
          planId: current.planId || p.find((plan) => plan.active)?.id || p[0]?.id || '',
          method: current.method || methods[0]?.id || 'transferencia',
        }))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [methods])

  useEffect(() => {
    const plan = plans.find((p) => p.id === form.planId)
    if (plan) setForm((current) => ({ ...current, amount: plan.price, currency: plan.currency }))
  }, [form.planId, plans])

  useEffect(() => {
    if (!userMenuOpen) return
    const onPointerDown = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) setUserMenuOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [userMenuOpen])

  const selectedUser = useMemo(() => users.find((u) => u.id === form.userId) ?? null, [users, form.userId])
  const filteredUsers = useMemo(() => {
    const needle = userSearch.trim().toLowerCase()
    if (!needle) return users
    return users.filter((u) => [u.businessName, u.name, u.email].join(' ').toLowerCase().includes(needle))
  }, [users, userSearch])

  const bsAmount = useMemo(() => {
    if (!exchangeRate?.rate || form.amount === undefined || form.amount === null || Number.isNaN(Number(form.amount)))
      return null
    return Number(form.amount) * exchangeRate.rate
  }, [exchangeRate, form.amount])

  const handleProofChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('Por favor selecciona un archivo de imagen (PNG, JPG o WebP).')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      setProofPreview(result)
      setForm((current) => ({ ...current, proofDataUrl: result }))
    }
    reader.readAsDataURL(file)
  }

  const removeProof = () => {
    setProofPreview(null)
    setForm((current) => ({ ...current, proofDataUrl: undefined }))
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.userId) return
    onCreate({
      ...form,
      amount: form.amount === undefined ? undefined : Number(form.amount),
      note: form.note?.trim() || undefined,
      bank: form.bank?.trim() || undefined,
    })
  }

  return (
    <AdminModal
      wide
      title="Registrar pago manual"
      subtitle="Registra la acreditación de una suscripción y activa el servicio para el comercio de inmediato."
      onClose={() => {
        if (!busy) onClose()
      }}
      footer={
        <>
          <button type="button" onClick={onClose} className={adminSecondaryButton}>
            Cancelar
          </button>
          <button
            type="submit"
            form="admin-payment-create-form"
            disabled={busy || loading || !form.userId}
            className={adminPrimaryButton}
          >
            <MS name="check_circle" className="text-[18px]" />
            <span>{busy ? 'Registrando…' : 'Registrar y procesar pago'}</span>
          </button>
        </>
      }
    >
      <form id="admin-payment-create-form" className="flex flex-col gap-3 py-1" onSubmit={submit}>
        {loading ? (
          <div
            className="grid grid-cols-1 gap-3 md:grid-cols-2"
            role="status"
            aria-label="Cargando formulario de pago"
          >
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {/* User Selector with Real-time Search */}
            <div className="flex flex-col gap-1 md:col-span-2" ref={userMenuRef}>
              <span className="text-xs font-semibold text-on-surface uppercase tracking-wider">
                Comercio / Usuario <span className="text-red-500">*</span>
              </span>
              <div className="relative">
                <MS name="storefront" className="absolute left-3 top-2.5 text-outline text-[18px]" />
                <input
                  className={`${adminInput} pl-9 pr-9 text-xs`}
                  value={
                    userMenuOpen
                      ? userSearch
                      : selectedUser
                      ? `${selectedUser.businessName} — ${selectedUser.email}`
                      : ''
                  }
                  onChange={(e) => {
                    setUserSearch(e.target.value)
                    setUserMenuOpen(true)
                    if (form.userId) setForm((current) => ({ ...current, userId: '' }))
                  }}
                  onFocus={() => {
                    setUserMenuOpen(true)
                    setUserSearch('')
                  }}
                  placeholder="Buscar por comercio, nombre o correo…"
                  aria-label="Buscar usuario"
                  autoComplete="off"
                />
                <button
                  type="button"
                  className="absolute right-2 top-2 text-on-surface-variant cursor-pointer p-0.5"
                  onClick={() => setUserMenuOpen((open) => !open)}
                  aria-label="Mostrar usuarios"
                >
                  <MS name={userMenuOpen ? 'expand_less' : 'expand_more'} className="text-[20px]" />
                </button>

                {userMenuOpen && (
                  <div className="absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-outline-variant/60 bg-surface-container-lowest shadow-xl">
                    {filteredUsers.length === 0 ? (
                      <div className="p-3 text-xs text-on-surface-variant">
                        No se encontraron usuarios coincidentes.
                      </div>
                    ) : (
                      filteredUsers.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          className={`w-full px-3 py-2 text-left hover:bg-surface-container transition flex items-center justify-between cursor-pointer border-b border-outline-variant/20 last:border-0 ${
                            form.userId === u.id ? 'bg-primary/10 text-primary' : ''
                          }`}
                          onClick={() => {
                            setForm((current) => ({ ...current, userId: u.id }))
                            setUserSearch('')
                            setUserMenuOpen(false)
                          }}
                        >
                          <div>
                            <div className="font-semibold text-xs text-on-surface">{u.businessName}</div>
                            <div className="text-[11px] text-on-surface-variant">{u.name} &bull; {u.email}</div>
                          </div>
                          <span className="text-[11px] font-mono text-outline">ID: {u.id}</span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
              {!form.userId && (
                <span className="text-[11px] text-amber-600">
                  Selecciona el comercio para asociar la suscripción.
                </span>
              )}
            </div>

            {/* Plan */}
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-on-surface uppercase tracking-wider">
                Plan de suscripción <span className="text-red-500">*</span>
              </span>
              <select
                className={`${adminInput} text-xs`}
                value={form.planId}
                onChange={(e) => setForm({ ...form, planId: e.target.value })}
                required
              >
                <option value="" disabled>Selecciona un plan</option>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.currency} {p.price} ({p.interval === 'year' ? 'Anual' : 'Mensual'})
                  </option>
                ))}
              </select>
            </label>

            {/* Method */}
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-on-surface uppercase tracking-wider">
                Método de cobro <span className="text-red-500">*</span>
              </span>
              <select
                className={`${adminInput} text-xs`}
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value })}
                required
              >
                {methods.filter((m) => m.active).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>

            {/* Reference */}
            <TextField
              id="admin-payment-ref"
              label="Número de referencia"
              icon="tag"
              value={form.reference}
              onChange={(reference) => setForm({ ...form, reference })}
              placeholder="Ej: 98451230"
              required
            />

            {/* Bank */}
            <TextField
              id="admin-payment-bank"
              label="Banco emisor / destino"
              icon="account_balance"
              value={form.bank ?? ''}
              onChange={(bank) => setForm({ ...form, bank })}
              placeholder="Ej: Banesco, Mercantil, Zelle, etc."
            />

            {/* Date */}
            <TextField
              id="admin-payment-date"
              label="Fecha del pago"
              icon="calendar_month"
              type="date"
              value={form.paidAt}
              onChange={(paidAt) => setForm({ ...form, paidAt })}
              required
            />

            {/* Status */}
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-on-surface uppercase tracking-wider">
                Estado inicial <span className="text-red-500">*</span>
              </span>
              <select
                className={`${adminInput} text-xs`}
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as 'approved' | 'pending' })
                }
                required
              >
                <option value="approved">Aprobado (activa la suscripción inmediatamente)</option>
                <option value="pending">Pendiente de revisión</option>
              </select>
            </label>

            {/* Amount with BCV exchange rate preview */}
            <div className="flex flex-col gap-1 md:col-span-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextField
                  id="admin-payment-amount"
                  label="Monto declarado (USD)"
                  icon="attach_money"
                  type="number"
                  value={String(form.amount ?? '')}
                  onChange={(amount) =>
                    setForm({ ...form, amount: amount === '' ? undefined : Number(amount) })
                  }
                  required
                />

                <div className="rounded-xl bg-surface-container-low p-2.5 border border-outline-variant/30 flex flex-col justify-center">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                      Equivalente en Bolívares
                    </span>
                    <span className="font-mono font-bold text-sm text-primary">
                      {bsAmount !== null ? `Bs. ${formatBs(bsAmount)}` : '—'}
                    </span>
                  </div>
                  <p className="text-[10px] text-outline mt-1 font-mono">
                    {exchangeRate
                      ? `Tasa BCV del día: Bs. ${formatBs(exchangeRate.rate)} por USD.`
                      : 'Cargando tasa de cambio oficial…'}
                  </p>
                </div>
              </div>
            </div>

            {/* Proof of payment attachment */}
            <div className="flex flex-col gap-1 md:col-span-2">
              <span className="text-xs font-semibold text-on-surface uppercase tracking-wider">
                Comprobante de pago (Opcional - Imagen o captura)
              </span>
              <div className="rounded-xl border border-dashed border-outline-variant/70 p-3 bg-surface-container-lowest flex flex-col items-center justify-center gap-2">
                {proofPreview ? (
                  <div className="flex items-center gap-3 w-full">
                    <img
                      src={proofPreview}
                      alt="Vista previa de comprobante"
                      className="w-16 h-16 rounded-lg object-cover border border-outline-variant/50"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="text-xs font-semibold text-on-surface block">
                        Comprobante adjuntado con éxito
                      </span>
                      <span className="text-[11px] text-emerald-600 font-mono block">
                        Listo para registrar
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={removeProof}
                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition cursor-pointer"
                      title="Quitar comprobante"
                    >
                      <MS name="delete" className="text-[18px]" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1.5 py-1 text-center">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleProofChange}
                      className="hidden"
                      id="admin-payment-proof-upload"
                    />
                    <label
                      htmlFor="admin-payment-proof-upload"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-outline-variant/60 text-xs font-semibold text-primary hover:bg-surface-container transition cursor-pointer"
                    >
                      <MS name="add_photo_alternate" className="text-[16px]" />
                      <span>Subir captura / comprobante</span>
                    </label>
                    <span className="text-[11px] text-outline">Formatos soportados: PNG, JPG, WebP</span>
                  </div>
                )}
              </div>
            </div>

            {/* Note */}
            <div className="md:col-span-2">
              <TextField
                id="admin-payment-note"
                label="Nota interna (opcional)"
                icon="notes"
                value={form.note ?? ''}
                onChange={(note) => setForm({ ...form, note })}
                placeholder="Ejemplo: Cliente transfirió por pago móvil desde cuenta de Banesco"
              />
            </div>
          </div>
        )}
      </form>
    </AdminModal>
  )
}
