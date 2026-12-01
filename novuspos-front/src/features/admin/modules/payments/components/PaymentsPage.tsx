import { useEffect, useMemo, useState } from 'react'
import { usePaymentMethods } from '@/shared/hooks/usePaymentMethods'
import { paymentMethodLabel, paymentMethodLabels } from '@/shared/services/payment-methods/paymentMethodLabels'
import { MS } from '@/shared/ui/MS'
import { useAdminPayments } from '../hooks/useAdminPayments'
import { formatAdminDate, formatPaymentMoney, paymentTone, statusLabels } from '@/features/admin/core/lib/adminFormatters'
import { adminCompactButton, adminInput, adminPrimaryButton, adminSecondaryButton, adminTd, adminTh } from '@/features/admin/core/lib/adminStyles'
import type { AdminCreatePaymentPayload, AdminPayment, PaymentPageSize } from '../types'
import { PaymentsSkeleton } from './PaymentsSkeleton'
import { AdminAlert, AdminAvatar, AdminBadge, AdminCard, AdminPageHeader, AdminState } from '@/features/admin/core/ui/AdminUi'
import { PaymentCreateModal } from './PaymentCreateModal'
import { PaymentReviewModal } from './PaymentReviewModal'
import { PAYMENT_PAGE_SIZES, PAYMENT_STATUS_CHIPS } from '../constants'

export function PaymentsPage() {
  const {
    payments,
    total,
    page,
    pageSize,
    totalPages,
    summary,
    query,
    isLoading,
    busyId,
    error,
    setSearch,
    setStatus,
    setPageSize,
    setPage,
    resetFilters,
    refresh,
    create,
    review,
  } = useAdminPayments()

  const [searchDraft, setSearchDraft] = useState(query.search)
  const [selected, setSelected] = useState<AdminPayment | null>(null)
  const [creating, setCreating] = useState(false)
  const [creatingBusy, setCreatingBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const { methods } = usePaymentMethods()
  const methodLabels = useMemo(() => paymentMethodLabels(methods), [methods])

  useEffect(() => {
    if (searchDraft === query.search) return
    const timer = window.setTimeout(() => setSearch(searchDraft), 300)
    return () => window.clearTimeout(timer)
  }, [searchDraft, query.search, setSearch])

  // Auto-dismiss notices after 6s
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 6000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const copyRef = (ref: string, id: string) => {
    if (!ref) return
    navigator.clipboard.writeText(ref)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const clearFilters = () => {
    setSearchDraft('')
    resetFilters()
  }

  const first = total > 0 ? (page - 1) * pageSize + 1 : 0
  const last = total > 0 ? Math.min(page * pageSize, total) : 0
  const hasFilters = Boolean(query.search || query.status !== 'all')

  if (isLoading && payments.length === 0) return <PaymentsSkeleton />

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        eyebrow="Cobranza y Suscripciones"
        title="Centro de Control de Pagos"
        description="Audita cada comprobante reportado por tus clientes, verifica la acreditación bancaria y activa las suscripciones."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => refresh()}
              title="Refrescar listado"
              className="w-9 h-9 rounded-lg border border-outline-variant/60 bg-surface flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-surface-container transition cursor-pointer"
            >
              <MS name="refresh" className={`text-[19px] ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <a href="/administracion" className={adminSecondaryButton}>
              <MS name="arrow_back" className="text-[17px]" /> Resumen
            </a>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className={adminPrimaryButton}
            >
              <MS name="add_card" className="text-[18px]" /> Registrar pago manual
            </button>
          </div>
        }
      />

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Pending Review Card */}
        <div
          onClick={() => setStatus('pending')}
          className={`cursor-pointer rounded-xl border p-3.5 flex items-center justify-between transition-all shadow-2xs hover:shadow-sm ${
            query.status === 'pending'
              ? 'border-amber-400 bg-amber-50/70 ring-2 ring-amber-400/20'
              : 'border-outline-variant/50 bg-surface-container-lowest hover:border-amber-300'
          }`}
        >
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
              Por Aprobar
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-bold font-mono text-amber-900">{summary.pending}</span>
              {summary.pending > 0 && (
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-amber-200/80 text-amber-900 px-1.5 py-0.5 rounded animate-pulse">
                  Requiere atención
                </span>
              )}
            </div>
          </div>
          <span className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 flex items-center justify-center shrink-0">
            <MS name="pending_actions" className="text-[22px]" />
          </span>
        </div>

        {/* Approved Card */}
        <div
          onClick={() => setStatus('approved')}
          className={`cursor-pointer rounded-xl border p-3.5 flex items-center justify-between transition-all shadow-2xs hover:shadow-sm ${
            query.status === 'approved'
              ? 'border-emerald-400 bg-emerald-50/70 ring-2 ring-emerald-400/20'
              : 'border-outline-variant/50 bg-surface-container-lowest hover:border-emerald-300'
          }`}
        >
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
              Aprobados
            </span>
            <span className="text-2xl font-bold font-mono text-emerald-900 mt-0.5">{summary.approved}</span>
          </div>
          <span className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center shrink-0">
            <MS name="check_circle" className="text-[22px]" />
          </span>
        </div>

        {/* Rejected Card */}
        <div
          onClick={() => setStatus('rejected')}
          className={`cursor-pointer rounded-xl border p-3.5 flex items-center justify-between transition-all shadow-2xs hover:shadow-sm ${
            query.status === 'rejected'
              ? 'border-red-400 bg-red-50/70 ring-2 ring-red-400/20'
              : 'border-outline-variant/50 bg-surface-container-lowest hover:border-red-300'
          }`}
        >
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-red-800">
              Rechazados
            </span>
            <span className="text-2xl font-bold font-mono text-red-900 mt-0.5">{summary.rejected}</span>
          </div>
          <span className="w-10 h-10 rounded-xl bg-red-500/15 text-red-600 flex items-center justify-center shrink-0">
            <MS name="cancel" className="text-[22px]" />
          </span>
        </div>

        {/* Total Card */}
        <div
          onClick={() => setStatus('all')}
          className={`cursor-pointer rounded-xl border p-3.5 flex items-center justify-between transition-all shadow-2xs hover:shadow-sm ${
            query.status === 'all'
              ? 'border-primary/50 bg-primary/5 ring-2 ring-primary/20'
              : 'border-outline-variant/50 bg-surface-container-lowest hover:border-primary/30'
          }`}
        >
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              Total Histórico
            </span>
            <span className="text-2xl font-bold font-mono text-on-surface mt-0.5">{summary.total}</span>
          </div>
          <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <MS name="receipt_long" className="text-[22px]" />
          </span>
        </div>
      </div>

      {error && <AdminAlert tone="error">{error}</AdminAlert>}
      {notice && <AdminAlert tone="success">{notice}</AdminAlert>}

      {/* Main Table Card */}
      <AdminCard
        className="overflow-hidden"
        icon="payments"
        title="Bandeja de transacciones"
        description="Selecciona cualquier pago para auditar el comprobante bancario y resolver su estado"
        action={
          <span className="rounded-full bg-white border border-slate-200 px-3 py-1 font-label-sm text-label-sm font-mono text-slate-600 font-semibold shadow-xs">
            {total} {total === 1 ? 'registro' : 'registros'}
          </span>
        }
      >
        {/* Filters and Search Bar */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mb-2">
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-surface-container-low border border-outline-variant/40">
            {PAYMENT_STATUS_CHIPS.map((chip) => {
              const active = query.status === chip.value
              const count =
                chip.value === 'pending'
                  ? summary.pending
                  : chip.value === 'approved'
                  ? summary.approved
                  : chip.value === 'rejected'
                  ? summary.rejected
                  : summary.total

              return (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => setStatus(chip.value)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-surface text-primary shadow-2xs border border-outline-variant/40'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span>{chip.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                      active ? 'bg-primary/10 text-primary font-bold' : 'bg-surface-container text-outline'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Search Box */}
          <div className="relative min-w-[260px]">
            <MS name="search" className="absolute left-3 top-2.5 text-outline text-[18px]" />
            <input
              id="admin-payment-search"
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
              placeholder="Buscar por usuario, banco o referencia…"
              aria-label="Buscar pago"
              className={`${adminInput} pl-9 text-xs`}
            />
            {searchDraft && (
              <button
                type="button"
                onClick={() => setSearchDraft('')}
                className="absolute right-2.5 top-2.5 text-outline hover:text-on-surface"
              >
                <MS name="close" className="text-[16px]" />
              </button>
            )}
          </div>
        </div>

        {/* Counter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface-container-low/70 px-3 py-2 text-xs">
          <span className="text-on-surface-variant">
            Mostrando <span className="font-mono font-bold text-on-surface">{first}–{last}</span> de{' '}
            <span className="font-mono font-bold text-on-surface">{total}</span> pagos
          </span>
          <div className="flex items-center gap-2">
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded bg-surface hover:bg-surface-container px-2 py-1 text-xs text-primary font-medium transition cursor-pointer border border-outline-variant/40"
              >
                <MS name="filter_alt_off" className="text-[14px]" /> Limpiar filtros
              </button>
            )}
            <span className="font-mono text-outline text-xs">
              Página {page} de {totalPages}
            </span>
          </div>
        </div>

        {/* Table Content */}
        {payments.length === 0 ? (
          <AdminState label="No se encontraron pagos con los filtros seleccionados." />
        ) : (
          <div className={`overflow-x-auto transition ${isLoading ? 'opacity-60' : ''}`}>
            <table className="w-full min-w-[900px] text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low/70 border-b border-outline-variant/40">
                  <th className={`${adminTh} rounded-l-xl`}>Comercio / Usuario</th>
                  <th className={adminTh}>Plan / Frecuencia</th>
                  <th className={adminTh}>Referencia y Banco</th>
                  <th className={adminTh}>Fecha Operación</th>
                  <th className={adminTh}>Monto</th>
                  <th className={adminTh}>Comprobante</th>
                  <th className={adminTh}>Estado</th>
                  <th className={`${adminTh} rounded-r-xl text-right`}>Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 text-xs">
                {payments.map((payment) => {
                  const isPending = payment.status === 'pending'
                  const partsCount = payment.parts?.length ?? 0
                  const hasProof = partsCount > 0
                    ? payment.parts?.some((part) => Boolean(part.proofUrl?.trim())) ?? false
                    : Boolean(payment.proofUrl?.trim())

                  return (
                    <tr
                      key={payment.id}
                      data-payment-item={payment.id}
                      className="transition hover:bg-surface-container-low/50"
                    >
                      {/* User */}
                      <td className={adminTd}>
                        <div className="flex items-center gap-2.5">
                          <AdminAvatar name={payment.userName} />
                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-xs text-on-surface truncate">
                              {payment.userName}
                            </span>
                            <span className="text-[11px] text-outline font-mono">
                              ID: {payment.userId}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Plan */}
                      <td className={`${adminTd} text-on-surface-variant font-medium`}>
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-on-surface">{payment.planName}</span>
                        </div>
                      </td>

                      {/* Reference & Bank */}
                      <td className={adminTd}>
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center gap-1">
                            <span className="font-mono font-bold text-xs text-primary bg-primary/5 px-1.5 py-0.5 rounded border border-primary/20">
                              {payment.reference}
                            </span>
                            <button
                              type="button"
                              title="Copiar referencia"
                              onClick={() => copyRef(payment.reference, payment.id)}
                              className="p-1 rounded hover:bg-surface-container text-outline hover:text-primary transition cursor-pointer"
                            >
                              <MS
                                name={copiedId === payment.id ? 'done' : 'content_copy'}
                                className="text-[14px]"
                              />
                            </button>
                            {copiedId === payment.id && (
                              <span className="text-[10px] text-emerald-600 font-bold">¡Copiado!</span>
                            )}
                          </div>
                          <span className="text-[11px] text-on-surface-variant">
                            {payment.bank ? `${payment.bank} · ` : ''}
                            {paymentMethodLabel(payment.method, methodLabels)}
                          </span>
                          {partsCount > 1 && (
                            <span className="text-[10px] font-semibold text-primary">
                              {partsCount} pagos parciales
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Date */}
                      <td className={`${adminTd} font-mono text-on-surface-variant`}>
                        {formatAdminDate(payment.paidAt)}
                      </td>

                      {/* Amount */}
                      <td className={`${adminTd} font-mono font-bold text-sm text-on-surface`}>
                        <div>{formatPaymentMoney(payment.amount, payment.currency)}</div>
                        {payment.amountBsTotal != null && (
                          <div className="mt-0.5 text-[10px] font-medium text-on-surface-variant">
                            {formatPaymentMoney(payment.amountBsTotal, 'VES')}
                          </div>
                        )}
                      </td>

                      {/* Proof Thumbnail */}
                      <td className={adminTd}>
                        {hasProof ? (
                          <button
                            type="button"
                            onClick={() => setSelected(payment)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary bg-primary/5 hover:bg-primary/10 px-2 py-1 rounded-md border border-primary/20 transition cursor-pointer"
                          >
                            <MS name="image" className="text-[14px]" />
                            <span>{partsCount > 1 ? `Ver ${partsCount} comprobantes` : 'Ver imagen'}</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-outline italic">Sin archivo</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className={adminTd}>
                        <AdminBadge tone={paymentTone(payment.status)}>
                          {statusLabels[payment.status]}
                        </AdminBadge>
                      </td>

                      {/* Action */}
                      <td className={`${adminTd} text-right`}>
                        <button
                          type="button"
                          onClick={() => setSelected(payment)}
                          className={
                            isPending
                              ? `${adminPrimaryButton} text-xs py-1 px-3 bg-amber-600 hover:bg-amber-700 border-amber-600`
                              : `${adminSecondaryButton} text-xs py-1 px-2.5`
                          }
                        >
                          <MS
                            name={isPending ? 'pending_actions' : 'visibility'}
                            className="text-[15px]"
                          />
                          <span>{isPending ? 'Evaluar pago' : 'Ver detalles'}</span>
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/50 pt-3 text-xs">
          <label className="flex items-center gap-2" htmlFor="admin-payment-page-size">
            <span className="text-on-surface-variant">Registros por página:</span>
            <select
              id="admin-payment-page-size"
              value={pageSize}
              onChange={(event) => setPageSize(Number(event.target.value) as PaymentPageSize)}
              className={`${adminInput} h-8 w-20 text-xs py-0`}
            >
              {PAYMENT_PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage(page - 1)}
              className={adminCompactButton}
            >
              <MS name="chevron_left" className="text-[16px]" /> Anterior
            </button>
            <span className="font-mono text-outline px-1">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage(page + 1)}
              className={adminCompactButton}
            >
              Siguiente <MS name="chevron_right" className="text-[16px]" />
            </button>
          </div>
        </div>
      </AdminCard>

      {/* Manual Payment Creation Modal */}
      {creating && (
        <PaymentCreateModal
          busy={creatingBusy}
          methods={methods}
          onClose={() => {
            if (!creatingBusy) setCreating(false)
          }}
          onCreate={async (payload: AdminCreatePaymentPayload) => {
            setCreatingBusy(true)
            const ok = await create(payload)
            setCreatingBusy(false)
            if (ok) {
              setCreating(false)
              setNotice(
                payload.status === 'approved'
                  ? 'Pago registrado con éxito y suscripción activada para el comercio.'
                  : 'Pago registrado como pendiente para su posterior auditoría.'
              )
            }
          }}
        />
      )}

      {/* Payment Review & Verification Modal */}
      {selected && (
        <PaymentReviewModal
          payment={selected}
          methodLabel={paymentMethodLabel(selected.method, methodLabels)}
          busy={busyId === selected.id}
          onClose={() => setSelected(null)}
          onReview={async (approved, note) => {
            const ok = await review(selected.id, approved, note)
            if (ok) {
              setSelected(null)
              setNotice(
                approved
                  ? `Pago ${selected.reference} aprobado y notificado al cliente.`
                  : `Pago ${selected.reference} marcado como rechazado.`
              )
            }
          }}
        />
      )}
    </div>
  )
}
