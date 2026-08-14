import axios from 'axios'
import { getApiUrl } from '@/lib/runtimeConfig'
import { useAuthStore } from '@/store/authStore'

export const api = axios.create()

api.interceptors.request.use((config) => {
  config.baseURL = getApiUrl()
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const isLoginRequest = error.config?.url?.includes('/auth/login')
    if (error.response?.status === 401 && !isLoginRequest) {
      const { logout, _hasHydrated } = useAuthStore.getState()
      if (!_hasHydrated) return Promise.reject(error)

      logout()
      const onLoginPage = window.location.pathname.startsWith('/auth/login')
      if (!onLoginPage) {
        window.location.href = '/auth/login'
      }
    }
    return Promise.reject(error)
  }
)
