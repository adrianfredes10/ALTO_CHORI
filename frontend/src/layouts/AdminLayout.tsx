import { useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import Sidebar from '@/components/layout/Sidebar'
import HamburgerButton from '@/components/layout/HamburgerButton'
import UserMenu from '@/components/layout/UserMenu'
import ThemeToggle from '@/components/layout/ThemeToggle'
import { useAuthStore } from '@/store/authStore'
import { useUiStore } from '@/store/uiStore'
import { useSocket } from '@/hooks/useSocket'
import type { Role } from '@/types'

const ROLE_HOME: Record<Role, string> = {
  ADMIN: '/admin/dashboard',
  CASHIER: '/admin/caja',
  COOK: '/admin/cocina',
}

const ROUTE_LABELS: Record<string, string> = {
  '/admin/dashboard': 'Dashboard',
  '/admin/caja': 'Caja',
  '/admin/cocina': 'Cocina',
  '/admin/inventario': 'Inventario',
  '/admin/historial': 'Historial',
  '/admin/productos': 'Productos',
  '/admin/usuarios': 'Usuarios',
}

const ROUTE_ROLES: Record<string, Role[]> = {
  '/admin/dashboard': ['ADMIN'],
  '/admin/caja': ['ADMIN', 'CASHIER'],
  '/admin/cocina': ['ADMIN', 'COOK'],
  '/admin/inventario': ['ADMIN'],
  '/admin/historial': ['ADMIN'],
  '/admin/productos': ['ADMIN'],
  '/admin/usuarios': ['ADMIN'],
}

export default function AdminLayout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const hasHydrated = useAuthStore((s) => s._hasHydrated)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)
  const sidebarHidden = useUiStore((s) => s.sidebarHidden)
  const setSidebarHidden = useUiStore((s) => s.setSidebarHidden)
  const setSidebarCollapsed = useUiStore((s) => s.setSidebarCollapsed)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), [])
  const toggleMobileMenu = useCallback(() => setMobileMenuOpen((v) => !v), [])

  useSocket()

  useEffect(() => {
    if (!hasHydrated) return

    if (!isAuthenticated || !user) {
      navigate('/auth/login', { replace: true })
      return
    }

    const allowedRoles = ROUTE_ROLES[pathname]
    if (allowedRoles && !allowedRoles.includes(user.role)) {
      navigate(ROLE_HOME[user.role], { replace: true })
    }
  }, [hasHydrated, isAuthenticated, user, pathname, navigate])

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    function onChange(e: MediaQueryListEvent | MediaQueryList) {
      if (e.matches) {
        setSidebarCollapsed(true)
        closeMobileMenu()
      }
    }
    onChange(mq)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [setSidebarCollapsed, closeMobileMenu])

  useEffect(() => {
    if (!mobileMenuOpen) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') closeMobileMenu()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileMenuOpen, closeMobileMenu])

  if (!hasHydrated || !isAuthenticated || !user) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-background">
        <span className="font-[family-name:var(--font-brand)] text-[2rem] tracking-[0.06em] text-[#0A0A0A] dark:text-[#F4F4F5]">
          ALTO CHORI
        </span>
        <p className="text-sm text-muted-foreground">Cargando...</p>
      </div>
    )
  }

  const pageTitle = ROUTE_LABELS[pathname] ?? 'Alto Chori'

  return (
    <div className="flex h-[100dvh] overflow-hidden app-shell">
      <Sidebar mobileOpen={mobileMenuOpen} onMobileClose={closeMobileMenu} />

      <div className="flex flex-col flex-1 min-w-0 min-h-0">
        <header
          className={`shrink-0 h-12 px-3.5 flex items-center gap-3 border-b border-border bg-card/90 backdrop-blur-sm z-30 ${
            sidebarHidden ? '' : 'lg:hidden'
          }`}
        >
          <HamburgerButton
            open={sidebarHidden ? false : mobileMenuOpen}
            onClick={() => {
              if (sidebarHidden) {
                setSidebarHidden(false)
                setMobileMenuOpen(true)
                return
              }
              toggleMobileMenu()
            }}
          />

          <div className="min-w-0 flex-1">
            <p className="page-title text-[15px] truncate">{pageTitle}</p>
          </div>

          <ThemeToggle compact className="shrink-0" />
          <UserMenu placement="header" />
        </header>

        <main className="flex-1 min-h-0 overflow-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
