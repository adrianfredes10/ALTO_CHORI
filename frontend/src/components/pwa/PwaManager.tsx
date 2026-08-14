import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Download, RefreshCw, X } from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const CHECK_MS = 15_000

export default function PwaManager() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [showInstall, setShowInstall] = useState(false)
  const [dismissedInstall, setDismissedInstall] = useState(false)
  const [needReload, setNeedReload] = useState(false)

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return
      const ping = () => {
        void registration.update()
      }
      ping()
      setInterval(ping, CHECK_MS)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') ping()
      })
    },
  })

  useEffect(() => {
    let stopped = false

    async function checkVersion() {
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' })
        if (!res.ok || stopped) return
        const data = (await res.json()) as { id?: string }
        if (data.id && data.id !== __APP_BUILD_ID__) {
          setNeedReload(true)
        }
      } catch {
        // sin version.json (dev) no molestamos
      }
    }

    void checkVersion()
    const id = window.setInterval(checkVersion, CHECK_MS)
    function onVis() {
      if (document.visibilityState === 'visible') void checkVersion()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      stopped = true
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  useEffect(() => {
    function onBeforeInstall(e: Event) {
      e.preventDefault()
      setInstallEvent(e as BeforeInstallPromptEvent)
      if (!dismissedInstall) setShowInstall(true)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall)
  }, [dismissedInstall])

  async function handleInstall() {
    if (!installEvent) return
    await installEvent.prompt()
    const { outcome } = await installEvent.userChoice
    if (outcome === 'accepted') {
      setShowInstall(false)
      setInstallEvent(null)
    }
  }

  function dismissInstall() {
    setShowInstall(false)
    setDismissedInstall(true)
  }

  function handleUpdate() {
    if (needRefresh) {
      updateServiceWorker(true)
      return
    }
    window.location.reload()
  }

  function dismissUpdate() {
    setNeedRefresh(false)
    setNeedReload(false)
  }

  const showUpdate = needRefresh || needReload

  return (
    <>
      {showInstall && installEvent && (
        <div className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-4 sm:max-w-sm z-[100] rounded-xl border border-border bg-card p-3 shadow-xl">
          <div className="flex items-start gap-2">
            <Download size={16} className="text-primary shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-foreground">
                Instalar{' '}
                <span className="font-[family-name:var(--font-brand)] text-[#0A0A0A] dark:text-[#F4F4F5] tracking-[0.05em] text-[0.95rem]">
                  ALTO CHORI
                </span>
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Agregá la app al inicio de tu celular o tablet.
              </p>
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={handleInstall}
                  className="flex-1 rounded-md btn-brand text-[10px] font-semibold py-1.5"
                >
                  Instalar
                </button>
                <button
                  type="button"
                  onClick={dismissInstall}
                  className="rounded-md border border-border text-muted-foreground text-[10px] px-2.5 py-1.5"
                >
                  Ahora no
                </button>
              </div>
            </div>
            <button type="button" onClick={dismissInstall} className="text-muted-foreground p-0.5">
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {showUpdate && (
        <div className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-4 sm:max-w-sm z-[100] rounded-xl border border-primary/40 bg-card p-3 shadow-xl">
          <div className="flex items-start gap-2">
            <RefreshCw size={16} className="text-primary shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-foreground">Actualización disponible</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Hay una versión nueva de la app.
              </p>
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={handleUpdate}
                  className="flex-1 rounded-md btn-brand text-[10px] font-semibold py-1.5"
                >
                  Actualizar
                </button>
                <button
                  type="button"
                  onClick={dismissUpdate}
                  className="rounded-md border border-border text-muted-foreground text-[10px] px-2.5 py-1.5"
                >
                  Más tarde
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
