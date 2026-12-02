import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/shared/hooks/useAuth'
import { navigate } from '@/shared/router/navigation'
import { useSearch } from '@/shared/router/useRouter'
import { AUTH_ENDPOINTS } from '@/shared/services/endpoints'
import { apiClient, type LoginResponse } from '@/shared/services/apiClient'
import { MS } from '@/shared/ui/MS'

const messages: Record<string, { title: string; description: string; icon: string; tone: 'success' | 'error' | 'info' }> = {
  verified: {
    title: 'Correo verificado',
    description: 'Tu correo fue verificado correctamente. Ya puedes comprar suscripciones cuando lo necesites.',
    icon: 'verified',
    tone: 'success',
  },
  already_verified: {
    title: 'Correo ya verificado',
    description: 'Tu correo ya estaba verificado. Puedes continuar usando tu cuenta normalmente.',
    icon: 'verified',
    tone: 'info',
  },
  invalid: {
    title: 'Enlace no válido',
    description: 'El enlace de verificación es inválido o expiró. Solicita un nuevo correo desde tu perfil.',
    icon: 'error',
    tone: 'error',
  },
}

export function VerifyEmailPage() {
  const search = useSearch()
  const params = new URLSearchParams(search)
  const status = params.get('status') ?? 'invalid'
  const code = params.get('login_code')
  const verifiedUserId = params.get('verified_user_id')
  const content = messages[status] ?? messages.invalid
  const { user, isAuthenticated, login } = useAuth()
  const [exchangeError, setExchangeError] = useState<string | null>(null)
  const isExchanging = Boolean(code) && !exchangeError
  const shouldOpenProfile =
    !code &&
    (status === 'verified' || status === 'already_verified') &&
    isAuthenticated &&
    (!verifiedUserId || user?.id === verifiedUserId)
  const isCompleting = isExchanging || shouldOpenProfile
  const canContinue =
    !isCompleting &&
    isAuthenticated &&
    (!verifiedUserId || user?.id === verifiedUserId)
  const requestRef = useRef<{ code: string; request: Promise<LoginResponse> } | null>(null)

  useEffect(() => {
    let active = true

    if (code) {
      if (requestRef.current?.code !== code) {
        requestRef.current = {
          code,
          request: apiClient.post<LoginResponse>(
            AUTH_ENDPOINTS.exchangeEmailVerificationSession,
            { code },
            { auth: false },
          ),
        }
      }

      requestRef.current.request
        .then((session) => {
          if (!active) return
          login(session.token, session.user)
          navigate('/panel/perfil', { replace: true })
        })
        .catch(() => {
          if (!active) return
          setExchangeError('El acceso temporal expiró o ya fue utilizado. Inicia sesión para continuar.')
          window.history.replaceState(
            window.history.state,
            '',
            `/auth/verificar-correo?status=${encodeURIComponent(status)}${
              verifiedUserId ? `&verified_user_id=${encodeURIComponent(verifiedUserId)}` : ''
            }`,
          )
        })

      return () => {
        active = false
      }
    }

    if (shouldOpenProfile) {
      navigate('/panel/perfil', { replace: true })
    }

    return () => {
      active = false
    }
  }, [code, login, shouldOpenProfile, status, verifiedUserId])

  const toneClass =
    content.tone === 'success'
      ? 'bg-secondary-container text-on-secondary-container'
      : content.tone === 'error'
        ? 'bg-error-container text-on-error-container'
        : 'bg-primary-container text-on-primary-container'

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-space-md">
      <div className="w-full max-w-lg bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-space-xl text-center">
        <div className={`inline-flex items-center justify-center w-14 h-14 rounded-full mb-space-md ${toneClass}`}>
          <MS name={content.icon} className="text-[28px]" />
        </div>
        <h1 className="font-headline-md text-headline-md text-on-surface mb-space-sm">{content.title}</h1>
        <p className="font-body-md text-body-md text-on-surface-variant mb-space-lg">{content.description}</p>
        {isCompleting && (
          <p className="mb-space-md inline-flex items-center gap-2 text-sm font-semibold text-primary" role="status">
            <MS name="progress_activity" className="animate-spin text-[18px]" />
            {isExchanging ? 'Verificación correcta. Iniciando sesión…' : 'Abriendo tu perfil…'}
          </p>
        )}
        {exchangeError && (
          <p className="mb-space-md text-sm font-medium text-error" role="alert">{exchangeError}</p>
        )}
        <div className="flex flex-wrap gap-space-sm justify-center">
          {canContinue ? (
            <>
              <button
                type="button"
                onClick={() => navigate('/panel/perfil', { replace: true })}
                className="h-11 px-space-lg rounded-xl bg-primary text-on-primary font-label-md text-label-md hover:bg-primary/90 transition-all"
              >
                Ir a mi perfil
              </button>
              <button
                type="button"
                onClick={() => navigate('/panel', { replace: true })}
                className="h-11 px-space-lg rounded-xl bg-surface-container-high text-on-surface font-label-md text-label-md hover:bg-surface-container-highest transition-all"
              >
                Ir al panel
              </button>
            </>
          ) : !isCompleting ? (
            <button
              type="button"
              onClick={() => navigate('/auth/login', { replace: true })}
              className="h-11 px-space-lg rounded-xl bg-primary text-on-primary font-label-md text-label-md hover:bg-primary/90 transition-all"
            >
              Iniciar sesión para ver mi perfil
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
