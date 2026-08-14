import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, Shield, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { isDesktopApp } from '@/lib/runtimeConfig'
import { useAuthStore } from '@/store/authStore'
import ChangePasswordModal from '@/components/layout/ChangePasswordModal'
import ThemeToggle from '@/components/layout/ThemeToggle'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface UserMenuProps {
  compact?: boolean
  className?: string
  placement?: 'sidebar' | 'header'
}

export default function UserMenu({
  compact = false,
  className,
  placement = 'sidebar',
}: UserMenuProps) {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  const [open, setOpen] = useState(false)
  const [securityOpen, setSecurityOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  if (!user) return null

  const lanUrl = window.__ALTOCHORI__?.lanUrl

  function copyLanUrl() {
    if (!lanUrl) return
    navigator.clipboard.writeText(lanUrl).then(() => {
      toast.success('URL copiada para tablet/celu')
    })
  }

  function handleLogoutConfirm() {
    setLogoutOpen(false)
    setOpen(false)
    logout()
    navigate('/auth/login')
    toast.success('Sesión cerrada')
  }

  return (
    <>
      <div ref={menuRef} className={cn('relative', className)}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Menú de usuario"
          aria-expanded={open}
          className={cn(
            'flex items-center rounded-lg transition-colors',
            'text-muted-foreground hover:bg-muted hover:text-foreground',
            compact
              ? 'justify-center w-9 h-9 mx-auto'
              : 'gap-2.5 w-full px-3 py-2',
            placement === 'header' && 'w-9 h-9 justify-center px-0 py-0 shrink-0'
          )}
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-primary shrink-0">
            <UserRound size={15} />
          </span>
          {!compact && placement === 'sidebar' && (
            <span className="text-xs truncate flex-1 text-left">{user.name}</span>
          )}
        </button>

        {open && (
          <div
            className={cn(
              'absolute z-[60] min-w-[11.5rem] rounded-xl border border-border bg-card shadow-xl overflow-hidden',
              placement === 'header'
                ? 'right-0 top-[calc(100%+6px)]'
                : compact
                  ? 'left-[calc(100%+8px)] bottom-0'
                  : 'left-0 right-0 bottom-[calc(100%+6px)]'
            )}
          >
            <div className="p-1">
              <ThemeToggle />
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  setSecurityOpen(true)
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-foreground hover:bg-muted transition-colors"
              >
                <Shield size={14} className="text-muted-foreground" />
                Seguridad
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  setLogoutOpen(true)
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-destructive hover:bg-destructive/10 transition-colors"
              >
                <LogOut size={14} />
                Cerrar sesión
              </button>
            </div>

            <div className="border-t border-border px-3 py-2.5 bg-background/60">
              <p className="text-xs font-medium text-foreground truncate">{user.name}</p>
              <p className="text-[10px] text-muted-foreground truncate mt-0.5">{user.email}</p>
              {isDesktopApp() && lanUrl && (
                <button
                  type="button"
                  onClick={copyLanUrl}
                  className="mt-2 w-full text-left rounded-md border border-border px-2 py-1.5 hover:bg-muted transition-colors"
                >
                  <p className="text-[9px] text-muted-foreground">Tablet / celu en red</p>
                  <p className="text-[10px] text-primary truncate">{lanUrl}</p>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <ChangePasswordModal open={securityOpen} onClose={() => setSecurityOpen(false)} />

      <Dialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <DialogContent className="bg-card border-border text-foreground sm:max-w-[22rem]">
          <DialogHeader>
            <DialogTitle>Cerrar sesión</DialogTitle>
            <DialogDescription>
              ¿Salís de{' '}
              <span className="font-[family-name:var(--font-brand)] text-[#0A0A0A] dark:text-[#F4F4F5] tracking-[0.06em] text-[1.05rem] inline-block align-[-0.08em]">
                ALTO CHORI
              </span>
              ?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setLogoutOpen(false)}
              className="w-full sm:w-auto rounded-lg border border-border bg-transparent px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleLogoutConfirm}
              className="w-full sm:w-auto rounded-lg bg-[#0A0A0A] dark:bg-destructive px-4 py-2 text-sm font-medium text-white hover:bg-[#1a1a1a] dark:hover:bg-red-600 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              Sí, salir
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
