import { useEffect } from 'react'
import { AdminPage } from '@/app/AdminPage'
import { AuthPage } from '@/app/AuthPage'
import { ForgotPasswordPage } from '@/app/ForgotPasswordPage'
import { LandingPage } from '@/app/LandingPage'
import { LegalPage } from '@/app/LegalPage'
import { PanelPage } from '@/app/PanelPage'
import { ResetPasswordPage } from '@/app/ResetPasswordPage'
import { VerifyEmailPage } from '@/app/VerifyEmailPage'
import { resolveAppRoute } from '@/app/routeResolver'
import { AdminGate, AdminLoginPage } from '@/features/admin'
import { ProtectedRoute } from '@/shared/components/ProtectedRoute'
import { startNavigationInterceptor } from '@/shared/router/navigation'
import { usePathname, useSearch } from '@/shared/router/useRouter'

/** Punto de entrada de la app web: resuelve la ruta en cada cambio de historial. */
export default function App() {
  const pathname = usePathname()
  const search = useSearch()

  useEffect(() => startNavigationInterceptor(), [])

  const route = resolveAppRoute(pathname)

  if (route.view === 'admin-login') return <AdminLoginPage />

  if (route.view === 'admin') {
    return (
      <AdminGate>
        <AdminPage section={route.section} />
      </AdminGate>
    )
  }

  if (route.view === 'auth') return <AuthPage initialMode={route.mode} />

  if (route.view === 'legal') return <LegalPage document={route.document} />

  if (route.view === 'recovery') {
    return route.mode === 'request' ? <ForgotPasswordPage /> : <ResetPasswordPage key={search} />
  }

  if (route.view === 'verify-email') return <VerifyEmailPage />

  if (route.view === 'panel') {
    return (
      <ProtectedRoute>
        <PanelPage section={route.section} />
      </ProtectedRoute>
    )
  }

  return <LandingPage />
}
