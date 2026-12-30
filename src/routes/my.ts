// Espace personnel & gestion responsable (/api/my/*)
import { Hono } from 'hono'
import type { AppVariables, Bindings } from '../types'
import { requireAuth } from '../lib/auth'
import { normalizeHttpUrl, slugify, uniqueSlug } from '../lib/helpers'

const my = new Hono<{ Bindings: Bindings; Variables: AppVariables }>()

my.use('/*', requireAuth)

// GET /api/my/dashboard — fiches revendiquées, créneaux, événements, soumissions et réservations
my.get('/dashboard', async (c) => {
  const user = c.get('user')!
  const db = c.env.DB

  const [churches, directory, profiles, events, claims, submissions, reservations] = await Promise.all([
    db.prepare('SELECT * FROM churches WHERE claimed_by = ? ORDER BY name ASC').bind(user.id).all<any>(),
    db.prepare(
      `SELECT e.*, cat.name AS category_name, cat.grp AS category_grp
       FROM directory_entries e JOIN categories cat ON cat.id = e.category_id
       WHERE e.claimed_by = ? ORDER BY e.name ASC`
    ).bind(user.id).all(),
    db.prepare(
      `SELECT p.*, cat.name AS category_name
       FROM profiles p JOIN categories cat ON cat.id = p.category_id
       WHERE p.claimed_by = ? ORDER BY p.full_name ASC`
    ).bind(user.id).all(),
    db.prepare(
      `SELECT e.* FROM events e
       LEFT JOIN churches ch ON ch.id = e.church_id
       WHERE e.created_by = ? OR ch.claimed_by = ?
       ORDER BY e.start_date DESC LIMIT 50`
    ).bind(user.id, user.id).all(),
    db.prepare(
      `SELECT cl.*,
         CASE cl.entity_type
           WHEN 'church' THEN (SELECT name FROM churches WHERE id = cl.entity_id)
           WHEN 'directory' THEN (SELECT name FROM directory_entries WHERE id = cl.entity_id)
           WHEN 'profile' THEN (SELECT full_name FROM profiles WHERE id = cl.entity_id)
         END AS entity_name
       FROM claims cl WHERE cl.user_id = ? ORDER BY cl.created_at DESC LIMIT 30`
    ).bind(user.id).all(),
    db.prepare('SELECT * FROM submissions WHERE submitted_by = ? ORDER BY created_at DESC LIMIT 30').bind(user.id).all(),
    db.prepare('SELECT * FROM reservations WHERE user_id = ? ORDER BY created_at DESC LIMIT 30').bind(user.id).all(),
  ])

  const churchIds = (churches.results || []).map((ch: any) => ch.id)
  let slots: any[] = []
  if (churchIds.length) {
    const placeholders = churchIds.map(() => '?').join(',')
    const sRes = await db
      .prepare(`SELECT * FROM service_slots WHERE church_id IN (${placeholders}) ORDER BY church_id, day_of_week, start_time`)
      .bind(...churchIds)
      .all()
    slots = sRes.results
  }

  return c.json({
    churches: churches.results,
    slots,
    directory: directory.results,
    profiles: profiles.results,
    events: events.results,
    claims: claims.results,
    submissions: submissions.results,
    reservations: reservations.results,
  })
})

// PUT /api/my/churches/:id — mise à jour par le responsable revendiqué (ou admin)
my.put('/churches/:id', async (c) => {
  const user = c.get('user')!
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'ID invalide' }, 400)

  const row = await c.env.DB.prepare('SELECT id, claimed_by FROM churches WHERE id = ?').bind(id).first<any>()
  if (!row) return c.json({ error: 'Fiche introuvable' }, 404)
  if (user.role !== 'admin' && row.claimed_by !== user.id) {
    return c.json({ error: 'Accès réservé au responsable de cette église' }, 403)
  }

  const body = await c.req.json().catch(() => null) as Record<string, unknown> | null
  if (!body) return c.json({ error: 'JSON invalide' }, 400)

  const allowedText = ['denomination', 'description', 'region', 'city', 'district', 'address', 'phone', 'email', 'pastor_name', 'pastor_title', 'pastor_phone', 'service_times']
  const sets: string[] = []
  const vals: unknown[] = []

  for (const field of allowedText) {
    if (body[field] !== undefined) {
      const s = String(body[field] ?? '').trim()
      sets.push(`${field} = ?`)
      vals.push(s ? s.slice(0, field === 'description' ? 2000 : 200) : null)
    }
  }
  if (body.website !== undefined) {
    sets.push('website = ?')
    vals.push(normalizeHttpUrl(body.website))
  }
  if (body.blog_url !== undefined) {
    sets.push('blog_url = ?')
    vals.push(normalizeHttpUrl(body.blog_url))
  }
  if (body.capacity !== undefined) {
    const cap = body.capacity === '' || body.capacity == null ? null : Number(body.capacity)
    if (cap !== null && (!Number.isInteger(cap) || cap < 1 || cap > 500000)) {
      return c.json({ error: 'Capacité invalide' }, 400)
    }
    sets.push('capacity = ?', "capacity_source = 'Responsable'", "capacity_updated_at = datetime('now')")
    vals.push(cap)
  }
  if (body.allow_rsvp !== undefined) {
    sets.push('allow_rsvp = ?')
    vals.push(Number(body.allow_rsvp) ? 1 : 0)
  }
  if (body.latitude !== undefined && body.longitude !== undefined) {
    const lat = body.latitude === '' || body.latitude == null ? null : Number(body.latitude)
    const lng = body.longitude === '' || body.longitude == null ? null : Number(body.longitude)
    if (lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng)) {
      sets.push('latitude = ?', 'longitude = ?')
      vals.push(lat, lng)
    }
  }

  if (!sets.length) return c.json({ error: 'Aucun champ à mettre à jour' }, 400)
  sets.push("updated_at = datetime('now')")

  await c.env.DB.prepare(`UPDATE churches SET ${sets.join(', ')} WHERE id = ?`).bind(...vals, id).run()
  return c.json({ ok: true })
})

// PUT /api/my/directory/:id
my.put('/directory/:id', async (c) => {
  const user = c.get('user')!
  const id = Number(c.req.param('id'))
  const row = await c.env.DB.prepare('SELECT id, claimed_by FROM directory_entries WHERE id = ?').bind(id).first<any>()
  if (!row) return c.json({ error: 'Fiche introuvable' }, 404)
  if (user.role !== 'admin' && row.claimed_by !== user.id) return c.json({ error: 'Accès refusé' }, 403)

  const body = await c.req.json().catch(() => null) as Record<string, unknown> | null
  if (!body) return c.json({ error: 'JSON invalide' }, 400)

  const sets: string[] = []
  const vals: unknown[] = []
  for (const f of ['description', 'region', 'city', 'district', 'address', 'phone', 'email', 'opening_hours']) {
    if (body[f] !== undefined) {
      const s = String(body[f] ?? '').trim()
      sets.push(`${f} = ?`)
      vals.push(s ? s.slice(0, f === 'description' ? 2000 : 200) : null)
    }
  }
  if (body.website !== undefined) { sets.push('website = ?'); vals.push(normalizeHttpUrl(body.website)) }
  if (body.blog_url !== undefined) { sets.push('blog_url = ?'); vals.push(normalizeHttpUrl(body.blog_url)) }
  if (body.capacity !== undefined) {
    const cap = body.capacity === '' || body.capacity == null ? null : Number(body.capacity)
    if (cap !== null && (!Number.isInteger(cap) || cap < 1 || cap > 500000)) return c.json({ error: 'Capacité invalide' }, 400)
    sets.push('capacity = ?'); vals.push(cap)
  }
  if (!sets.length) return c.json({ error: 'Aucun champ à mettre à jour' }, 400)
  sets.push("updated_at = datetime('now')")
  await c.env.DB.prepare(`UPDATE directory_entries SET ${sets.join(', ')} WHERE id = ?`).bind(...vals, id).run()
  return c.json({ ok: true })
})

// PUT /api/my/profiles/:id
my.put('/profiles/:id', async (c) => {
  const user = c.get('user')!
  const id = Number(c.req.param('id'))
  const row = await c.env.DB.prepare('SELECT id, claimed_by FROM profiles WHERE id = ?').bind(id).first<any>()
  if (!row) return c.json({ error: 'Profil introuvable' }, 404)
  if (user.role !== 'admin' && row.claimed_by !== user.id) return c.json({ error: 'Accès refusé' }, 403)

  const body = await c.req.json().catch(() => null) as Record<string, unknown> | null
  if (!body) return c.json({ error: 'JSON invalide' }, 400)

  const sets: string[] = []
  const vals: unknown[] = []
  for (const f of ['title', 'bio', 'region', 'city', 'phone', 'email']) {
    if (body[f] !== undefined) {
      const s = String(body[f] ?? '').trim()
      sets.push(`${f} = ?`)
      vals.push(s ? s.slice(0, f === 'bio' ? 2000 : 200) : null)
    }
  }
  if (body.website !== undefined) { sets.push('website = ?'); vals.push(normalizeHttpUrl(body.website)) }
  if (body.blog_url !== undefined) { sets.push('blog_url = ?'); vals.push(normalizeHttpUrl(body.blog_url)) }
  if (body.available !== undefined) { sets.push('available = ?'); vals.push(Number(body.available) ? 1 : 0) }
  if (!sets.length) return c.json({ error: 'Aucun champ à mettre à jour' }, 400)
  sets.push("updated_at = datetime('now')")
  await c.env.DB.prepare(`UPDATE profiles SET ${sets.join(', ')} WHERE id = ?`).bind(...vals, id).run()
  return c.json({ ok: true })
})

// POST /api/my/churches/:id/slots — ajouter un créneau de culte
my.post('/churches/:id/slots', async (c) => {
  const user = c.get('user')!
  const churchId = Number(c.req.param('id'))
  const ch = await c.env.DB.prepare('SELECT id, claimed_by FROM churches WHERE id = ?').bind(churchId).first<any>()
  if (!ch) return c.json({ error: 'Église introuvable' }, 404)
  if (user.role !== 'admin' && ch.claimed_by !== user.id) return c.json({ error: 'Accès refusé' }, 403)

  const body = await c.req.json().catch(() => null) as any
  if (!body) return c.json({ error: 'JSON invalide' }, 400)

  const label = String(body.label ?? '').trim()
  const day = Number(body.day_of_week)
  const startTime = String(body.start_time ?? '').trim()
  const endTime = String(body.end_time ?? '').trim() || null
  const language = String(body.language ?? '').trim() || null
  const cap = body.capacity === '' || body.capacity == null ? null : Number(body.capacity)
  const rsvpEnabled = Number(body.rsvp_enabled) ? 1 : 0

  if (label.length < 2 || label.length > 100) return c.json({ error: 'Libellé requis (ex. 1er Culte)' }, 400)
  if (!Number.isInteger(day) || day < 0 || day > 6) return c.json({ error: 'Jour invalide (0-6)' }, 400)
  if (!/^\d{1,2}[:h]\d{2}$/i.test(startTime)) return c.json({ error: 'Heure invalide (ex. 08:00)' }, 400)
  if (cap !== null && (!Number.isInteger(cap) || cap < 1 || cap > 500000)) return c.json({ error: 'Capacité invalide' }, 400)

  const res = await c.env.DB
    .prepare(
      `INSERT INTO service_slots (church_id, label, day_of_week, start_time, end_time, language, capacity, rsvp_enabled)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(churchId, label, day, startTime.replace('h', ':'), endTime, language, cap, rsvpEnabled)
    .run()
  return c.json({ ok: true, id: res.meta.last_row_id }, 201)
})

// DELETE /api/my/slots/:slotId
my.delete('/slots/:slotId', async (c) => {
  const user = c.get('user')!
  const slotId = Number(c.req.param('slotId'))
  const slot = await c.env.DB
    .prepare('SELECT s.id, c.claimed_by FROM service_slots s JOIN churches c ON c.id = s.church_id WHERE s.id = ?')
    .bind(slotId)
    .first<any>()
  if (!slot) return c.json({ error: 'Créneau introuvable' }, 404)
  if (user.role !== 'admin' && slot.claimed_by !== user.id) return c.json({ error: 'Accès refusé' }, 403)
  await c.env.DB.prepare('DELETE FROM service_slots WHERE id = ?').bind(slotId).run()
  return c.json({ ok: true })
})

// POST /api/my/events — un responsable revendiqué (ou admin) publie un événement avec capacité
my.post('/events', async (c) => {
  const user = c.get('user')!
  const body = await c.req.json().catch(() => null) as any
  if (!body) return c.json({ error: 'JSON invalide' }, 400)

  const churchId = body.church_id ? Number(body.church_id) : null
  if (churchId) {
    const ch = await c.env.DB.prepare('SELECT id, claimed_by FROM churches WHERE id = ?').bind(churchId).first<any>()
    if (!ch) return c.json({ error: 'Église introuvable' }, 404)
    if (user.role !== 'admin' && ch.claimed_by !== user.id) return c.json({ error: 'Accès refusé' }, 403)
  } else if (user.role !== 'admin') {
    const ownsAny = await c.env.DB
      .prepare('SELECT id FROM churches WHERE claimed_by = ? UNION ALL SELECT id FROM directory_entries WHERE claimed_by = ? LIMIT 1')
      .bind(user.id, user.id)
      .first()
    if (!ownsAny) return c.json({ error: 'Revendiquez d’abord une fiche pour publier un événement direct, ou utilisez /collecte.' }, 403)
  }

  const title = String(body.title ?? '').trim()
  const startDate = String(body.start_date ?? '').trim()
  if (title.length < 3 || title.length > 180) return c.json({ error: 'Titre requis (3-180 caractères)' }, 400)
  if (!/^\d{4}-\d{2}-\d{2}/.test(startDate)) return c.json({ error: 'Date de début requise (AAAA-MM-JJ)' }, 400)

  const cap = body.capacity === '' || body.capacity == null ? null : Number(body.capacity)
  if (cap !== null && (!Number.isInteger(cap) || cap < 1 || cap > 500000)) return c.json({ error: 'Capacité invalide' }, 400)

  const slug = await uniqueSlug(c.env.DB, 'events', slugify(title, 'evenement'))
  const res = await c.env.DB
    .prepare(
      `INSERT INTO events (title, slug, description, event_type, start_date, end_date, location_name, address, city, region, country, organizer, website, capacity, church_id, created_by, rsvp_enabled)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      title,
      slug,
      String(body.description ?? '').trim() || null,
      String(body.event_type ?? '').trim() || null,
      startDate,
      String(body.end_date ?? '').trim() || null,
      String(body.location_name ?? '').trim() || null,
      String(body.address ?? '').trim() || null,
      String(body.city ?? '').trim() || null,
      String(body.region ?? '').trim() || null,
      String(body.country ?? '').trim() || 'Togo',
      String(body.organizer ?? '').trim() || user.name,
      normalizeHttpUrl(body.website),
      cap,
      churchId,
      user.id,
      Number(body.rsvp_enabled) === 0 ? 0 : 1
    )
    .run()

  return c.json({ ok: true, id: res.meta.last_row_id, slug }, 201)
})

// GET /api/my/capacity/reservations — liste des inscrits pour accueil / check-in
my.get('/capacity/reservations', async (c) => {
  const user = c.get('user')!
  const targetType = String(c.req.query('target_type') || '')
  const targetId = Number(c.req.query('target_id'))
  const date = String(c.req.query('date') || '').trim()

  if (!['service_slot', 'event'].includes(targetType) || !Number.isInteger(targetId) || targetId <= 0) {
    return c.json({ error: 'Paramètres invalides' }, 400)
  }

  let ownerId: number | null = null
  if (targetType === 'service_slot') {
    const r = await c.env.DB
      .prepare('SELECT c.claimed_by FROM service_slots s JOIN churches c ON c.id = s.church_id WHERE s.id = ?')
      .bind(targetId)
      .first<any>()
    ownerId = r?.claimed_by ?? null
  } else {
    const r = await c.env.DB
      .prepare('SELECT e.created_by, c.claimed_by FROM events e LEFT JOIN churches c ON c.id = e.church_id WHERE e.id = ?')
      .bind(targetId)
      .first<any>()
    ownerId = r?.created_by ?? r?.claimed_by ?? null
  }

  if (user.role !== 'admin' && ownerId !== user.id) {
    return c.json({ error: 'Accès réservé au responsable' }, 403)
  }

  const sql = date
    ? 'SELECT id, booking_code, attendee_name, attendee_contact, seats, status, occurrence_date, checked_in_at, created_at FROM reservations WHERE target_type = ? AND target_id = ? AND occurrence_date = ? ORDER BY created_at DESC LIMIT 300'
    : 'SELECT id, booking_code, attendee_name, attendee_contact, seats, status, occurrence_date, checked_in_at, created_at FROM reservations WHERE target_type = ? AND target_id = ? ORDER BY occurrence_date DESC, created_at DESC LIMIT 300'
  const { results } = date
    ? await c.env.DB.prepare(sql).bind(targetType, targetId, date).all()
    : await c.env.DB.prepare(sql).bind(targetType, targetId).all()

  return c.json({ items: results })
})

export default my
