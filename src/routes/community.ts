// Routes des rubriques issues des plaquettes Christici :
// Témoignages, Radios en ligne, Verset du jour, Boutique, Contacts, Discussions instantanées
import { Hono } from 'hono'
import type { AppVariables, Bindings } from '../types'
import { slugify, todayIsoDate, uniqueSlug } from '../lib/helpers'

const community = new Hono<{ Bindings: Bindings; Variables: AppVariables }>()

// ===== Témoignages =====
community.get('/testimonies', async (c) => {
  const { results } = await c.env.DB
    .prepare(
      `SELECT t.*, ch.name AS church_name, ch.slug AS church_slug
       FROM testimonies t LEFT JOIN churches ch ON ch.id = t.church_id
       WHERE t.published = 1 ORDER BY t.featured DESC, t.created_at DESC LIMIT 50`
    )
    .all()
  return c.json({ items: results })
})

community.post('/testimonies', async (c) => {
  const body = await c.req.json().catch(() => null) as any
  if (!body) return c.json({ error: 'JSON invalide' }, 400)
  const title = String(body.title ?? '').trim()
  const authorName = String(body.author_name ?? '').trim()
  const content = String(body.content ?? '').trim()
  const city = String(body.city ?? '').trim() || null
  if (title.length < 3 || title.length > 160) return c.json({ error: 'Titre requis (3-160 caractères)' }, 400)
  if (authorName.length < 2 || authorName.length > 120) return c.json({ error: 'Votre nom est requis' }, 400)
  if (content.length < 15 || content.length > 4000) return c.json({ error: 'Votre témoignage doit contenir au moins 15 caractères' }, 400)

  const user = c.get('user')
  const slug = await uniqueSlug(c.env.DB, 'testimonies', slugify(title, 'temoignage'))
  // Publié en attente de vérification (modérable dans /admin)
  const res = await c.env.DB
    .prepare(
      `INSERT INTO testimonies (title, slug, author_name, city, content, user_id, status, source, source_ref, published)
       VALUES (?, ?, ?, ?, ?, ?, 'a_verifier', 'Contribution publique', ?, 0)`
    )
    .bind(title, slug, authorName, city, content, user ? user.id : null, user ? `user/${user.id}` : 'public')
    .run()

  return c.json({ ok: true, id: res.meta.last_row_id, pending_moderation: true }, 201)
})

// ===== Radios en ligne =====
community.get('/radios', async (c) => {
  const { results } = await c.env.DB
    .prepare('SELECT * FROM radio_stations WHERE published = 1 ORDER BY sort_order ASC, name ASC LIMIT 50')
    .all()
  return c.json({ items: results })
})

// ===== Verset du jour =====
community.get('/verses', async (c) => {
  const today = todayIsoDate()
  const [current, archive] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM daily_verses WHERE published = 1 AND display_date <= ? ORDER BY display_date DESC LIMIT 1').bind(today).first(),
    c.env.DB.prepare('SELECT * FROM daily_verses WHERE published = 1 ORDER BY display_date DESC LIMIT 30').all(),
  ])
  return c.json({ current: current ?? null, items: archive.results })
})

// ===== Business / Boutique =====
community.get('/boutique', async (c) => {
  const itemType = c.req.query('type') || ''
  const q = (c.req.query('q') || '').trim()
  let sql = `SELECT b.*, d.name AS seller_name, d.slug AS seller_slug, d.city AS seller_city
             FROM boutique_items b LEFT JOIN directory_entries d ON d.id = b.directory_entry_id
             WHERE b.published = 1`
  const params: unknown[] = []
  if (itemType && ['product', 'service', 'book', 'music'].includes(itemType)) {
    sql += ' AND b.item_type = ?'
    params.push(itemType)
  }
  if (q) {
    sql += ' AND (b.title LIKE ? OR b.description LIKE ?)'
    const like = `%${q.slice(0, 100)}%`
    params.push(like, like)
  }
  sql += ' ORDER BY b.featured DESC, b.created_at DESC LIMIT 60'
  const { results } = await c.env.DB.prepare(sql).bind(...params).all()
  return c.json({ items: results })
})

// ===== Contacts Christici =====
community.post('/contacts', async (c) => {
  const body = await c.req.json().catch(() => null) as any
  if (!body) return c.json({ error: 'JSON invalide' }, 400)
  const name = String(body.name ?? '').trim()
  const email = String(body.email ?? '').trim() || null
  const phone = String(body.phone ?? '').trim() || null
  const subject = String(body.subject ?? '').trim()
  const message = String(body.message ?? '').trim()

  if (name.length < 2 || name.length > 120) return c.json({ error: 'Nom requis' }, 400)
  if (!email && !phone) return c.json({ error: 'Email ou téléphone requis' }, 400)
  if (subject.length < 3 || subject.length > 160) return c.json({ error: 'Objet requis' }, 400)
  if (message.length < 5 || message.length > 3000) return c.json({ error: 'Message trop court' }, 400)

  const res = await c.env.DB
    .prepare('INSERT INTO contact_messages (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)')
    .bind(name, email, phone, subject, message)
    .run()
  return c.json({ ok: true, id: res.meta.last_row_id }, 201)
})

// ===== Discussions instantanées =====
community.get('/discussions', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ items: [] })
  if (user.role === 'admin') {
    const { results } = await c.env.DB
      .prepare('SELECT * FROM conversations ORDER BY updated_at DESC LIMIT 100')
      .all()
    return c.json({ items: results })
  }
  const { results } = await c.env.DB
    .prepare(
      `SELECT cv.* FROM conversations cv
       LEFT JOIN churches ch ON cv.target_type = 'church' AND ch.id = cv.target_id
       LEFT JOIN directory_entries de ON cv.target_type = 'directory' AND de.id = cv.target_id
       LEFT JOIN profiles pr ON cv.target_type = 'profile' AND pr.id = cv.target_id
       WHERE cv.visitor_user_id = ? OR ch.claimed_by = ? OR de.claimed_by = ? OR pr.claimed_by = ?
       ORDER BY cv.updated_at DESC LIMIT 60`
    )
    .bind(user.id, user.id, user.id, user.id)
    .all()
  return c.json({ items: results })
})

community.post('/discussions', async (c) => {
  const body = await c.req.json().catch(() => null) as any
  if (!body) return c.json({ error: 'JSON invalide' }, 400)
  const targetType = ['church', 'directory', 'profile', 'platform'].includes(body.target_type) ? body.target_type : 'platform'
  const targetId = body.target_id ? Number(body.target_id) : null
  const user = c.get('user')
  const visitorName = String(body.visitor_name ?? user?.name ?? '').trim()
  const visitorContact = String(body.visitor_contact ?? user?.email ?? '').trim() || null
  const subject = String(body.subject ?? '').trim()
  const message = String(body.message ?? '').trim()

  if (visitorName.length < 2) return c.json({ error: 'Votre nom est requis' }, 400)
  if (!user && !visitorContact) return c.json({ error: 'Indiquez un téléphone ou email pour recevoir la réponse' }, 400)
  if (subject.length < 3 || subject.length > 160) return c.json({ error: 'Objet requis' }, 400)
  if (message.length < 2 || message.length > 2000) return c.json({ error: 'Message requis' }, 400)

  const convRes = await c.env.DB
    .prepare(
      'INSERT INTO conversations (target_type, target_id, visitor_user_id, visitor_name, visitor_contact, subject) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .bind(targetType, targetId, user ? user.id : null, visitorName, visitorContact, subject)
    .run()
  const convId = Number(convRes.meta.last_row_id)

  await c.env.DB
    .prepare("INSERT INTO chat_messages (conversation_id, sender_role, sender_name, body) VALUES (?, 'visitor', ?, ?)")
    .bind(convId, visitorName, message)
    .run()

  return c.json({ ok: true, conversation_id: convId }, 201)
})

community.get('/discussions/:id/messages', async (c) => {
  const user = c.get('user')
  const id = Number(c.req.param('id'))
  if (!user) return c.json({ error: 'Authentification requise' }, 401)
  const conv = await c.env.DB
    .prepare(
      `SELECT cv.*,
         CASE cv.target_type
           WHEN 'church' THEN (SELECT claimed_by FROM churches WHERE id = cv.target_id)
           WHEN 'directory' THEN (SELECT claimed_by FROM directory_entries WHERE id = cv.target_id)
           WHEN 'profile' THEN (SELECT claimed_by FROM profiles WHERE id = cv.target_id)
         END AS target_owner_id
       FROM conversations cv WHERE cv.id = ?`
    )
    .bind(id)
    .first<any>()
  if (!conv) return c.json({ error: 'Discussion introuvable' }, 404)
  if (user.role !== 'admin' && conv.visitor_user_id !== user.id && conv.target_owner_id !== user.id) {
    return c.json({ error: 'Accès refusé' }, 403)
  }
  const { results } = await c.env.DB
    .prepare('SELECT * FROM chat_messages WHERE conversation_id = ? ORDER BY created_at ASC')
    .bind(id)
    .all()
  return c.json({ conversation: conv, messages: results })
})

community.post('/discussions/:id/messages', async (c) => {
  const user = c.get('user')
  const id = Number(c.req.param('id'))
  if (!user) return c.json({ error: 'Authentification requise' }, 401)
  const body = await c.req.json().catch(() => null) as any
  const text = String(body?.body ?? '').trim()
  if (text.length < 1 || text.length > 2000) return c.json({ error: 'Message invalide' }, 400)

  const conv = await c.env.DB
    .prepare(
      `SELECT cv.*,
         CASE cv.target_type
           WHEN 'church' THEN (SELECT claimed_by FROM churches WHERE id = cv.target_id)
           WHEN 'directory' THEN (SELECT claimed_by FROM directory_entries WHERE id = cv.target_id)
           WHEN 'profile' THEN (SELECT claimed_by FROM profiles WHERE id = cv.target_id)
         END AS target_owner_id
       FROM conversations cv WHERE cv.id = ?`
    )
    .bind(id)
    .first<any>()
  if (!conv) return c.json({ error: 'Discussion introuvable' }, 404)
  const isOwner = conv.target_owner_id === user.id
  if (user.role !== 'admin' && conv.visitor_user_id !== user.id && !isOwner) {
    return c.json({ error: 'Accès refusé' }, 403)
  }

  const senderRole = user.role === 'admin' ? 'admin' : isOwner ? 'owner' : 'visitor'
  await c.env.DB
    .prepare('INSERT INTO chat_messages (conversation_id, sender_role, sender_name, body) VALUES (?, ?, ?, ?)')
    .bind(id, senderRole, user.name, text)
    .run()
  await c.env.DB.prepare("UPDATE conversations SET updated_at = datetime('now') WHERE id = ?").bind(id).run()
  return c.json({ ok: true }, 201)
})

export default community
