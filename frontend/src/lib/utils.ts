import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0,
  }).format(amount)
}

const AR_TIMEZONE = 'America/Argentina/Buenos_Aires'

/** Parsea timestamps del API (UTC sin zona) como hora real de Argentina. */
export function parseApiDate(isoString: string): Date {
  const normalized = isoString.includes('T') ? isoString : isoString.replace(' ', 'T')
  const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/.test(normalized)
  return new Date(hasTimezone ? normalized : `${normalized}Z`)
}

export function formatTime(isoString: string): string {
  return parseApiDate(isoString).toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: AR_TIMEZONE,
  })
}

export function sortOrdersByCreatedAt<T extends { created_at: string }>(orders: T[]): T[] {
  return [...orders].sort(
    (a, b) => parseApiDate(a.created_at).getTime() - parseApiDate(b.created_at).getTime()
  )
}

export const ORDER_STATUS_LABEL: Record<string, string> = {
  NEW: 'Nuevo',
  PREPARING: 'En preparación',
  FINISHED: 'Finalizado',
}

export const ORDER_TYPE_LABEL: Record<string, string> = {
  LOCAL: 'Local',
  DELIVERY: 'Delivery',
}

export const PAYMENT_LABEL: Record<string, string> = {
  CASH: 'Efectivo',
  QR: 'QR',
}
