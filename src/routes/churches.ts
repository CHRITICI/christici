import { Hono } from 'hono'
import type { Bindings, Church } from '../types'
import { haversineKm, nextOccurrenceDate } from '../lib/helpers'

const churches = new Hono<{ Bindings: Bindings }>()

// GET /api/churches/filters — listes distinctes pour les filtres
churches.get('/filters', async (c) => {
  const db = c.env.DB
  const [countries, regions, cities, districts, denominations] = await Promise.all([
    db.prepare('SELECT DISTINCT country FROM churches WHERE published = 1 ORDER BY country').all(),
    db.prepare('SELECT DISTINCT region FROM churches WHERE published = 1 AND region IS NOT NULL ORDER BY region').all(),
    db.prepare('SELECT DISTINCT region, city FROM churches WHERE published = 1 AND city IS NOT NULL ORDER BY region, city').all(),
    db.prepare('SELECT DISTINCT city, district FROM churches WHERE published = 1 AND district IS NOT NULL ORDER BY city, district').all(),
    db.prepare('SELECT DISTINCT denomination FROM churches WHERE published = 1 AND denomination IS NOT NULL ORDER BY denomination').all(),
  ])
  return c.json({
    countries: countries.results.map((r) => (r as { country: string }).country),
    regions: regions.results.map((r) => (r as { region: string }).region),
    cities: cities.results,
    districts: districts.results,
    denominations: denominations.results.map((r) => (r as { denomination: string }).denomination),
  })
})

function buildChurchFilters(q: Record<string, string>) {
  const params: unknown[] = []
  let where = ' WHERE published = 1'

  if (q.country) { where += ' AND country = ?'; params.push(q.country) }
  if (q.region) { where += ' AND region = ?'; params.push(q.region) }
  if (q.city) { where += ' AND city = ?'; params.push(q.city) }
  if (q.district) { where += ' AND district = ?'; params.push(q.district) }
  if (q.denomination) { where += ' AND denomination = ?'; params.push(q.denomination) }
  if (q.status && ['a_verifier', 'verifiee', 'signalee'].includes(q.status)) {
    where += ' AND status = ?'; params.push(q.status)
  }
  if (q.has_pastor === '1') {
    where += " AND pastor_name IS NOT NULL AND trim(pastor_name) != ''"
  }
  if (q.has_capacity === '1') {
    where += ' AND capacity IS NOT NULL AND capacity > 0'
  }
  if (q.pastor) {
    where += ' AND pastor_name LIKE ?'
    params.push(`%${q.pastor.slice(0, 100)}%`)
  }
  if (q.q) {
    where += ' AND (name LIKE ? OR description LIKE ? OR pastor_name LIKE ? OR city LIKE ? OR district LIKE ? OR address LIKE ? OR denomination LIKE ?)'
    const like = `%${q.q.slice(0, 100)}%`
    params.push(like, like, like, like, like, like, like)
  }

  return { where, params }
}

// GET /api/churches/map — marqueurs légers pour la vue carte (respecte les mêmes filtres)
churches.get('/map', async (c) => {
  const q = c.req.query()
  const limit = Math.min(Math.max(Number(q.limit) || 400, 1), 1500)
  const { where, params } = buildChurchFilters(q)
  const { results } = await c.env.DB
    .prepare(
      `SELECT id, name, slug, denomination, city, district, status, pastor_name, capacity, latitude, longitude
       FROM churches${where} AND latitude IS NOT NULL AND longitude IS NOT NULL
       ORDER BY featured DESC, name ASC LIMIT ?`
    )
    .bind(...params, limit)
    .all()
  return c.json({ items: results })
})

// GET /api/churches — liste + filtres + recherche pasteur + proximité
churches.get('/', async (c) => {
  const q = c.req.query()
  const limit = Math.min(Math.max(Number(q.limit) || 20, 1), 100)
  const page = Math.max(Number(q.page) || 1, 1)
  const offset = (page - 1) * limit
  const { where, params } = buildChurchFilters(q)

  if (q.near) {
    const parts = q.near.split(',').map(Number)
    if (parts.length !== 2 || !parts.every((n) => Number.isFinite(n))) {
      return c.json({ error: 'Paramètre "near" invalide (format : lat,lng)' }, 400)
    }
    const [lat, lng] = parts
    const radius = Math.min(Math.max(Number(q.radius) || 50, 1), 500)

    const dLat = radius / 111
    const dLng = radius / (111 * Math.cos((lat * Math.PI) / 180) || 1)
    const { results } = await c.env.DB
      .prepare(
        `SELECT * FROM churches${where}
          AND latitude IS NOT NULL AND longitude IS NOT NULL
          AND latitude BETWEEN ? AND ? AND longitude BETWEEN ? AND ?`
      )
      .bind(...params, lat - dLat, lat + dLat, lng - dLng, lng + dLng)
      .all<Church>()

    const withDistance = results
      .map((ch) => ({ ...ch, distance_km: haversineKm(lat, lng, ch.latitude!, ch.longitude!) }))
      .filter((ch) => ch.distance_km <= radius)
      .sort((a, b) => a.distance_km - b.distance_km)

    const total = withDistance.length
    return c.json({
      items: withDistance.slice(offset, offset + limit),
      total,
      page,
      pages: Math.ceil(total / limit),
    })
  }

  const [countResult, listResult] = await Promise.all([
    c.env.DB.prepare(`SELECT COUNT(*) AS total FROM churches${where}`).bind(...params).first<{ total: number }>(),
    c.env.DB.prepare(`SELECT * FROM churches${where} ORDER BY featured DESC, name ASC LIMIT ? OFFSET ?`).bind(...params, limit, offset).all(),
  ])

  return c.json({
    items: listResult.results,
    total: countResult?.total ?? 0,
    page,
    pages: Math.ceil((countResult?.total ?? 0) / limit),
  })
})

// GET /api/churches/:slug — fiche détaillée + créneaux de culte + capacité en cours
churches.get('/:slug', async (c) => {
  const item = await c.env.DB
    .prepare('SELECT * FROM churches WHERE slug = ? AND published = 1')
    .bind(c.req.param('slug'))
    .first<Church>()
  if (!item) return c.json({ error: 'Église introuvable' }, 404)

  const { results: rawSlots } = await c.env.DB
    .prepare('SELECT * FROM service_slots WHERE church_id = ? AND active = 1 ORDER BY day_of_week, start_time')
    .bind(item.id)
    .all<any>()

  const slots = []
  for (const s of rawSlots) {
    const occurrenceDate = nextOccurrenceDate(Number(s.day_of_week))
    const sess = await c.env.DB
      .prepare(
        "SELECT headcount, reserved_seats FROM capacity_sessions WHERE target_type = 'service_slot' AND target_id = ? AND occurrence_date = ?"
      )
      .bind(s.id, occurrenceDate)
      .first<{ headcount: number; reserved_seats: number }>()
    const cap = s.capacity ?? item.capacity ?? null
    const headcount = Number(sess?.headcount ?? 0)
    const reserved = Number(sess?.reserved_seats ?? 0)
    const committed = headcount + reserved
    slots.push({
      ...s,
      effective_capacity: cap,
      occurrence_date: occurrenceDate,
      headcount,
      reserved_seats: reserved,
      remaining: cap != null ? Math.max(0, cap - committed) : null,
    })
  }

  return c.json({ item, slots })
})

export default churches
