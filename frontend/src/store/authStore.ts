import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import axios from 'axios'
import { api } from '@/lib/api'
import { disconnectSocket } from '@/lib/socket'
import type { Role, User } from '@/types'

const TOKEN_KEY = 'access_token'

interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  _hasHydrated: boolean
  login: (email: string, password: string) => Promise<Role>
  logout: () => void
  setUser: (user: User) => void
  setHasHydrated: (value: boolean) => void
}

function syncToken(token: string | null) {
  if (typeof window === 'undefined') return
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

function loginErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return 'No hay conexión con el servidor. Verificá que Alto Chori esté abierto en la PC.'
    }
    const detail = error.response.data?.detail
    if (typeof detail === 'string' && detail.trim()) {
      if (error.response.status === 403 || detail.toLowerCase().includes('desactiv')) {
        return detail
      }
    }
    if (error.response.status === 401) {
      return 'Email o contraseña incorrectos.'
    }
    if (error.response.status === 403) {
      return typeof detail === 'string' && detail.trim()
        ? detail
        : 'Cuenta desactivada. Pedile al admin que la reactive.'
    }
    if (error.response.status >= 500) {
      return 'Error del servidor. Probá de nuevo en unos segundos.'
    }
  }
  return 'No se pudo iniciar sesión. Revisá email y contraseña.'
}

export class LoginError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'LoginError'
  }
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      _hasHydrated: false,

      login: async (email, password) => {
        let data: {
          access_token: string
          role: Role
          user_id: string
          name: string
        }

        try {
          const res = await api.post('/api/auth/login', { email, password })
          data = res.data
        } catch (error) {
          throw new LoginError(loginErrorMessage(error))
        }

        syncToken(data.access_token)
        set({ token: data.access_token, isAuthenticated: true })

        try {
          const meRes = await api.get('/api/auth/me')
          set({ user: meRes.data })
          return meRes.data.role as Role
        } catch {
          // Fallback: el login ya devolvió rol/nombre; no bloquear el ingreso
          const fallbackUser: User = {
            id: String(data.user_id),
            name: data.name,
            email,
            role: data.role,
            is_active: true,
            created_at: new Date().toISOString(),
          }
          set({ user: fallbackUser })
          return data.role
        }
      },

      logout: () => {
        syncToken(null)
        disconnectSocket()
        set({ user: null, token: null, isAuthenticated: false })
      },

      setUser: (user) => set({ user }),

      setHasHydrated: (value) => set({ _hasHydrated: value }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        syncToken(state?.token ?? null)
        state?.setHasHydrated(true)
      },
    }
  )
)
