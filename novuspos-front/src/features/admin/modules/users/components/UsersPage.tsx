import { useEffect, useState } from 'react'
import { MS } from '@/shared/ui/MS'
import { useAdminUsers } from '../hooks/useAdminUsers'
import { formatAdminDate, statusLabels, subscriptionTone } from '@/features/admin/core/lib/adminFormatters'
import {
  adminCompactButton,
  adminInput,
  adminPrimaryButton,
  adminSecondaryButton,
  adminTd,
  adminTh,
} from '@/features/admin/core/lib/adminStyles'
import type { AdminCreateUserPayload, AdminUser, UserPageSize, UserPatch } from '../types'
import { UsersSkeleton } from './UsersSkeleton'
import {
  AdminAlert,
  AdminAvatar,
  AdminBadge,
  AdminCard,
  AdminModal,
  AdminPageHeader,
  AdminState,
} from '@/features/admin/core/ui/AdminUi'
import { UserCreateModal } from './UserCreateModal'
import { UserEditModal } from './UserEditModal'
import {
  USER_PAGE_SIZES,
  USER_STATUS_OPTIONS,
  USER_SUMMARY_CARDS,
  USER_VERIFICATION_OPTIONS,
} from '../constants'

/** Directorio paginado de comercios con búsqueda, filtro de estado y gestión integral de suscripción. */
export function UsersPage() {
  const {
    users,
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
    setVerification,
    setPageSize,
    setPage,
    resetFilters,
    create,
    update,
    setSubscription,
    remove,
  } = useAdminUsers()

  const [searchDraft, setSearchDraft] = useState(query.search)
  const [selected, setSelected] = useState<AdminUser | null>(null)
  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null)
  const [deletingBusy, setDeletingBusy] = useState(false)
  const [creating, setCreating] = useState(false)
  const [creatingBusy, setCreatingBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null)

  useEffect(() => {
    if (searchDraft === query.search) return
    const timer = window.setTimeout(() => setSearch(searchDraft), 300)
    return () => window.clearTimeout(timer)
  }, [searchDraft, query.search, setSearch])

  const clearFilters = () => {
    setSearchDraft('')
    resetFilters()
  }

  const handleCopyEmail = (email: string) => {
    navigator.clipboard?.writeText(email).catch(() => {})
    setCopiedEmail(email)
    window.setTimeout(() => setCopiedEmail(null), 2000)
  }

  const handleDeleteUser = async () => {
    if (!userToDelete) return
    setDeletingBusy(true)
    const ok = await remove(userToDelete.id)
    setDeletingBusy(false)
    if (ok) {
      if (selected?.id === userToDelete.id) {
        setSelected(null)
      }
      setUserToDelete(null)
      setNotice('El comercio y sus credenciales de acceso han sido eliminados correctamente.')
    }
  }

  const first = total > 0 ? (page - 1) * pageSize + 1 : 0
  const last = total > 0 ? Math.min(page * pageSize, total) : 0
  const hasFilters = Boolean(query.search || query.status !== 'all' || query.verification !== 'all')

  if (isLoading && users.length === 0) return <UsersSkeleton />

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Directorio y Cuentas"
        title="Gestión de Comercios"
        description={`${summary.total} comercios registrados en NovusPOS. Administra sus planes, estados de suscripción, seguridad y credenciales.`}
        actions={
          <button type="button" onClick={() => setCreating(true)} className={adminPrimaryButton}>
            <MS name="person_add" className="text-[18px]" />
            <span>Nuevo comercio</span>
          </button>
        }
      />

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {USER_SUMMARY_CARDS.map((item) => (
          <div
            key={item.label}
            className={`flex items-center justify-between rounded-xl border ${item.border} ${item.bg} p-4 shadow-sm transition hover:shadow-md`}
          >
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant truncate">
                {item.label}
              </span>
              <span className="text-2xl font-bold font-mono text-on-surface mt-1">
                {summary[item.key]}
              </span>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.tone} bg-white/70 dark:bg-black/20 shadow-xs`}>
              <MS name={item.icon} className="text-[22px]" />
            </div>
          </div>
        ))}
      </div>

      {error && <AdminAlert>{error}</AdminAlert>}
      {notice && (
        <AdminAlert tone="success">
          <div className="flex items-center justify-between w-full">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs underline hover:no-underline ml-4"
            >
              Cerrar
            </button>
          </div>
        </AdminAlert>
      )}

      {/* Search & Filters */}
      <AdminCard
        className="gap-3"
        icon="search"
        title="Búsqueda y Filtros"
        description="Filtra comercios por nombre comercial, titular, correo o estado operativo"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <MS name="search" className="absolute left-3 top-2.5 text-outline text-[19px]" />
            <input
              id="admin-user-search"
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
              placeholder="Buscar por comercio, titular o correo…"
              aria-label="Buscar usuarios"
              className={`${adminInput} pl-10 pr-9`}
            />
            {searchDraft && (
              <button
                type="button"
                onClick={() => setSearchDraft('')}
                className="absolute right-2.5 top-2.5 text-outline hover:text-on-surface"
              >
                <MS name="close" className="text-[17px]" />
              </button>
            )}
          </div>

          {/* Quick status tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {USER_STATUS_OPTIONS.map((option) => {
              const active = query.status === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setStatus(option.value)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center gap-1 ${
                    active
                      ? 'bg-primary text-white shadow-xs'
                      : 'bg-surface-container hover:bg-surface-container-high text-on-surface-variant'
                  }`}
                >
                  <span>{option.label}</span>
                </button>
              )
            })}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-outline-variant/30 pt-3">
          <span className="text-xs font-semibold text-on-surface-variant">Verificación de correo:</span>
          {USER_VERIFICATION_OPTIONS.map((option) => {
            const active = query.verification === option.value
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setVerification(option.value)}
                aria-pressed={active}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center gap-1 ${
                  active
                    ? 'bg-primary text-white shadow-xs'
                    : 'bg-surface-container hover:bg-surface-container-high text-on-surface-variant'
                }`}
              >
                {option.value !== 'all' && (
                  <MS
                    name={option.value === 'verified' ? 'verified' : 'mark_email_unread'}
                    className="text-[15px]"
                  />
                )}
                <span>{option.label}</span>
              </button>
            )
          })}
        </div>
      </AdminCard>

      {/* Directory Table */}
      <AdminCard
        className="overflow-hidden"
        icon="group"
        title="Directorio de Comercios"
        description="Listado completo de clientes, su plan contratado y estado de servicio"
        action={
          <span className="rounded-full bg-white border border-slate-200 px-3 py-1 font-label-sm text-xs font-mono text-slate-600 font-semibold shadow-xs">
            {total} {total === 1 ? 'comercio' : 'comercios'}
          </span>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-container-low/60 px-3 py-2 text-xs">
          <span className="text-on-surface-variant">
            Mostrando <span className="font-mono font-bold text-on-surface">{first}–{last}</span> de{' '}
            <span className="font-mono font-bold text-on-surface">{total}</span> comercios
          </span>
          <span className="font-mono text-outline">Página {page} de {totalPages || 1}</span>
        </div>

        {users.length === 0 ? (
          <div className="py-10">
            <AdminState label={hasFilters ? 'No se encontraron comercios con los filtros seleccionados.' : 'No hay comercios registrados actualmente.'} />
            {hasFilters && (
              <div className="mt-3 flex justify-center">
                <button type="button" onClick={clearFilters} className={adminSecondaryButton}>
                  <MS name="filter_alt_off" className="text-[16px]" />
                  <span>Limpiar búsqueda y filtros</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className={`overflow-x-auto transition ${isLoading ? 'opacity-60' : ''}`}>
            <table className="w-full min-w-[920px] text-left">
              <thead>
                <tr className="bg-surface-container-low/70">
                  <th className={`${adminTh} rounded-l-xl`}>Establecimiento / Titular</th>
                  <th className={adminTh}>Contacto</th>
                  <th className={adminTh}>Plan Contratado</th>
                  <th className={adminTh}>Estado Suscripción</th>
                  <th className={adminTh}>Último Pago</th>
                  <th className={`${adminTh} rounded-r-xl text-right`}>Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40 font-body-sm text-xs">
                {users.map((item) => (
                  <tr
                    key={item.id}
                    data-user-item={item.id}
                    className="transition hover:bg-surface-container-low/60"
                  >
                    <td className={adminTd}>
                      <div className="flex items-center gap-3">
                        <div className="relative shrink-0">
                          <AdminAvatar name={item.businessName} tone="secondary" />
                          {item.emailVerifiedAt && (
                            <span
                              className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-emerald-600 text-white"
                              title="Correo verificado"
                              aria-label="Correo verificado"
                            >
                              <MS name="check" className="text-[12px]" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="block font-semibold text-sm text-on-surface truncate">
                            {item.businessName}
                          </span>
                          <span className="block text-xs text-on-surface-variant truncate">
                            {item.name} {item.businessType ? `• ${item.businessType}` : ''}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className={adminTd}>
                      <div className="flex items-center gap-1.5">
                        <span className="text-on-surface-variant font-mono text-xs">{item.email}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyEmail(item.email)}
                          title="Copiar correo"
                          className="text-on-surface-variant hover:text-primary p-0.5 rounded transition"
                        >
                          <MS
                            name={copiedEmail === item.email ? 'check' : 'content_copy'}
                            className={`text-[15px] ${copiedEmail === item.email ? 'text-emerald-600' : ''}`}
                          />
                        </button>
                      </div>
                      <span
                        className={`mt-1 inline-flex items-center gap-1 text-[10px] font-semibold ${
                          item.emailVerifiedAt ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        <MS
                          name={item.emailVerifiedAt ? 'verified' : 'mark_email_unread'}
                          className="text-[13px]"
                        />
                        {item.emailVerifiedAt ? 'Correo verificado' : 'Pendiente de verificación'}
                      </span>
                    </td>

                    <td className={adminTd}>
                      <div className="inline-flex items-center gap-1">
                        <AdminBadge tone="info">{item.planName}</AdminBadge>
                      </div>
                    </td>

                    <td className={adminTd}>
                      <AdminBadge tone={subscriptionTone(item.subscriptionStatus)}>
                        {statusLabels[item.subscriptionStatus]}
                      </AdminBadge>
                    </td>

                    <td className={`${adminTd} font-mono text-on-surface-variant`}>
                      {item.lastPaymentAt ? (
                        <div className="flex items-center gap-1">
                          <MS name="calendar_today" className="text-[14px] text-outline" />
                          <span>{formatAdminDate(item.lastPaymentAt)}</span>
                        </div>
                      ) : (
                        <span className="text-outline">Sin registro</span>
                      )}
                    </td>

                    <td className={`${adminTd} text-right`}>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelected(item)}
                          className={adminSecondaryButton}
                          title="Gestionar comercio y suscripción"
                        >
                          <MS name="manage_accounts" className="text-[16px]" />
                          <span>Gestionar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setUserToDelete(item)}
                          className="p-1.5 text-outline hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition"
                          title="Eliminar comercio"
                        >
                          <MS name="delete" className="text-[17px]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination & Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/50 pt-3">
          <label className="flex items-center gap-2" htmlFor="admin-user-page-size">
            <span className="text-xs text-outline">Por página</span>
            <select
              id="admin-user-page-size"
              value={pageSize}
              onChange={(event) => setPageSize(Number(event.target.value) as UserPageSize)}
              className={`${adminInput} h-9 w-20 text-xs`}
            >
              {USER_PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            {hasFilters && (
              <button type="button" onClick={clearFilters} className={adminCompactButton}>
                <MS name="filter_alt_off" className="text-[15px]" />
                <span>Limpiar filtros</span>
              </button>
            )}
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage(page - 1)}
              className={adminCompactButton}
            >
              <MS name="chevron_left" className="text-[16px]" />
              <span>Anterior</span>
            </button>
            <button
              type="button"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage(page + 1)}
              className={adminCompactButton}
            >
              <span>Siguiente</span>
              <MS name="chevron_right" className="text-[16px]" />
            </button>
          </div>
        </div>
      </AdminCard>

      {/* Modal Crear Usuario */}
      {creating && (
        <UserCreateModal
          busy={creatingBusy}
          onClose={() => {
            if (!creatingBusy) setCreating(false)
          }}
          onCreate={async (payload: AdminCreateUserPayload) => {
            setCreatingBusy(true)
            const ok = await create(payload)
            setCreatingBusy(false)
            if (ok) {
              setCreating(false)
              setNotice('Comercio creado exitosamente. Ya puedes asignar su plan y activar su suscripción.')
            }
          }}
        />
      )}

      {/* Modal Editar y Gestionar Usuario */}
      {selected && (
        <UserEditModal
          user={selected}
          busy={busyId === selected.id}
          onClose={() => setSelected(null)}
          onSave={async (patch: UserPatch) => {
            const ok = await update(selected.id, patch)
            if (ok) {
              setSelected(null)
              setNotice('Datos y credenciales del comercio actualizados correctamente.')
            }
          }}
          onSubscription={async (planId, active) => {
            const ok = await setSubscription(selected.id, planId, active)
            if (ok) {
              setNotice(
                active
                  ? 'Suscripción activada con éxito para el comercio.'
                  : 'Suscripción desactivada.'
              )
            }
          }}
          onDelete={() => {
            setUserToDelete(selected)
          }}
        />
      )}

      {/* Modal de Confirmación de Eliminación */}
      {userToDelete && (
        <AdminModal
          title="Eliminar Comercio"
          subtitle={`Atención: Esta acción eliminará a "${userToDelete.businessName}"`}
          onClose={() => {
            if (!deletingBusy) setUserToDelete(null)
          }}
          footer={
            <div className="flex items-center justify-end gap-2 w-full">
              <button
                type="button"
                onClick={() => setUserToDelete(null)}
                disabled={deletingBusy}
                className={adminSecondaryButton}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDeleteUser}
                disabled={deletingBusy}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white shadow-xs transition cursor-pointer disabled:opacity-50"
              >
                <MS name="delete_forever" className="text-[18px]" />
                <span>{deletingBusy ? 'Eliminando…' : 'Sí, eliminar comercio'}</span>
              </button>
            </div>
          }
        >
          <div className="flex flex-col gap-3 py-2">
            <div className="flex items-start gap-3 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/40 p-3.5 text-xs text-red-700 dark:text-red-300">
              <MS name="warning" className="text-[20px] text-red-600 shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1">
                <span className="font-bold">¿Estás seguro de que deseas eliminar este comercio?</span>
                <p>
                  Esta acción revocará inmediatamente todos los tokens y accesos del comercio{' '}
                  <strong className="font-semibold">{userToDelete.businessName}</strong> ({userToDelete.email})
                  al sistema NovusPOS. Esta acción no se puede deshacer.
                </p>
              </div>
            </div>
          </div>
        </AdminModal>
      )}
    </div>
  )
}
