import { Hono } from 'hono'
import type { AppVariables, Bindings } from '../types'
import { normalizeHttpUrl } from '../lib/helpers'

const submissions = new Hono<{ Bindings: Bindings; Variables: AppVariables }>()

const VALID_KINDS = ['church', 'organisation', 'profil', 'affaire', 'autre', 'event'] as const

function optStr(v: unknown, max: number): string | null {
  const s = String(v ?? '').trim()
  return s ? s.slice(0, max) : null
}

function optNum(v: unknown, min: number, max: number): number | null {
  if (v === '' || v == null) return null
  const n = Number(v)
  if (!Number.isFinite(n) || n < min || n > max) return null
  return n
}

function optInt(v: unknown, min: number, max: number): number | null {
  if (v === '' || v == null) return null
  const n = Number(v)
  if (!Number.isInteger(n) || n < min || n > max) return null
  return n
}

// POST /api/submissions — demande d'inscription ou collecte terrain (hors ligne idempotent via client_uuid)
submissions.post('/', async (c) => {
  let body: Record<string, unknown>
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: 'Corps de requête JSON invalide' }, 400)
  }

  const clientUuid = optStr(body.client_uuid, 80)
  if (clientUuid) {
    const existing = await c.env.DB
      .prepare('SELECT id, status FROM submissions WHERE client_uuid = ?')
      .bind(clientUuid)
      .first<{ id: number; status: string }>()
    if (existing) {
      return c.json({ success: true, id: existing.id, duplicate: true }, 200)
    }
  }

  const rawKind = String(body.kind ?? '').trim()
  if (!VALID_KINDS.includes(rawKind as (typeof VALID_KINDS)[number])) {
    return c.json({ error: "Type d'inscription invalide" }, 400)
  }

  const dbKind = rawKind === 'event' ? 'autre' : rawKind
  const subKind = rawKind === 'event' ? 'event' : optStr(body.sub_kind, 40)

  const name = String(body.name ?? '').trim()
  const contact = String(body.contact ?? '').trim()
  if (name.length < 2 || name.length > 150) {
    return c.json({ error: 'Le nom doit contenir entre 2 et 150 caractères' }, 400)
  }
  if (contact.length < 5 || contact.length > 150) {
    return c.json({ error: 'Un contact valide (téléphone ou email) est requis' }, 400)
  }

  const category = optStr(body.category, 100)
  const categoryId = optInt(body.category_id, 1, 1_000_000)
  const country = optStr(body.country, 80) || 'Togo'
  const region = optStr(body.region, 100)
  const city = optStr(body.city, 100)
  const district = optStr(body.district, 100)
  const address = optStr(body.address, 250)
  const phone = optStr(body.phone, 50)
  const email = optStr(body.email, 150)
  const website = normalizeHttpUrl(body.website)
  const blogUrl = normalizeHttpUrl(body.blog_url)
  const pastorName = optStr(body.pastor_name, 150)
  const serviceTimes = optStr(body.service_times, 250)
  const capacity = optInt(body.capacity, 1, 500_000)
  const latitude = optNum(body.latitude, -90, 90)
  const longitude = optNum(body.longitude, -180, 180)
  const gpsAccuracy = optNum(body.gps_accuracy, 0, 50_000)
  const photoKey = optStr(body.photo_key, 200)
  const message = optStr(body.message, 2000)

  let payloadJson = '{}'
  if (body.payload_json && typeof body.payload_json === 'object') {
    payloadJson = JSON.stringify(body.payload_json).slice(0, 4000)
  } else if (typeof body.payload_json === 'string') {
    payloadJson = body.payload_json.slice(0, 4000)
  }

  const user = c.get('user')

  const result = await c.env.DB
    .prepare(
      `INSERT INTO submissions (
        kind, sub_kind, name, category, category_id, country, region, city, district, address,
        phone, email, website, blog_url, pastor_name, service_times, capacity,
        latitude, longitude, gps_accuracy, photo_key, contact, message, payload_json,
        client_uuid, submitted_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      dbKind,
      subKind,
      name.slice(0, 150),
      category,
      categoryId,
      country,
      region,
      city,
      district,
      address,
      phone,
      email,
      website,
      blogUrl,
      pastorName,
      serviceTimes,
      capacity,
      latitude,
      longitude,
      gpsAccuracy,
      photoKey,
      contact.slice(0, 150),
      message,
      payloadJson,
      clientUuid,
      user ? user.id : null
    )
    .run()

  return c.json({ success: true, id: result.meta.last_row_id }, 201)
})

export default submissions
