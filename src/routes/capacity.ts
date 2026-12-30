// Gestion de capacité d'accueil, créneaux de culte, réservations et compteur tactile (idempotent)
import { Hono } from 'hono'
import type { AppVariables, Bindings } from '../types'
import { requireAuth } from '../lib/auth'
import { generateBookingCode, nextOccurrenceDate, todayIsoDate } from '../lib/helpers'

const capacity = new Hono<{ Bindings: Bindings; Variables: AppVariables }>()

type TargetType = 'church' | 'service_slot' | 'event'

async function resolveTarget(
  db: D1Database,
  targetType: TargetType,
  targetId: number
): Promise<{
  ok: true
  ownerId: number | null
  capacity: number | null
  rsvpEnabled: boolean
  title: string
  defaultDate: string
} | null> {
  if (targetType === 'church') {
    const ch = await db
      .prepare('SELECT id, name, capacity, allow_rsvp, claimed_by FROM churches WHERE id = ?')
      .bind(targetId)
      .first<any>()
    if (!ch) return null
    return {
      ok: true,
      ownerId: ch.claimed_by ?? null,
      capacity: ch.capacity != null ? Number(ch.capacity) : null,
      rsvpEnabled: Boolean(ch.allow_rsvp),
      title: ch.name,
      defaultDate: todayIsoDate(),
    }
  }
  if (targetType === 'service_slot') {
    const row = await db
      .prepare(
        `SELECT s.*, c.capacity AS church_capacity, c.claimed_by, c.name AS church_name
         FROM service_slots s JOIN churches c ON c.id = s.church_id
         WHERE s.id = ?`
      )
      .bind(targetId)
      .first<any>()
    if (!row) return null
    const cap = row.capacity != null ? Number(row.capacity) : row.church_capacity != null ? Number(row.church_capacity) : null
    return {
      ok: true,
      ownerId: row.claimed_by ?? null,
      capacity: cap,
      rsvpEnabled: Boolean(row.rsvp_enabled),
      title: `${row.church_name} — ${row.label}`,
      defaultDate: nextOccurrenceDate(Number(row.day_of_week)),
    }
  }
  if (targetType === 'event') {
    const ev = await db
      .prepare(
        `SELECT e.*, c.claimed_by AS church_claimed_by
         FROM events e LEFT JOIN churches c ON c.id = e.church_id
         WHERE e.id = ?`
      )
      .bind(targetId)
      .first<any>()
    if (!ev) return null
    return {
      ok: true,
      ownerId: ev.created_by ?? ev.church_claimed_by ?? null,
      capacity: ev.capacity != null ? Number(ev.capacity) : null,
      rsvpEnabled: Boolean(ev.rsvp_enabled),
      title: ev.title,
      defaultDate: String(ev.start_date).slice(0, 10) || todayIsoDate(),
    }
  }
  return null
}

function validDateStr(raw: unknown): string | null {
  const s = String(raw ?? '').trim().slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null
}

// GET /api/capacity/status?target_type=church|service_slot|event&target_id=ID&date=YYYY-MM-DD
capacity.get('/status', async (c) => {
  const targetType = String(c.req.query('target_type') || '') as TargetType
  const targetId = Number(c.req.query('target_id'))
  if (!['church', 'service_slot', 'event'].includes(targetType) || !Number.isInteger(targetId) || targetId <= 0) {
    return c.json({ error: 'Paramètres de cible invalides' }, 400)
  }
  const target = await resolveTarget(c.env.DB, targetType, targetId)
  if (!target) return c.json({ error: 'Cible introuvable' }, 404)

  const date = validDateStr(c.req.query('date')) || target.defaultDate
  const sess = await c.env.DB
    .prepare('SELECT headcount, reserved_seats, updated_at FROM capacity_sessions WHERE target_type = ? AND target_id = ? AND occurrence_date = ?')
    .bind(targetType, targetId, date)
    .first<{ headcount: number; reserved_seats: number; updated_at: string }>()

  const headcount = Number(sess?.headcount ?? 0)
  const reserved = Number(sess?.reserved_seats ?? 0)
  const committed = headcount + reserved
  const cap = target.capacity
  const remaining = cap != null ? Math.max(0, cap - committed) : null
  const occupancyPct = cap && cap > 0 ? Math.min(100, Math.round((committed * 100) / cap)) : null

  return c.json({
    target_type: targetType,
    target_id: targetId,
    title: target.title,
    occurrence_date: date,
    capacity: cap,
    headcount,
    reserved_seats: reserved,
    committed,
    remaining,
    occupancy_pct: occupancyPct,
    rsvp_enabled: target.rsvpEnabled,
    updated_at: sess?.updated_at ?? null,
  })
})

// POST /api/capacity/reserve — réservation publique de places (garde atomique anti-surbooking)
capacity.post('/reserve', async (c) => {
  let body: any
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: 'Corps JSON invalide' }, 400)
  }

  const clientUuid = String(body.client_uuid ?? '').trim().slice(0, 80) || null
  if (clientUuid) {
    const existing = await c.env.DB
      .prepare('SELECT id, booking_code, occurrence_date, seats, status FROM reservations WHERE client_uuid = ?')
      .bind(clientUuid)
      .first<any>()
    if (existing) {
      return c.json({ ok: true, reservation: existing, duplicate: true }, 200)
    }
  }

  const targetType = String(body.target_type ?? '') as 'service_slot' | 'event'
  const targetId = Number(body.target_id)
  const attendeeName = String(body.attendee_name ?? '').trim()
  const attendeeContact = String(body.attendee_contact ?? '').trim()
  const seats = Number(body.seats ?? 1)

  if (!['service_slot', 'event'].includes(targetType) || !Number.isInteger(targetId) || targetId <= 0) {
    return c.json({ error: 'Créneau ou événement invalide' }, 400)
  }
  if (attendeeName.length < 2 || attendeeName.length > 120) {
    return c.json({ error: 'Votre nom doit contenir entre 2 et 120 caractères' }, 400)
  }
  if (attendeeContact.length < 5 || attendeeContact.length > 150) {
    return c.json({ error: 'Indiquez un téléphone ou email valide' }, 400)
  }
  if (!Number.isInteger(seats) || seats < 1 || seats > 20) {
    return c.json({ error: 'Nombre de places invalide (1 à 20)' }, 400)
  }

  const target = await resolveTarget(c.env.DB, targetType, targetId)
  if (!target) return c.json({ error: 'Créneau ou événement introuvable' }, 404)
  if (!target.rsvpEnabled) {
    return c.json({ error: 'Les réservations ne sont pas activées pour cette fiche' }, 400)
  }

  const date = validDateStr(body.occurrence_date) || target.defaultDate

  await c.env.DB
    .prepare('INSERT OR IGNORE INTO capacity_sessions (target_type, target_id, occurrence_date) VALUES (?, ?, ?)')
    .bind(targetType, targetId, date)
    .run()

  // Mise à jour atomique conditionnelle : impossible de dépasser la capacité même en concurrence
  const upd = await c.env.DB
    .prepare(
      `UPDATE capacity_sessions
       SET reserved_seats = reserved_seats + ?, updated_at = datetime('now')
       WHERE target_type = ? AND target_id = ? AND occurrence_date = ?
         AND (? IS NULL OR (headcount + reserved_seats + ?) <= ?)`
    )
    .bind(seats, targetType, targetId, date, target.capacity, seats, target.capacity)
    .run()

  if (!upd.meta.changes) {
    return c.json({ error: 'Capacité atteinte : plus assez de places disponibles pour cette date.' }, 409)
  }

  const user = c.get('user')
  let bookingCode = generateBookingCode()
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const ins = await c.env.DB
        .prepare(
          `INSERT INTO reservations (target_type, target_id, occurrence_date, user_id, attendee_name, attendee_contact, seats, booking_code, status, client_uuid)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)`
        )
        .bind(targetType, targetId, date, user ? user.id : null, attendeeName, attendeeContact, seats, bookingCode, clientUuid)
        .run()
      return c.json(
        {
          ok: true,
          reservation: {
            id: ins.meta.last_row_id,
            booking_code: bookingCode,
            target_type: targetType,
            target_id: targetId,
            title: target.title,
            occurrence_date: date,
            seats,
            status: 'confirmed',
          },
        },
        201
      )
    } catch {
      bookingCode = generateBookingCode()
    }
  }

  // Remboursement atomique si insertion échouée
  await c.env.DB
    .prepare(
      'UPDATE capacity_sessions SET reserved_seats = MAX(0, reserved_seats - ?) WHERE target_type = ? AND target_id = ? AND occurrence_date = ?'
    )
    .bind(seats, targetType, targetId, date)
    .run()
  return c.json({ error: 'Impossible de finaliser la réservation, réessayez.' }, 500)
})

// GET /api/capacity/reservations/:code — vérification sans exposer les coordonnées privées
capacity.get('/reservations/:code', async (c) => {
  const code = String(c.req.param('code') || '').trim().toUpperCase()
  const r = await c.env.DB
    .prepare('SELECT id, target_type, target_id, occurrence_date, seats, booking_code, status, checked_in_at, created_at FROM reservations WHERE booking_code = ?')
    .bind(code)
    .first<any>()
  if (!r) return c.json({ error: 'Code de réservation introuvable' }, 404)
  const target = await resolveTarget(c.env.DB, r.target_type, Number(r.target_id))
  return c.json({ reservation: { ...r, target_title: target?.title ?? null } })
})

// POST /api/capacity/checkin — compteur tactile (+1 / +5 / -1 / set), idempotent via client_uuid
capacity.post('/checkin', requireAuth, async (c) => {
  const user = c.get('user')!
  let body: any
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: 'Corps JSON invalide' }, 400)
  }

  const targetType = String(body.target_type ?? '') as TargetType
  const targetId = Number(body.target_id)
  const mode = body.mode === 'set' ? 'set' : 'delta'
  const value = Number(body.value)
  const clientUuid = String(body.client_uuid ?? '').trim().slice(0, 80)

  if (!['church', 'service_slot', 'event'].includes(targetType) || !Number.isInteger(targetId) || targetId <= 0) {
    return c.json({ error: 'Cible invalide' }, 400)
  }
  if (!Number.isInteger(value) || value < -5000 || value > 500000) {
    return c.json({ error: 'Valeur de comptage invalide' }, 400)
  }
  if (!clientUuid) {
    return c.json({ error: 'client_uuid requis pour la synchronisation fiable' }, 400)
  }

  const target = await resolveTarget(c.env.DB, targetType, targetId)
  if (!target) return c.json({ error: 'Cible introuvable' }, 404)
  if (user.role !== 'admin' && target.ownerId !== user.id) {
    return c.json({ error: 'Accès réservé au responsable vérifié de cette fiche' }, 403)
  }

  const date = validDateStr(body.occurrence_date) || target.defaultDate

  await c.env.DB
    .prepare('INSERT OR IGNORE INTO capacity_sessions (target_type, target_id, occurrence_date) VALUES (?, ?, ?)')
    .bind(targetType, targetId, date)
    .run()

  const session = await c.env.DB
    .prepare('SELECT id, headcount, reserved_seats FROM capacity_sessions WHERE target_type = ? AND target_id = ? AND occurrence_date = ?')
    .bind(targetType, targetId, date)
    .first<{ id: number; headcount: number; reserved_seats: number }>()
  if (!session) return c.json({ error: 'Session de comptage introuvable' }, 500)

  const evIns = await c.env.DB
    .prepare('INSERT OR IGNORE INTO attendance_events (client_uuid, session_id, mode, value, actor_id) VALUES (?, ?, ?, ?, ?)')
    .bind(clientUuid, session.id, mode, value, user.id)
    .run()

  if (evIns.meta.changes === 1) {
    if (mode === 'set') {
      await c.env.DB
        .prepare("UPDATE capacity_sessions SET headcount = MAX(0, ?), updated_by = ?, updated_at = datetime('now') WHERE id = ?")
        .bind(value, user.id, session.id)
        .run()
    } else {
      await c.env.DB
        .prepare("UPDATE capacity_sessions SET headcount = MAX(0, headcount + ?), updated_by = ?, updated_at = datetime('now') WHERE id = ?")
        .bind(value, user.id, session.id)
        .run()
    }
  }

  const latest = await c.env.DB
    .prepare('SELECT headcount, reserved_seats, updated_at FROM capacity_sessions WHERE id = ?')
    .bind(session.id)
    .first<{ headcount: number; reserved_seats: number; updated_at: string }>()

  const headcount = Number(latest?.headcount ?? 0)
  const reserved = Number(latest?.reserved_seats ?? 0)
  const committed = headcount + reserved
  return c.json({
    ok: true,
    duplicate: evIns.meta.changes === 0,
    occurrence_date: date,
    capacity: target.capacity,
    headcount,
    reserved_seats: reserved,
    committed,
    remaining: target.capacity != null ? Math.max(0, target.capacity - committed) : null,
    updated_at: latest?.updated_at ?? null,
  })
})

// POST /api/capacity/reservations/:code/checkin — valider une réservation à l'entrée
capacity.post('/reservations/:code/checkin', requireAuth, async (c) => {
  const user = c.get('user')!
  const code = String(c.req.param('code') || '').trim().toUpperCase()
  const r = await c.env.DB.prepare('SELECT * FROM reservations WHERE booking_code = ?').bind(code).first<any>()
  if (!r) return c.json({ error: 'Réservation introuvable' }, 404)

  const target = await resolveTarget(c.env.DB, r.target_type, Number(r.target_id))
  if (!target) return c.json({ error: 'Cible introuvable' }, 404)
  if (user.role !== 'admin' && target.ownerId !== user.id) {
    return c.json({ error: 'Accès réservé au responsable' }, 403)
  }

  if (r.status === 'cancelled') return c.json({ error: 'Cette réservation a été annulée' }, 400)
  if (r.status === 'checked_in') return c.json({ ok: true, already_checked_in: true, reservation: r })

  const upd = await c.env.DB
    .prepare("UPDATE reservations SET status = 'checked_in', checked_in_at = datetime('now') WHERE id = ? AND status = 'confirmed'")
    .bind(r.id)
    .run()

  if (upd.meta.changes === 1) {
    await c.env.DB
      .prepare('INSERT OR IGNORE INTO capacity_sessions (target_type, target_id, occurrence_date) VALUES (?, ?, ?)')
      .bind(r.target_type, r.target_id, r.occurrence_date)
      .run()
    await c.env.DB
      .prepare(
        `UPDATE capacity_sessions
         SET headcount = headcount + ?, reserved_seats = MAX(0, reserved_seats - ?), updated_by = ?, updated_at = datetime('now')
         WHERE target_type = ? AND target_id = ? AND occurrence_date = ?`
      )
      .bind(r.seats, r.seats, user.id, r.target_type, r.target_id, r.occurrence_date)
      .run()
  }

  return c.json({ ok: true, reservation: { ...r, status: 'checked_in' } })
})

// POST /api/capacity/reservations/:code/cancel
capacity.post('/reservations/:code/cancel', requireAuth, async (c) => {
  const user = c.get('user')!
  const code = String(c.req.param('code') || '').trim().toUpperCase()
  const r = await c.env.DB.prepare('SELECT * FROM reservations WHERE booking_code = ?').bind(code).first<any>()
  if (!r) return c.json({ error: 'Réservation introuvable' }, 404)

  const target = await resolveTarget(c.env.DB, r.target_type, Number(r.target_id))
  const isOwner = target && (user.role === 'admin' || target.ownerId === user.id)
  const isBooker = r.user_id && Number(r.user_id) === user.id
  if (!isOwner && !isBooker) return c.json({ error: 'Accès refusé' }, 403)

  if (r.status === 'cancelled') return c.json({ ok: true })
  const prevStatus = r.status

  const upd = await c.env.DB
    .prepare("UPDATE reservations SET status = 'cancelled' WHERE id = ? AND status != 'cancelled'")
    .bind(r.id)
    .run()

  if (upd.meta.changes === 1) {
    if (prevStatus === 'confirmed') {
      await c.env.DB
        .prepare("UPDATE capacity_sessions SET reserved_seats = MAX(0, reserved_seats - ?), updated_at = datetime('now') WHERE target_type = ? AND target_id = ? AND occurrence_date = ?")
        .bind(r.seats, r.target_type, r.target_id, r.occurrence_date)
        .run()
    } else if (prevStatus === 'checked_in') {
      await c.env.DB
        .prepare("UPDATE capacity_sessions SET headcount = MAX(0, headcount - ?), updated_at = datetime('now') WHERE target_type = ? AND target_id = ? AND occurrence_date = ?")
        .bind(r.seats, r.target_type, r.target_id, r.occurrence_date)
        .run()
    }
  }

  return c.json({ ok: true })
})

export default capacity
