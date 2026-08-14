import { useEffect, useState, type ReactNode } from 'react'
import { useAuthStore } from '@/store/authStore'
import { api } from '@/lib/api'
import type { User } from '@/types'

export function AuthHydration({ children }: { children: ReactNode }) {
  const token = useAuthStore((s) => s.token)
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const logout = useAuthStore((s) => s.logout)
  const setHasHydrated = useAuthStore((s) => s.setHasHydrated)
  const _hasHydrated = useAuthStore((s) => s._hasHydrated)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const unsub = useAuthStore.persist.onFinishHydration(() => {
      setHasHydrated(true)
    })
    if (useAuthStore.persist.hasHydrated()) {
      setHasHydrated(true)
    }
    return unsub
  }, [setHasHydrated])

  useEffect(() => {
    if (!_hasHydrated) return

    let cancelled = false

    async function hydrate() {
      if (!token) {
        if (!cancelled) setReady(true)
        return
      }

      if (user) {
        if (!cancelled) setReady(true)
        return
      }

      try {
        const { data } = await api.get<User>('/api/auth/me')
        if (!cancelled) setUser(data)
      } catch {
        if (!cancelled) logout()
      } finally {
        if (!cancelled) setReady(true)
      }
    }

    void hydrate()
    return () => {
      cancelled = true
    }
  }, [_hasHydrated, token, user, setUser, logout])

  if (!_hasHydrated || !ready) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <span className="font-[family-name:var(--font-brand)] text-[2.4rem] tracking-[0.06em] text-[#0A0A0A] dark:text-[#F4F4F5]">
          ALTO CHORI
        </span>
        <div className="w-7 h-7 rounded-full border-2 border-[#0A0A0A]/20 border-t-[#0A0A0A] dark:border-primary/25 dark:border-t-primary animate-spin" />
      </div>
    )
  }

  return children
}
