import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Loader2, Settings2 } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { clearApiUrl, getApiUrl, isDesktopApp, setApiUrl } from '@/lib/runtimeConfig'
import ThemeToggle from '@/components/layout/ThemeToggle'
import BrandMark from '@/components/brand/BrandMark'
import type { Role } from '@/types'

const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(1, 'Requerido'),
})

type LoginForm = z.infer<typeof loginSchema>

const ROLE_REDIRECT: Record<Role, string> = {
  ADMIN: '/admin/dashboard',
  CASHIER: '/admin/caja',
  COOK: '/admin/cocina',
}

export default function LoginPage() {
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const hasHydrated = useAuthStore((s) => s._hasHydrated)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)
  const [isLoading, setIsLoading] = useState(false)
  const [showServer, setShowServer] = useState(false)
  const [serverUrl, setServerUrl] = useState(() => getApiUrl())

  useEffect(() => {
    if (!hasHydrated || !isAuthenticated || !user) return
    navigate(ROLE_REDIRECT[user.role], { replace: true })
  }, [hasHydrated, isAuthenticated, user, navigate])

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  async function onSubmit(data: LoginForm) {
    setIsLoading(true)
    try {
      const role = await login(data.email, data.password)
      navigate(ROLE_REDIRECT[role], { replace: true })
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo iniciar sesión. Revisá email y contraseña.'
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  if (!hasHydrated) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background text-muted-foreground text-sm">
        Cargando...
      </div>
    )
  }

  return (
    <div className="login-screen relative min-h-[100dvh] flex items-center justify-center px-4 py-8 overflow-hidden">
      <div className="login-screen__glow" aria-hidden />
      <div className="login-screen__grid" aria-hidden />

      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle compact />
      </div>

      <div className="relative z-10 w-full max-w-[22rem] animate-login-in">
        <header className="text-center mb-8">
          <p className="text-[10px] uppercase tracking-[0.28em] text-muted-foreground mb-3 font-[family-name:var(--font-body)]">
            Sistema de gestión
          </p>
          <BrandMark as="h1" className="text-[3.15rem] sm:text-[3.5rem]" />
          <p className="mt-3 text-sm text-muted-foreground font-[family-name:var(--font-body)]">
            Ingresá con tu cuenta del local
          </p>
        </header>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="login-panel space-y-4 rounded-2xl border border-border/80 bg-card/90 backdrop-blur-sm px-5 py-6 sm:px-6 shadow-[0_20px_50px_-28px_rgba(0,0,0,0.45)]"
        >
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Email
            </label>
            <input
              id="login-email"
              {...register('email')}
              type="email"
              autoComplete="email"
              placeholder="usuario@altochori.com"
              className="w-full bg-background/70 border border-border rounded-lg px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-[#0A0A0A]/40 dark:focus:border-primary focus:ring-2 focus:ring-[#0A0A0A]/8 dark:focus:ring-primary/20 transition-colors"
            />
            {errors.email && (
              <p className="text-destructive text-[11px]">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="block text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Contraseña
            </label>
            <input
              id="login-password"
              {...register('password')}
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full bg-background/70 border border-border rounded-lg px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-[#0A0A0A]/40 dark:focus:border-primary focus:ring-2 focus:ring-[#0A0A0A]/8 dark:focus:ring-primary/20 transition-colors"
            />
            {errors.password && (
              <p className="text-destructive text-[11px]">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-1 rounded-lg py-2.5 text-sm font-semibold tracking-wide transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 bg-[#0A0A0A] text-white hover:bg-[#1a1a1a] dark:bg-primary dark:text-primary-foreground dark:hover:bg-brand-hover"
          >
            {isLoading && <Loader2 size={15} className="animate-spin" />}
            {isLoading ? 'Ingresando...' : 'Ingresar'}
          </button>

          {!isDesktopApp() && (
            <div className="pt-3 border-t border-border/70">
              <button
                type="button"
                onClick={() => setShowServer((v) => !v)}
                className="flex items-center gap-1.5 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
              >
                <Settings2 size={12} />
                {showServer ? 'Ocultar servidor' : 'Configurar servidor'}
              </button>

              {showServer && (
                <div className="mt-2.5 space-y-2">
                  <label className="block text-[10px] text-muted-foreground">URL del backend</label>
                  <input
                    value={serverUrl}
                    onChange={(e) => setServerUrl(e.target.value)}
                    placeholder="http://192.168.1.10:8000"
                    className="w-full bg-background/70 border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:border-primary"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setApiUrl(serverUrl)
                        toast.success('Servidor guardado')
                      }}
                      className="flex-1 rounded-md bg-muted hover:bg-muted/80 text-foreground text-[10px] py-1.5 transition-colors"
                    >
                      Guardar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        clearApiUrl()
                        setServerUrl('http://localhost:8000')
                        toast.success('Servidor por defecto')
                      }}
                      className="rounded-md border border-border text-muted-foreground text-[10px] px-2.5 py-1.5 transition-colors"
                    >
                      Reset
                    </button>
                  </div>
                  <p className="text-[9px] text-muted-foreground leading-snug">
                    En celu/tablet usá la IP de la PC del local (ej. http://192.168.x.x:8000).
                  </p>
                </div>
              )}
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
