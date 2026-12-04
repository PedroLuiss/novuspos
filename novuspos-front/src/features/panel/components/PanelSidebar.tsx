import { useEffect, useRef, useState } from 'react'
import { NotificationBell } from '@/features/notifications/components/NotificationBell'
import { useNotificationUnreadCount } from '@/features/notifications/hooks/useNotificationUnreadCount'
import { panelNavItems } from '@/features/panel/data/panel-data'
import { useAuth } from '@/shared/hooks/useAuth'
import { useDesktopPresence } from '@/shared/hooks/useDesktopPresence'
import { usePanelLogout } from '@/shared/hooks/usePanelLogout'
import { navigate } from '@/shared/router/navigation'
import { usePathname } from '@/shared/router/useRouter'
import { MS } from '@/shared/ui/MS'

/** Barra lateral y cabecera fija del panel de clientes. */
export function PanelSidebar() {
  const { user } = useAuth()
  const { signOut, isLoggingOut } = usePanelLogout()
  const { device: desktop } = useDesktopPresence()
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const unreadCount = useNotificationUnreadCount()

  useEffect(() => {
    if (!menuOpen) return

    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  const handleRefresh = () => {
    setIsRefreshing(true)
    window.location.reload()
  }

  const navContent = (
    <>
      <div className="flex flex-col gap-6">
        <div className="px-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img alt="NovusPOS Logo" className="h-9 w-auto object-contain" src="/novuspos-icon.png" />
            <div className="flex flex-col">
              <span className="font-bold text-base text-on-surface leading-tight tracking-tight">NovusPOS</span>
              <span className="text-[11px] text-secondary font-mono font-semibold">Portal Comercial</span>
            </div>
          </div>
          {mobileOpen && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container"
              aria-label="Cerrar menú"
            >
              <MS name="close" className="text-[20px]" />
            </button>
          )}
        </div>

        <nav className="flex flex-col gap-1 px-3">
          {panelNavItems.map((item) => {
            const isActive =
              item.href === '/panel'
                ? Boolean(item.active) && pathname === '/panel'
                : pathname.startsWith(item.href)
            const isNotifications = item.href === '/panel/notificaciones'

            return (
              <a
                key={item.label}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all duration-150 text-xs font-medium cursor-pointer ${
                  isActive
                    ? 'bg-primary text-white font-semibold shadow-xs'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <MS name={item.icon} className={`text-[19px] shrink-0 ${isActive ? 'text-white' : 'text-on-surface-variant'}`} />
                  <span className="truncate">{item.label}</span>
                </div>
                {isNotifications && unreadCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold font-mono ${
                      isActive ? 'bg-white text-primary' : 'bg-primary text-white'
                    }`}
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </a>
            )
          })}
        </nav>
      </div>

      <div className="px-3 flex flex-col gap-2 mt-auto">
        <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 flex items-center justify-between">
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-on-surface font-bold truncate">
              {user?.organizationName ?? 'Tu Comercio'}
            </span>
            <span
              className={`text-[11px] font-mono flex items-center gap-1 font-semibold ${
                desktop.connected ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  desktop.connected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                }`}
              />
              {desktop.connected ? 'Aplicación conectada' : 'Aplicación desconectada'}
            </span>
          </div>
        </div>
        <a
          className="text-xs text-on-surface-variant hover:text-primary transition-colors text-center py-1 flex items-center justify-center gap-1"
          href="/"
        >
          <MS name="open_in_new" className="text-[14px]" />
          <span>Sitio oficial</span>
        </a>
      </div>
    </>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-full w-64 bg-surface-container-lowest border-r border-outline-variant/50 shadow-xs z-50 flex-col justify-between py-5">
        {navContent}
      </aside>

      {/* Mobile Sidebar Backdrop & Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed left-0 top-0 bottom-0 w-72 bg-surface-container-lowest shadow-2xl flex flex-col justify-between py-5 z-50">
            {navContent}
          </aside>
        </div>
      )}

      {/* Top Header */}
      <header className="fixed top-0 left-0 lg:left-64 right-0 h-16 bg-surface-container-lowest/90 backdrop-blur-xl border-b border-outline-variant/40 shadow-xs z-40 flex items-center justify-between px-4 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 rounded-lg text-on-surface-variant hover:bg-surface-container transition cursor-pointer"
            aria-label="Abrir navegación"
          >
            <MS name="menu" className="text-[22px]" />
          </button>
          <div className="flex flex-col">
            <span className="text-xs font-bold text-on-surface leading-tight">
              {user?.organizationName ?? 'Panel de Control NovusPOS'}
            </span>
            <span className="text-[11px] text-on-surface-variant hidden sm:inline">
              Administración de licencia, respaldos y soporte
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <NotificationBell />

          <button
            type="button"
            onClick={handleRefresh}
            title="Recargar datos del panel"
            className="w-9 h-9 rounded-lg bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
          >
            <MS name="sync" className={`text-[19px] ${isRefreshing ? 'animate-spin text-primary' : ''}`} />
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="flex items-center gap-2 pl-1 rounded-xl hover:bg-surface-container transition-colors py-1 pr-2 cursor-pointer border border-transparent hover:border-outline-variant/40"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <div className="relative w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 font-bold text-xs font-mono">
                {user?.name ? user.name.slice(0, 2).toUpperCase() : 'NV'}
                {user?.emailVerifiedAt && (
                  <span
                    className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-surface-container-lowest bg-emerald-600 text-white"
                    title="Correo verificado"
                    aria-label="Correo verificado"
                  >
                    <MS name="check" className="text-[10px]" />
                  </span>
                )}
              </div>
              <div className="hidden sm:flex flex-col text-left">
                <span className="text-xs text-on-surface font-semibold leading-tight truncate max-w-[140px]">
                  {user?.name ?? 'Comercio'}
                </span>
                <span className="text-[10px] text-on-surface-variant font-mono truncate max-w-[140px]">
                  {user?.email ?? ''}
                </span>
              </div>
              <MS name={menuOpen ? 'expand_less' : 'expand_more'} className="text-on-surface-variant text-[18px]" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2 w-56 rounded-xl bg-surface-container-lowest border border-outline-variant/30 shadow-xl py-1.5 z-50 animate-in fade-in slide-in-from-top-1"
              >
                <div className="px-3 py-2 border-b border-outline-variant/30 sm:hidden">
                  <span className="block text-xs font-semibold text-on-surface truncate">
                    {user?.name ?? 'Comercio'}
                  </span>
                  <span className="block text-[11px] text-on-surface-variant font-mono truncate">
                    {user?.email ?? ''}
                  </span>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-xs text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                  onClick={() => {
                    setMenuOpen(false)
                    navigate('/panel/perfil')
                  }}
                >
                  <MS name="manage_accounts" className="text-[18px] text-primary" />
                  <span>Configuración y Perfil</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-xs text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                  onClick={() => {
                    setMenuOpen(false)
                    navigate('/panel/suscripcion')
                  }}
                >
                  <MS name="credit_card" className="text-[18px] text-secondary" />
                  <span>Mi Suscripción</span>
                </button>
                <div className="my-1 border-t border-outline-variant/30" />
                <button
                  type="button"
                  role="menuitem"
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors cursor-pointer"
                  onClick={() => {
                    setMenuOpen(false)
                    void signOut()
                  }}
                  disabled={isLoggingOut}
                >
                  <MS name="logout" className="text-[18px]" />
                  <span>{isLoggingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  )
}
