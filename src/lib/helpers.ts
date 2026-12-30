// Utilitaires partagés (100% compatibles Cloudflare Workers & Node 22 Web APIs)

export function slugify(text: string, fallback = 'item'): string {
  return (
    String(text || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase()
      .slice(0, 80) || fallback
  )
}

export async function uniqueSlug(
  db: D1Database,
  table: string,
  base: string,
  excludeId?: number
): Promise<string> {
  let slug = base
  let i = 1
  for (;;) {
    const row = excludeId
      ? await db.prepare(`SELECT id FROM ${table} WHERE slug = ? AND id != ?`).bind(slug, excludeId).first()
      : await db.prepare(`SELECT id FROM ${table} WHERE slug = ?`).bind(slug).first()
    if (!row) return slug
    i++
    slug = `${base}-${i}`
  }
}

export function normalizeHttpUrl(raw: unknown): string | null {
  const s = String(raw ?? '').trim()
  if (!s) return null
  const lower = s.toLowerCase()
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return null
  }
  if (/^https?:\/\//i.test(s)) return s.slice(0, 300)
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(s)) return `https://${s}`.slice(0, 300)
  return null
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10)
}

export const DAYS_FR = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'] as const

export function dayLabelFr(day: number): string {
  return DAYS_FR[day] ?? 'Dimanche'
}

export function nextOccurrenceDate(dayOfWeek: number): string {
  const now = new Date()
  const currentDay = now.getUTCDay()
  const diff = (dayOfWeek - currentDay + 7) % 7
  const target = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + diff))
  return target.toISOString().slice(0, 10)
}

export function generateBookingCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = new Uint8Array(6)
  crypto.getRandomValues(bytes)
  let out = 'CHR-'
  for (let i = 0; i < 6; i++) {
    out += alphabet[bytes[i] % alphabet.length]
  }
  return out
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(lat2 - lat1)
  const dLng = rad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.asin(Math.sqrt(a))
}
