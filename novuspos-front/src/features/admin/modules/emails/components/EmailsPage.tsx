import { useEffect, useState } from 'react'
import { useAdminEmails } from '../hooks/useAdminEmails'
import { useAdminUserOptions } from '@/features/admin/core/hooks/useAdminUserOptions'
import type { AdminEmail, EmailDraft } from '../types'
import { EmailComposer } from './EmailComposer'
import { EmailHistory } from './EmailHistory'
import { EmailPreview } from './EmailPreview'
import { EmailsSkeleton } from './EmailsSkeleton'
import { AdminAlert, AdminCard, AdminPageHeader } from '@/features/admin/core/ui/AdminUi'
import { EMPTY_EMAIL_DRAFT } from '../constants'

export function EmailsPage() {
  const {
    emails,
    total,
    page,
    pageSize,
    totalPages,
    stats,
    query,
    isLoading,
    isSubmitting,
    isTesting,
    error,
    setError,
    setSearch,
    setAudience: setHistoryAudience,
    setPageSize,
    setPage,
    resetFilters,
    send,
    sendTest,
    remove,
  } = useAdminEmails()

  const { options: users } = useAdminUserOptions()
  const [draft, setDraft] = useState<EmailDraft>(EMPTY_EMAIL_DRAFT)
  const [notice, setNotice] = useState<string | null>(null)

  // Auto-dismiss notices after 6 seconds
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 6000)
    return () => window.clearTimeout(timer)
  }, [notice])

  // Resolve audience label for preview
  let audienceLabel = 'Todos los usuarios'
  if (draft.audience === 'active') {
    audienceLabel = 'Usuarios con suscripción activa'
  } else if (draft.audience === 'trial') {
    audienceLabel = 'Usuarios en periodo de prueba / demo'
  } else if (draft.audience === 'direct') {
    audienceLabel = 'Correo directo'
  } else if (draft.audience !== 'all') {
    const found = users.find((item) => item.id === draft.audience)
    audienceLabel = found ? `${found.businessName} (${found.name})` : 'Usuario específico'
  }

  const handleClone = (email: AdminEmail) => {
    setDraft({
      subject: email.subject,
      html: email.body,
      audience: email.audience,
    })
    setNotice(`Comunicado "${email.subject}" cargado en el redactor para su reutilización.`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (id: string) => {
    const ok = await remove(id)
    if (ok) {
      setNotice('El comunicado fue eliminado del historial correctamente.')
    }
    return ok
  }

  if (isLoading && emails.length === 0) return <EmailsSkeleton />

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        eyebrow="Comunicaciones y Avisos"
        title="Centro de Comunicados por Correo"
        description="Redacta y transmite comunicados empresariales, novedades de versión, alertas de mantenimiento y promociones a tus clientes."
      />

      {error && (
        <AdminAlert tone="error">
          <div className="flex items-center justify-between w-full">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-xs underline hover:opacity-80 ml-2 cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </AdminAlert>
      )}

      {notice && (
        <AdminAlert tone="success">
          <div className="flex items-center justify-between w-full">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs underline hover:opacity-80 ml-2 cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </AdminAlert>
      )}

      {/* Main Composer & Live Preview Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        <EmailComposer
          users={users}
          draft={draft}
          isSubmitting={isSubmitting}
          isTesting={isTesting}
          onDraftChange={setDraft}
          onSubmit={send}
          onSendTest={sendTest}
          onNotice={setNotice}
        />

        <AdminCard
          className="lg:col-span-5 xl:col-span-4 sticky top-4"
          icon="visibility"
          title="Vista previa en vivo"
          description="Simulación fiel de visualización en el buzón del cliente"
        >
          <EmailPreview
            subject={draft.subject}
            html={draft.html}
            audienceLabel={audienceLabel}
          />
        </AdminCard>
      </div>

      {/* Comprehensive Email History */}
      <EmailHistory
        emails={emails}
        total={total}
        page={page}
        pageSize={pageSize}
        totalPages={totalPages}
        isLoading={isLoading}
        query={query}
        stats={stats}
        users={users}
        onSearch={setSearch}
        onAudience={setHistoryAudience}
        onPageSize={setPageSize}
        onPage={setPage}
        onReset={resetFilters}
        onClone={handleClone}
        onDelete={handleDelete}
      />
    </div>
  )
}
