const STORAGE_KEY = 'altochori_api_url'

const DESKTOP_API_PORT = 18747

declare global {
  interface Window {
    __ALTOCHORI__?: {
      apiUrl?: string
      lanUrl?: string
      isDesktop?: boolean
    }
  }
}

function normalizeUrl(url: string): string {
  return url.replace(/\/+$/, '')
}

function resolveLanApiUrl(): string | null {
  const host = window.location.hostname
  if (!host || host === 'localhost' || host === '127.0.0.1') {
    return null
  }
  return `http://${host}:${DESKTOP_API_PORT}`
}

export function getApiUrl(): string {
  if (window.__ALTOCHORI__?.apiUrl) {
    return normalizeUrl(window.__ALTOCHORI__.apiUrl)
  }

  const lanApi = resolveLanApiUrl()
  if (lanApi) {
    return lanApi
  }

  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored) {
    return normalizeUrl(stored)
  }

  const env = import.meta.env.VITE_API_URL
  if (env) {
    return normalizeUrl(env)
  }

  return 'http://localhost:8000'
}

export function getWsUrl(): string {
  const wsEnv = import.meta.env.VITE_WS_URL
  if (wsEnv) {
    return normalizeUrl(wsEnv)
  }
  return getApiUrl()
}

export function setApiUrl(url: string): void {
  localStorage.setItem(STORAGE_KEY, normalizeUrl(url))
}

export function clearApiUrl(): void {
  localStorage.removeItem(STORAGE_KEY)
}

export function isDesktopApp(): boolean {
  return window.__ALTOCHORI__?.isDesktop === true
}
