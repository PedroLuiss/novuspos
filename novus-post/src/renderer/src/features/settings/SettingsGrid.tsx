import React, { useCallback, useEffect, useState } from 'react'
import type { User } from '@shared/contracts'
import { AlertCircle, CheckCircle2, ShieldAlert } from '../../shared/icons/Icons'
import { canManageUsers } from '../../shared/lib/permissions'
import { useBusinessConfig } from '../../shared/hooks/useBusinessConfig'
import { useUsers } from './hooks/useUsers'
import UserManagerModal from './components/UserManagerModal'
import BusinessInfoModal from './components/BusinessInfoModal'
import TaxSettingsModal from './components/TaxSettingsModal'
import ProductCatalogsSettingsModal from './components/ProductCatalogsSettingsModal'
import DatabaseBackupModal from './components/DatabaseBackupModal'
import { SettingsDataErrors } from './components/SettingsDataErrors'
import { SettingsCards, type SettingsModalAction } from './components/SettingsCards'
import { DesktopPreferencesModal } from './components/DesktopPreferencesModal'

interface SettingsGridProps {
  currentUser?: User | null
}

interface Feedback {
  message: string
  type: 'success' | 'error'
}

export const SettingsGrid: React.FC<SettingsGridProps> = ({ currentUser }) => {
  const isAdmin = canManageUsers(currentUser ?? null)
  const [activeModal, setActiveModal] = useState<SettingsModalAction | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const {
    users,
    isLoading,
    error,
    reload,
    createUser,
    updateUser,
    deleteUser,
    toggleStatus,
    clearError
  } = useUsers(isAdmin)

  const {
    config: business,
    saveConfig,
    reload: reloadBusiness,
    isLoading: isConfigLoading,
    error: businessConfigError
  } = useBusinessConfig()

  const showFeedback = useCallback((message: string, type: Feedback['type'] = 'success'): void => {
    setFeedback({ message, type })
    setTimeout(() => setFeedback(null), 3500)
  }, [])

  const openModal = useCallback(
    (modal: SettingsModalAction): void => {
      if (modal === 'users' && !isAdmin) {
        showFeedback(
          'Acceso denegado: solo el Administrador gestiona usuarios y permisos.',
          'error'
        )
        return
      }
      if ((modal === 'business' || modal === 'tax') && !isAdmin) {
        showFeedback(
          'Acceso denegado: solo el Administrador modifica los datos fiscales y los impuestos.',
          'error'
        )
        return
      }
      if (modal === 'catalogs' && !isAdmin) {
        showFeedback(
          'Acceso denegado: solo el Administrador puede gestionar los catálogos de producto.',
          'error'
        )
        return
      }
      if (modal === 'database' && !isAdmin) {
        showFeedback(
          'Acceso denegado: solo el Administrador puede administrar la base de datos.',
          'error'
        )
        return
      }
      if ((modal === 'business' || modal === 'tax') && (isConfigLoading || businessConfigError)) {
        showFeedback(
          businessConfigError
            ? 'No se pudo cargar la configuración. Reintente antes de editar.'
            : 'Espere a que cargue la configuración del negocio antes de editar.',
          'error'
        )
        if (businessConfigError) void reloadBusiness()
        return
      }
      clearError()
      setActiveModal(modal)
    },
    [businessConfigError, clearError, isAdmin, isConfigLoading, reloadBusiness, showFeedback]
  )

  // Atajos del módulo: [ALT+U] usuarios, [ALT+A] datos de negocio, [ALT+T] IVA, [ALT+O] catálogos
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (
        activeModal !== null ||
        e.repeat ||
        !e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.getModifierState('AltGraph')
      ) {
        return
      }
      const key = e.key.toLowerCase()
      if (key === 'u') {
        e.preventDefault()
        openModal('users')
      } else if (key === 'a') {
        e.preventDefault()
        openModal('business')
      } else if (key === 't') {
        e.preventDefault()
        openModal('tax')
      } else if (key === 'o') {
        e.preventDefault()
        openModal('catalogs')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeModal, openModal])

  const activeAdmins = users.filter((u) => u.role === 'ADMIN' && u.active).length
  const activeUsers = users.filter((u) => u.active).length

  return (
    <div className="flex flex-col h-full p-3 space-y-2.5 overflow-y-auto bg-[#F3F3F3]">
      <div className="p-3 bg-white border border-[#E5E5E5] rounded-[4px] shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xs font-bold text-[#1B1B1B] uppercase tracking-wide">
            Ajustes Generales del Sistema NovusPOS
          </h2>
          <p className="text-xs text-[#5C5C5C] mt-0.5">
            Datos del negocio y ticket, impuestos (IVA), usuarios y permisos (RBAC), catálogos y
            respaldos
          </p>
        </div>

        {feedback && (
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-[4px] text-xs font-semibold border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-[#107C41]'
                : 'bg-red-50 border-red-200 text-[#C42B1C]'
            }`}
          >
            {feedback.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
            <span>{feedback.message}</span>
          </div>
        )}
      </div>

      <SettingsCards
        isAdmin={isAdmin}
        userCount={users.length}
        activeUsers={activeUsers}
        activeAdmins={activeAdmins}
        business={business}
        isConfigLoading={isConfigLoading}
        businessConfigError={businessConfigError}
        onOpenModal={openModal}
      />
      <SettingsDataErrors
        businessError={businessConfigError}
        onRetryBusiness={() => void reloadBusiness()}
      />

      <UserManagerModal
        isOpen={activeModal === 'users'}
        onClose={() => setActiveModal(null)}
        users={users}
        isLoading={isLoading}
        error={error}
        currentUserId={currentUser?.id}
        canManage={isAdmin}
        onCreateUser={createUser}
        onUpdateUser={updateUser}
        onToggleStatus={toggleStatus}
        onDeleteUser={deleteUser}
        onReload={reload}
      />

      {activeModal === 'business' && (
        <BusinessInfoModal
          isOpen
          onClose={() => setActiveModal(null)}
          config={business}
          canEdit={isAdmin}
          onSave={async (input) => {
            await saveConfig(input)
            showFeedback('Datos del negocio y plantilla de ticket guardados correctamente')
          }}
        />
      )}

      {activeModal === 'tax' && (
        <TaxSettingsModal
          isOpen
          onClose={() => setActiveModal(null)}
          config={business}
          canEdit={isAdmin}
          onSave={async (input) => {
            await saveConfig(input)
            showFeedback(
              input.taxEnabled
                ? 'Catálogo de impuestos y reglas fiscales guardados y aplicados en el POS'
                : 'Impuestos desactivados: el POS ya no calcula alícuotas'
            )
          }}
        />
      )}

      {activeModal === 'catalogs' && (
        <ProductCatalogsSettingsModal
          isOpen
          onClose={() => setActiveModal(null)}
          canEdit={isAdmin}
        />
      )}

      <DatabaseBackupModal
        isOpen={activeModal === 'database'}
        onClose={() => setActiveModal(null)}
        onFeedback={(msg, type) => showFeedback(msg, type)}
      />
      <DesktopPreferencesModal
        isOpen={activeModal === 'desktop'}
        onClose={() => setActiveModal(null)}
      />

      {!isAdmin && (
        <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-[4px] text-[11px] text-slate-600">
          <ShieldAlert size={14} className="text-slate-500" />
          <span>
            Sesión sin privilegios de Administrador: la gestión de usuarios, los datos fiscales del
            negocio, la tasa de impuesto y el mantenimiento de base de datos están restringidos a
            ADMIN.
          </span>
        </div>
      )}
    </div>
  )
}

export default SettingsGrid
