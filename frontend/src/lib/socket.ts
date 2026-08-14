import { io, type Socket } from 'socket.io-client'
import { getWsUrl } from '@/lib/runtimeConfig'

let socket: Socket | null = null
let currentToken: string | null = null
let currentUrl: string | null = null

export function getSocket(token: string): Socket {
  const url = getWsUrl()

  if (socket && (currentToken !== token || currentUrl !== url)) {
    socket.removeAllListeners()
    socket.disconnect()
    socket = null
  }

  if (!socket) {
    currentToken = token
    currentUrl = url
    socket = io(url, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 800,
      reconnectionDelayMax: 4000,
      timeout: 12000,
      path: '/socket.io',
      autoConnect: true,
      forceNew: false,
    })

    socket.on('reconnect_attempt', () => {
      if (socket) {
        socket.auth = { token: currentToken }
      }
    })
  }

  if (!socket.connected) {
    socket.connect()
  }

  return socket
}

export function disconnectSocket(): void {
  socket?.removeAllListeners()
  socket?.disconnect()
  socket = null
  currentToken = null
  currentUrl = null
}

export function isSocketConnected(): boolean {
  return socket?.connected ?? false
}

export function ensureSocketConnected(token: string): Socket {
  const s = getSocket(token)
  if (!s.connected) {
    s.connect()
  }
  return s
}
