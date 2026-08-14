import { Link, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import {
  LayoutDashboard,
  ShoppingCart,
  ChefHat,
  Package,
  History,
  UtensilsCrossed,
  Users,
  ChevronLeft,
  ChevronRight,
  PanelLeftClose,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { useUiStore } from '@/store/uiStore'
import UserMenu from '@/components/layout/UserMenu'
import ThemeToggle from '@/components/layout/ThemeToggle'
import BrandMark from '@/components/brand/BrandMark'
import type { Role } from '@/types'

interface NavItem {
  label: string
  href: string
  icon: React.ReactNode
  roles: Role[]
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/admin/dashboard', icon: <LayoutDashboard size={16} />, roles: ['ADMIN'] },
  { label: 'Caja', href: '/admin/caja', icon: <ShoppingCart size={16} />, roles: ['ADMIN', 'CASHIER'] },
  { label: 'Cocina', href: '/admin/cocina', icon: <ChefHat size={16} />, roles: ['ADMIN', 'COOK'] },
  { label: 'Inventario', href: '/admin/inventario', icon: <Package size={16} />, roles: ['ADMIN'] },
  { label: 'Historial', href: '/admin/historial', icon: <History size={16} />, roles: ['ADMIN'] },
  { label: 'Productos', href: '/admin/productos', icon: <UtensilsCrossed size={16} />, roles: ['ADMIN'] },
  { label: 'Usuarios', href: '/admin/usuarios', icon: <Users size={16} />, roles: ['ADMIN'] },
]

interface SidebarProps {
  mobileOpen?: boolean
  onMobileClose?: () => void
}

export default function Sidebar({ mobileOpen = false, onMobileClose }: SidebarProps) {
  const { pathname } = useLocation()
  const user = useAuthStore((s) => s.user)
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed)
  const sidebarHidden = useUiStore((s) => s.sidebarHidden)
  const toggleSidebarCollapsed = useUiStore((s) => s.toggleSidebarCollapsed)
  const toggleSidebarHidden = useUiStore((s) => s.toggleSidebarHidden)

  const visibleItems = NAV_ITEMS.filter(
    (item) => user?.role && item.roles.includes(user.role)
  )

  const isDrawer = mobileOpen
  const compact = sidebarCollapsed && !isDrawer
  const showLabels = isDrawer || !compact

  useEffect(() => {
    onMobileClose?.()
  }, [pathname])

  function handleHide() {
    toggleSidebarHidden()
    onMobileClose?.()
  }

  if (sidebarHidden) {
    return null
  }

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          className="lg:hidden fixed inset-0 z-40 bg-black/65 backdrop-blur-[2px]"
          onClick={onMobileClose}
        />
      )}

      <aside
        className={cn(
          'flex flex-col shrink-0 h-full bg-card border-r border-border z-50',
          'fixed lg:static inset-y-0 left-0',
          'transition-[transform,width] duration-300 ease-out',
          'shadow-xl lg:shadow-none',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          showLabels ? 'w-[min(15rem,85vw)] lg:w-52' : 'w-[min(15rem,85vw)] lg:w-14'
        )}
      >
        <div
          className={cn(
            'border-b border-border shrink-0',
            compact ? 'px-2 py-2.5' : 'px-3 py-3'
          )}
        >
          <div
            className={cn(
              'flex items-center',
              compact ? 'flex-col gap-1.5' : 'justify-between gap-2'
            )}
          >
            {showLabels ? (
              <BrandMark className="truncate" />
            ) : (
              <BrandMark compact />
            )}

            <div className={cn('flex items-center gap-0.5', compact && 'flex-col')}>
              <button
                type="button"
                onClick={toggleSidebarCollapsed}
                className="hidden lg:flex p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                aria-label={compact ? 'Expandir menú' : 'Compactar menú'}
                title={compact ? 'Expandir' : 'Compactar'}
              >
                {compact ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
              </button>
              <button
                type="button"
                onClick={handleHide}
                className="hidden lg:flex p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                aria-label="Ocultar menú"
                title="Ocultar menú"
              >
                <PanelLeftClose size={14} />
              </button>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-2 py-2 space-y-0.5 overflow-y-auto overscroll-contain min-h-0">
          {visibleItems.map((item) => {
            const active = pathname === item.href
            return (
              <Link
                key={item.href}
                to={item.href}
                title={item.label}
                className={cn(
                  'flex items-center rounded-lg text-[13px] transition-colors',
                  showLabels ? 'gap-2.5 px-2.5 py-2.5' : 'justify-center px-2 py-2.5',
                  active
                    ? 'bg-[#0A0A0A] text-white font-semibold dark:bg-primary/15 dark:text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <span className={cn('shrink-0', active && 'text-white dark:text-primary')}>{item.icon}</span>
                {showLabels && <span className="truncate tracking-[-0.01em]">{item.label}</span>}
              </Link>
            )
          })}
        </nav>

        <div className="px-2 py-2 border-t border-border shrink-0 space-y-0.5">
          <ThemeToggle compact={!showLabels} />
          <UserMenu compact={!showLabels} placement="sidebar" />
        </div>
      </aside>
    </>
  )
}
