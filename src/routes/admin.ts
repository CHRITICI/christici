// Back-office administrateur Christici (requireAdmin sur toutes les routes)
import { Hono } from 'hono'
import type { Bindings, AppVariables } from '../types'
import { requireAdmin } from '../lib/auth'
import { normalizeHttpUrl, slugify, uniqueSlug } from '../lib/helpers'

const admin = new Hono<{ Bindings: Bindings; Variables: AppVariables }>()

admin.use('/*', requireAdmin)

const ENTITIES: Record<
  string,
  {
    table: string
    label: string
    nameCol: string
    listSelect: string
    searchCols: string[]
    orderBy: string
    editable: string[]
    hasStatus: boolean
    hasPublished: boolean
    hasUpdatedAt: boolean
    requiresCategory?: 'organisation' | 'profil' | 'all'
  }
> = {
  churches: {
    table: 'churches',
    label: 'Églises',
    nameCol: 'name',
    listSelect:
      'id, name, slug, denomination, pastor_name, country, region, city, district, capacity, status, source, source_ref, featured, published, claimed_by, created_at',
    searchCols: ['name', 'city', 'region', 'district', 'denomination', 'pastor_name'],
    orderBy: 'created_at DESC',
    editable: [
      'name', 'denomination', 'description', 'country', 'region', 'city', 'district', 'address',
      'phone', 'email', 'website', 'blog_url', 'latitude', 'longitude',
      'pastor_name', 'pastor_title', 'pastor_phone', 'service_times', 'capacity', 'allow_rsvp',
      'image_url', 'source', 'source_ref', 'claimed_by', 'featured', 'published', 'status',
    ],
    hasStatus: true,
    hasPublished: true,
    hasUpdatedAt: true,
  },
  directory: {
    table: 'directory_entries',
    label: 'Annuaire (organisations / affaires)',
    nameCol: 'name',
    listSelect:
      'id, category_id, name, slug, country, region, city, phone, website, capacity, status, source, claimed_by, featured, published, created_at',
    searchCols: ['name', 'city', 'region'],
    orderBy: 'created_at DESC',
    editable: [
      'category_id', 'name', 'description', 'country', 'region', 'city', 'district', 'address',
      'phone', 'email', 'website', 'blog_url', 'social_links', 'latitude', 'longitude',
      'opening_hours', 'capacity', 'image_url', 'source', 'source_ref', 'claimed_by',
      'featured', 'published', 'status',
    ],
    hasStatus: true,
    hasPublished: true,
    hasUpdatedAt: true,
    requiresCategory: 'all',
  },
  profiles: {
    table: 'profiles',
    label: 'Profils chrétiens',
    nameCol: 'full_name',
    listSelect:
      'id, category_id, full_name, slug, title, country, region, city, email, phone, website, available, status, claimed_by, featured, published, created_at',
    searchCols: ['full_name', 'title', 'city'],
    orderBy: 'created_at DESC',
    editable: [
      'category_id', 'full_name', 'title', 'bio', 'skills', 'country', 'region', 'city',
      'phone', 'email', 'website', 'blog_url', 'photo_url', 'available',
      'source', 'source_ref', 'claimed_by', 'featured', 'published', 'status',
    ],
    hasStatus: true,
    hasPublished: true,
    hasUpdatedAt: true,
    requiresCategory: 'profil',
  },
  events: {
    table: 'events',
    label: 'Événements',
    nameCol: 'title',
    listSelect:
      'id, title, slug, event_type, start_date, end_date, location_name, city, country, organizer, capacity, rsvp_enabled, featured, published, created_at',
    searchCols: ['title', 'location_name', 'city', 'organizer'],
    orderBy: 'start_date DESC',
    editable: [
      'title', 'description', 'event_type', 'start_date', 'end_date', 'location_name',
      'address', 'city', 'region', 'country', 'organizer', 'website', 'image_url',
      'capacity', 'church_id', 'rsvp_enabled', 'latitude', 'longitude', 'featured', 'published',
    ],
    hasStatus: false,
    hasPublished: true,
    hasUpdatedAt: false,
  },
  news: {
    table: 'news',
    label: 'Nouvelles',
    nameCol: 'title',
    listSelect: 'id, title, slug, excerpt, source, featured, published, created_at',
    searchCols: ['title', 'excerpt', 'source'],
    orderBy: 'created_at DESC',
    editable: ['title', 'excerpt', 'body', 'image_url', 'source', 'featured', 'published'],
    hasStatus: false,
    hasPublished: true,
    hasUpdatedAt: false,
  },
  jobs: {
    table: 'jobs',
    label: "Offres d'emploi",
    nameCol: 'title',
    listSelect: 'id, title, slug, organization, city, country, contract_type, deadline, published, created_at',
    searchCols: ['title', 'organization', 'city'],
    orderBy: 'created_at DESC',
    editable: [
      'title', 'organization', 'description', 'city', 'country', 'contract_type',
      'apply_email', 'apply_url', 'deadline', 'published',
    ],
    hasStatus: false,
    hasPublished: true,
    hasUpdatedAt: false,
  },
  publications: {
    table: 'publications',
    label: 'Publications',
    nameCol: 'title',
    listSelect: 'id, title, slug, author, published_date, featured, published, created_at',
    searchCols: ['title', 'author'],
    orderBy: 'created_at DESC',
    editable: ['title', 'author', 'description', 'cover_url', 'link', 'published_date', 'featured', 'published'],
    hasStatus: false,
    hasPublished: true,
    hasUpdatedAt: false,
  },
  media: {
    table: 'media_items',
    label: 'Médias & Messages',
    nameCol: 'title',
    listSelect: 'id, type, category, title, slug, speaker_name, scripture_ref, is_clip_of_day, status, published, created_at',
    searchCols: ['title', 'description', 'speaker_name', 'category'],
    orderBy: 'created_at DESC',
    editable: [
      'type', 'category', 'title', 'description', 'thumbnail_url', 'media_url', 'body',
      'speaker_name', 'church_id', 'scripture_ref', 'language', 'duration_label',
      'is_clip_of_day', 'metadata', 'status', 'source', 'source_ref', 'featured', 'published',
    ],
    hasStatus: true,
    hasPublished: true,
    hasUpdatedAt: true,
  },
  testimonies: {
    table: 'testimonies',
    label: 'Témoignages',
    nameCol: 'title',
    listSelect: 'id, title, slug, author_name, city, status, featured, published, created_at',
    searchCols: ['title', 'author_name', 'city', 'content'],
    orderBy: 'created_at DESC',
    editable: ['title', 'author_name', 'city', 'church_id', 'content', 'media_url', 'status', 'source', 'source_ref', 'featured', 'published'],
    hasStatus: true,
    hasPublished: true,
    hasUpdatedAt: false,
  },
  radios: {
    table: 'radio_stations',
    label: 'Radios en ligne',
    nameCol: 'name',
    listSelect: 'id, name, slug, frequency, city, country, stream_url, status, sort_order, published, created_at',
    searchCols: ['name', 'city', 'frequency'],
    orderBy: 'sort_order ASC, name ASC',
    editable: ['name', 'frequency', 'city', 'country', 'stream_url', 'website', 'logo_url', 'description', 'church_id', 'status', 'source', 'source_ref', 'sort_order', 'published'],
    hasStatus: true,
    hasPublished: true,
    hasUpdatedAt: false,
  },
  verses: {
    table: 'daily_verses',
    label: 'Versets du jour',
    nameCol: 'reference',
    listSelect: 'id, display_date, reference, translation, published, created_at',
    searchCols: ['reference', 'verse_text', 'display_date'],
    orderBy: 'display_date DESC',
    editable: ['display_date', 'reference', 'verse_text', 'translation', 'reflection', 'source', 'published'],
    hasStatus: false,
    hasPublished: true,
    hasUpdatedAt: false,
  },
  boutique: {
    table: 'boutique_items',
    label: 'Boutique chrétienne',
    nameCol: 'title',
    listSelect: 'id, title, slug, item_type, price_xof, status, featured, published, created_at',
    searchCols: ['title', 'description', 'item_type'],
    orderBy: 'created_at DESC',
    editable: ['directory_entry_id', 'title', 'item_type', 'price_xof', 'description', 'image_url', 'external_url', 'contact_phone', 'status', 'source', 'source_ref', 'featured', 'published'],
    hasStatus: true,
    hasPublished: true,
    hasUpdatedAt: false,
  },
}

// ---------------------------------------------------------------- stats
admin.get('/stats', async (c) => {
  const row = await c.env.DB
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM churches) AS churches,
        (SELECT COUNT(*) FROM churches WHERE status = 'a_verifier') AS churches_a_verifier,
        (SELECT COUNT(*) FROM churches WHERE status = 'verifiee') AS churches_verifiees,
        (SELECT COUNT(*) FROM churches WHERE status = 'signalee') AS churches_signalees,
        (SELECT COUNT(*) FROM directory_entries) AS directory,
        (SELECT COUNT(*) FROM profiles) AS profiles,
        (SELECT COUNT(*) FROM events) AS events,
        (SELECT COUNT(*) FROM news) AS news,
        (SELECT COUNT(*) FROM jobs) AS jobs,
        (SELECT COUNT(*) FROM publications) AS publications,
        (SELECT COUNT(*) FROM media_items) AS media,
        (SELECT COUNT(*) FROM testimonies) AS testimonies,
        (SELECT COUNT(*) FROM radio_stations) AS radios,
        (SELECT COUNT(*) FROM boutique_items) AS boutique,
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM reports WHERE status = 'pending') AS pending_reports,
        (SELECT COUNT(*) FROM claims WHERE status = 'pending') AS pending_claims,
        (SELECT COUNT(*) FROM submissions WHERE status = 'pending') AS pending_submissions,
        (SELECT COUNT(*) FROM contact_messages WHERE status = 'new') AS pending_contacts`
    )
    .first<Record<string, number>>()
  return c.json(row ?? {})
})

// ---------------------------------------------------------------- CRUD générique
admin.get('/list/:entity', async (c) => {
  const key = c.req.param('entity')
  const cfg = ENTITIES[key]
  if (!cfg) return c.json({ error: 'Entité inconnue' }, 404)

  const q = (c.req.query('q') ?? '').trim()
  const status = (c.req.query('status') ?? '').trim()
  const published = (c.req.query('published') ?? '').trim()
  const page = Math.max(1, Number(c.req.query('page') ?? 1) || 1)
  const limit = 20
  const offset = (page - 1) * limit

  const where: string[] = []
  const params: unknown[] = []

  if (q) {
    where.push('(' + cfg.searchCols.map((col) => `${col} LIKE ?`).join(' OR ') + ')')
    cfg.searchCols.forEach(() => params.push(`%${q}%`))
  }
  if (status && cfg.hasStatus) {
    where.push('status = ?')
    params.push(status)
  }
  if ((published === '0' || published === '1') && cfg.hasPublished) {
    where.push('published = ?')
    params.push(Number(published))
  }

  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : ''
  const total = await c.env.DB
    .prepare(`SELECT COUNT(*) AS n FROM ${cfg.table} ${whereSql}`)
    .bind(...params)
    .first<number>('n')
  const rows = await c.env.DB
    .prepare(`SELECT ${cfg.listSelect} FROM ${cfg.table} ${whereSql} ORDER BY ${cfg.orderBy} LIMIT ? OFFSET ?`)
    .bind(...params, limit, offset)
    .all()

  return c.json({
    entity: key,
    label: cfg.label,
    items: rows.results,
    total: Number(total ?? 0),
    page,
    pages: Math.max(1, Math.ceil(Number(total ?? 0) / limit)),
    editable: cfg.editable,
    hasStatus: cfg.hasStatus,
    hasPublished: cfg.hasPublished,
  })
})

admin.get('/item/:entity/:id', async (c) => {
  const cfg = ENTITIES[c.req.param('entity')]
  if (!cfg) return c.json({ error: 'Entité inconnue' }, 404)
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'ID invalide' }, 400)
  const row = await c.env.DB.prepare(`SELECT * FROM ${cfg.table} WHERE id = ?`).bind(id).first()
  if (!row) return c.json({ error: 'Fiche introuvable' }, 404)
  return c.json({ item: row, editable: cfg.editable, hasStatus: cfg.hasStatus, hasPublished: cfg.hasPublished })
})

function sanitizeField(field: string, value: unknown): unknown {
  if (value === '' || value === undefined) return null
  if (field === 'website' || field === 'blog_url' || field === 'link' || field === 'apply_url' || field === 'external_url') {
    return normalizeHttpUrl(value)
  }
  return value
}

admin.post('/item/:entity', async (c) => {
  const key = c.req.param('entity')
  const cfg = ENTITIES[key]
  if (!cfg) return c.json({ error: 'Entité inconnue' }, 404)
  let body: any
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: 'Corps de requête invalide (JSON attendu)' }, 400)
  }

  const rawName = String(body[cfg.nameCol] ?? '').trim()
  if (rawName.length < 2 || rawName.length > 200) {
    return c.json({ error: 'Le nom/titre est requis (2-200 caractères)' }, 400)
  }

  if (cfg.requiresCategory) {
    const catId = Number(body.category_id)
    if (!Number.isInteger(catId) || catId <= 0) return c.json({ error: 'Catégorie requise' }, 400)
    const cat = await c.env.DB.prepare('SELECT id FROM categories WHERE id = ?').bind(catId).first()
    if (!cat) return c.json({ error: 'Catégorie invalide' }, 400)
  }

  if (key === 'verses') {
    const date = String(body.display_date ?? '').trim()
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return c.json({ error: 'Date requise (AAAA-MM-JJ)' }, 400)
    if (!String(body.verse_text ?? '').trim()) return c.json({ error: 'Texte du verset requis' }, 400)
  }
  if (key === 'radios' && !String(body.stream_url ?? '').trim()) {
    return c.json({ error: 'URL du flux radio requise' }, 400)
  }
  if (key === 'testimonies' && !String(body.content ?? '').trim()) {
    return c.json({ error: 'Contenu du témoignage requis' }, 400)
  }

  const cols: string[] = []
  const vals: any[] = []
  for (const field of cfg.editable) {
    if (body[field] !== undefined) {
      cols.push(field)
      vals.push(sanitizeField(field, body[field]))
    }
  }

  if (key !== 'verses') {
    const slug = await uniqueSlug(c.env.DB, cfg.table, slugify(rawName, key))
    cols.push('slug')
    vals.push(slug)
  }

  if (cfg.hasStatus && body.status === 'verifiee' && key !== 'media' && key !== 'testimonies' && key !== 'radios' && key !== 'boutique') {
    cols.push('verified_at')
    vals.push(new Date().toISOString().slice(0, 19).replace('T', ' '))
  }

  const placeholders = cols.map(() => '?').join(', ')
  const result = await c.env.DB
    .prepare(`INSERT INTO ${cfg.table} (${cols.join(', ')}) VALUES (${placeholders})`)
    .bind(...vals)
    .run()
  return c.json({ ok: true, id: result.meta.last_row_id }, 201)
})

admin.put('/item/:entity/:id', async (c) => {
  const key = c.req.param('entity')
  const cfg = ENTITIES[key]
  if (!cfg) return c.json({ error: 'Entité inconnue' }, 404)
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'ID invalide' }, 400)

  let body: any
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: 'Corps de requête invalide (JSON attendu)' }, 400)
  }

  if (cfg.requiresCategory && body.category_id !== undefined) {
    const catId = Number(body.category_id)
    const cat = await c.env.DB.prepare('SELECT id FROM categories WHERE id = ?').bind(catId).first()
    if (!cat) return c.json({ error: 'Catégorie invalide' }, 400)
  }

  const sets: string[] = []
  const vals: any[] = []
  for (const field of cfg.editable) {
    if (body[field] !== undefined) {
      sets.push(`${field} = ?`)
      vals.push(sanitizeField(field, body[field]))
    }
  }
  if (!sets.length) return c.json({ error: 'Aucun champ à mettre à jour' }, 400)

  if (cfg.hasStatus && body.status === 'verifiee' && ['churches', 'directory', 'profiles'].includes(key)) {
    sets.push("verified_at = datetime('now')")
  }
  if (cfg.hasUpdatedAt) {
    sets.push("updated_at = datetime('now')")
  }

  const result = await c.env.DB
    .prepare(`UPDATE ${cfg.table} SET ${sets.join(', ')} WHERE id = ?`)
    .bind(...vals, id)
    .run()
  if (!result.meta.changes) return c.json({ error: 'Fiche introuvable' }, 404)
  return c.json({ ok: true })
})

admin.delete('/item/:entity/:id', async (c) => {
  const cfg = ENTITIES[c.req.param('entity')]
  if (!cfg) return c.json({ error: 'Entité inconnue' }, 404)
  const id = Number(c.req.param('id'))
  const result = await c.env.DB.prepare(`DELETE FROM ${cfg.table} WHERE id = ?`).bind(id).run()
  if (!result.meta.changes) return c.json({ error: 'Fiche introuvable' }, 404)
  return c.json({ ok: true })
})

// ---------------------------------------------------------------- signalements
admin.get('/reports', async (c) => {
  const status = c.req.query('status') ?? 'pending'
  const rows = await c.env.DB
    .prepare(
      `SELECT r.*, u.email AS user_email FROM reports r LEFT JOIN users u ON u.id = r.user_id
       WHERE (? = 'all' OR r.status = ?) ORDER BY r.created_at DESC LIMIT 100`
    )
    .bind(status, status)
    .all()
  return c.json({ items: rows.results })
})

admin.post('/reports/:id/resolve', async (c) => {
  const id = Number(c.req.param('id'))
  const { status, mark_entity_signalee } = (await c.req.json().catch(() => ({ status: 'resolved' }))) as any
  const finalStatus = status === 'rejected' ? 'rejected' : 'resolved'
  const reviewer = c.get('user')
  const report = await c.env.DB.prepare('SELECT * FROM reports WHERE id = ?').bind(id).first<any>()
  if (!report) return c.json({ error: 'Signalement introuvable' }, 404)

  await c.env.DB
    .prepare("UPDATE reports SET status = ?, reviewed_at = datetime('now'), reviewer_id = ? WHERE id = ?")
    .bind(finalStatus, reviewer?.id ?? null, id)
    .run()

  if (mark_entity_signalee && report.entity_id) {
    const tbl = report.entity_type === 'church' ? 'churches' : report.entity_type === 'directory' ? 'directory_entries' : report.entity_type === 'profile' ? 'profiles' : null
    if (tbl) {
      await c.env.DB.prepare(`UPDATE ${tbl} SET status = 'signalee' WHERE id = ?`).bind(report.entity_id).run()
    }
  }
  return c.json({ ok: true })
})

// ---------------------------------------------------------------- revendications
admin.get('/claims', async (c) => {
  const status = c.req.query('status') ?? 'pending'
  const rows = await c.env.DB
    .prepare(
      `SELECT cl.*, u.email AS user_email,
              CASE cl.entity_type
                WHEN 'church' THEN (SELECT name FROM churches WHERE id = cl.entity_id)
                WHEN 'directory' THEN (SELECT name FROM directory_entries WHERE id = cl.entity_id)
                WHEN 'profile' THEN (SELECT full_name FROM profiles WHERE id = cl.entity_id)
              END AS entity_name
       FROM claims cl LEFT JOIN users u ON u.id = cl.user_id
       WHERE (? = 'all' OR cl.status = ?) ORDER BY cl.created_at DESC LIMIT 100`
    )
    .bind(status, status)
    .all()
  return c.json({ items: rows.results })
})

admin.post('/claims/:id/review', async (c) => {
  const id = Number(c.req.param('id'))
  let body: any
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: 'JSON invalide' }, 400)
  }
  const decision = body.decision === 'approved' ? 'approved' : 'rejected'
  const reviewer = c.get('user')

  const claim = await c.env.DB.prepare('SELECT * FROM claims WHERE id = ?').bind(id).first<any>()
  if (!claim) return c.json({ error: 'Revendication introuvable' }, 404)

  await c.env.DB
    .prepare("UPDATE claims SET status = ?, reviewed_at = datetime('now'), reviewer_id = ? WHERE id = ?")
    .bind(decision, reviewer?.id ?? null, id)
    .run()

  if (decision === 'approved') {
    let ownerId: number | null = claim.user_id ? Number(claim.user_id) : null
    if (!ownerId && claim.contact_email) {
      const matched = await c.env.DB
        .prepare('SELECT id FROM users WHERE lower(email) = lower(?)')
        .bind(claim.contact_email)
        .first<{ id: number }>()
      if (matched) ownerId = matched.id
    }

    const table =
      claim.entity_type === 'church'
        ? 'churches'
        : claim.entity_type === 'directory'
        ? 'directory_entries'
        : 'profiles'
    await c.env.DB
      .prepare(`UPDATE ${table} SET claimed_by = COALESCE(?, claimed_by), status = 'verifiee', verified_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`)
      .bind(ownerId, claim.entity_id)
      .run()
  }
  return c.json({ ok: true })
})

// ---------------------------------------------------------------- soumissions publiques & conversion
admin.get('/submissions', async (c) => {
  const status = c.req.query('status') ?? 'pending'
  const rows = await c.env.DB
    .prepare(
      `SELECT s.*, cat.name AS category_name
       FROM submissions s LEFT JOIN categories cat ON cat.id = s.category_id
       WHERE (? = 'all' OR s.status = ?) ORDER BY s.created_at DESC LIMIT 100`
    )
    .bind(status, status)
    .all()
  return c.json({ items: rows.results })
})

admin.post('/submissions/:id/status', async (c) => {
  const id = Number(c.req.param('id'))
  const { status } = (await c.req.json().catch(() => ({}))) as any
  const s = ['pending', 'approved', 'rejected'].includes(status) ? status : null
  if (!s) return c.json({ error: 'Statut invalide' }, 400)
  const reviewer = c.get('user')
  const result = await c.env.DB
    .prepare("UPDATE submissions SET status = ?, reviewed_by = ?, reviewed_at = datetime('now') WHERE id = ?")
    .bind(s, reviewer?.id ?? null, id)
    .run()
  if (!result.meta.changes) return c.json({ error: 'Soumission introuvable' }, 404)
  return c.json({ ok: true })
})

// POST /api/admin/submissions/:id/convert — convertit en 1 clic une soumission en fiche réelle
admin.post('/submissions/:id/convert', async (c) => {
  const id = Number(c.req.param('id'))
  const sub = await c.env.DB.prepare('SELECT * FROM submissions WHERE id = ?').bind(id).first<any>()
  if (!sub) return c.json({ error: 'Soumission introuvable' }, 404)
  if (sub.target_entity_id && sub.target_entity_type) {
    return c.json({ ok: true, already_converted: true, entity_type: sub.target_entity_type, entity_id: sub.target_entity_id })
  }

  const body = (await c.req.json().catch(() => ({}))) as any
  const targetStatus = body.status === 'verifiee' ? 'verifiee' : 'a_verifier'
  const verifiedAt = targetStatus === 'verifiee' ? new Date().toISOString().slice(0, 19).replace('T', ' ') : null
  const reviewer = c.get('user')
  const source = sub.client_uuid ? 'Collecte terrain' : 'Soumission publique'
  const sourceRef = `submission/${sub.id}`
  const photoUrl = sub.photo_key ? `/api/media-files/${sub.photo_key}` : null
  const phone = sub.phone || (sub.contact && !String(sub.contact).includes('@') ? sub.contact : null)
  const email = sub.email || (sub.contact && String(sub.contact).includes('@') ? sub.contact : null)

  let entityType = ''
  let entityId = 0
  let slug = ''

  if (sub.kind === 'church') {
    entityType = 'church'
    slug = await uniqueSlug(c.env.DB, 'churches', slugify(sub.name, 'eglise'))
    const res = await c.env.DB
      .prepare(
        `INSERT INTO churches (
          name, slug, denomination, description, country, region, city, district, address,
          phone, email, website, blog_url, latitude, longitude, pastor_name, service_times,
          image_url, capacity, capacity_source, status, source, source_ref, verified_at, claimed_by, published
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
      )
      .bind(
        sub.name, slug, sub.category, sub.message, sub.country || 'Togo', sub.region, sub.city, sub.district, sub.address,
        phone, email, sub.website, sub.blog_url, sub.latitude, sub.longitude, sub.pastor_name, sub.service_times,
        photoUrl, sub.capacity ?? null, sub.capacity ? source : null, targetStatus, source, sourceRef, verifiedAt,
        body.assign_owner ? sub.submitted_by ?? null : null
      )
      .run()
    entityId = Number(res.meta.last_row_id)
  } else if (sub.kind === 'organisation' || sub.kind === 'affaire') {
    entityType = 'directory'
    let catId = Number(body.category_id || sub.category_id)
    if (!catId) {
      const cat = await c.env.DB.prepare('SELECT id FROM categories WHERE grp = ? ORDER BY sort_order LIMIT 1').bind(sub.kind).first<{ id: number }>()
      if (!cat) return c.json({ error: 'Aucune catégorie disponible' }, 400)
      catId = cat.id
    }
    slug = await uniqueSlug(c.env.DB, 'directory_entries', slugify(sub.name, sub.kind))
    const res = await c.env.DB
      .prepare(
        `INSERT INTO directory_entries (
          category_id, name, slug, description, country, region, city, district, address,
          phone, email, website, blog_url, latitude, longitude, opening_hours, capacity,
          image_url, status, source, source_ref, verified_at, claimed_by, published
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
      )
      .bind(
        catId, sub.name, slug, sub.message, sub.country || 'Togo', sub.region, sub.city, sub.district, sub.address,
        phone, email, sub.website, sub.blog_url, sub.latitude, sub.longitude, sub.service_times, sub.capacity ?? null,
        photoUrl, targetStatus, source, sourceRef, verifiedAt,
        body.assign_owner ? sub.submitted_by ?? null : null
      )
      .run()
    entityId = Number(res.meta.last_row_id)
  } else if (sub.kind === 'profil') {
    entityType = 'profile'
    let catId = Number(body.category_id || sub.category_id)
    if (!catId) {
      const cat = await c.env.DB.prepare("SELECT id FROM categories WHERE grp = 'profil' ORDER BY sort_order LIMIT 1").first<{ id: number }>()
      if (!cat) return c.json({ error: 'Aucune catégorie profil disponible' }, 400)
      catId = cat.id
    }
    slug = await uniqueSlug(c.env.DB, 'profiles', slugify(sub.name, 'profil'))
    const res = await c.env.DB
      .prepare(
        `INSERT INTO profiles (
          category_id, full_name, slug, title, bio, country, region, city,
          phone, email, website, blog_url, photo_url, status, source, source_ref, verified_at, claimed_by, published
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
      )
      .bind(
        catId, sub.name, slug, sub.category, sub.message, sub.country || 'Togo', sub.region, sub.city,
        phone, email, sub.website, sub.blog_url, photoUrl, targetStatus, source, sourceRef, verifiedAt,
        body.assign_owner ? sub.submitted_by ?? null : null
      )
      .run()
    entityId = Number(res.meta.last_row_id)
  } else if (sub.sub_kind === 'event') {
    entityType = 'event'
    slug = await uniqueSlug(c.env.DB, 'events', slugify(sub.name, 'evenement'))
    const payload = (() => { try { return JSON.parse(sub.payload_json || '{}') } catch { return {} } })()
    const startDate = String(payload.start_date || new Date().toISOString().slice(0, 10))
    const res = await c.env.DB
      .prepare(
        `INSERT INTO events (title, slug, description, event_type, start_date, location_name, address, city, region, country, organizer, website, image_url, capacity, created_by, rsvp_enabled, published)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)`
      )
      .bind(
        sub.name, slug, sub.message, sub.category, startDate, sub.address, sub.address, sub.city, sub.region, sub.country || 'Togo',
        sub.pastor_name || sub.contact, sub.website, photoUrl, sub.capacity ?? null, sub.submitted_by ?? null
      )
      .run()
    entityId = Number(res.meta.last_row_id)
  } else {
    return c.json({ error: 'Type de soumission non convertible automatiquement' }, 400)
  }

  await c.env.DB
    .prepare(
      "UPDATE submissions SET status = 'approved', target_entity_type = ?, target_entity_id = ?, reviewed_by = ?, reviewed_at = datetime('now') WHERE id = ?"
    )
    .bind(entityType, entityId, reviewer?.id ?? null, id)
    .run()

  return c.json({ ok: true, entity_type: entityType, entity_id: entityId, slug }, 201)
})

// ---------------------------------------------------------------- catégories
admin.get('/categories', async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM categories ORDER BY grp, sort_order, name').all()
  return c.json({ items: rows.results })
})

admin.post('/categories', async (c) => {
  const { name, grp, icon, description, sort_order } = (await c.req.json().catch(() => ({}))) as any
  if (!name || String(name).trim().length < 2) return c.json({ error: 'Nom requis' }, 400)
  if (!['organisation', 'profil', 'affaire'].includes(grp)) return c.json({ error: 'Groupe invalide' }, 400)
  const slug = await uniqueSlug(c.env.DB, 'categories', slugify(name, 'categorie'))
  await c.env.DB
    .prepare('INSERT INTO categories (slug, name, grp, icon, description, sort_order) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(slug, String(name).trim(), grp, String(icon || 'fa-folder').trim(), description ? String(description).trim() : null, Number(sort_order) || 10)
    .run()
  return c.json({ ok: true, slug }, 201)
})

admin.delete('/categories/:id', async (c) => {
  const id = Number(c.req.param('id'))
  try {
    const res = await c.env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id).run()
    if (!res.meta.changes) return c.json({ error: 'Catégorie introuvable' }, 404)
    return c.json({ ok: true })
  } catch {
    return c.json({ error: 'Impossible de supprimer : des fiches utilisent cette catégorie' }, 409)
  }
})

// ---------------------------------------------------------------- messages de contact
admin.get('/contacts', async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 100').all()
  return c.json({ items: rows.results })
})

admin.post('/contacts/:id/status', async (c) => {
  const id = Number(c.req.param('id'))
  const { status } = (await c.req.json().catch(() => ({}))) as any
  if (!['new', 'read', 'replied'].includes(status)) return c.json({ error: 'Statut invalide' }, 400)
  await c.env.DB.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').bind(status, id).run()
  return c.json({ ok: true })
})

// ---------------------------------------------------------------- pays
admin.get('/countries', async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM countries ORDER BY priority, name').all()
  return c.json({ items: rows.results })
})

admin.post('/countries', async (c) => {
  const { code, name, enabled, priority } = (await c.req.json().catch(() => ({}))) as any
  const cc = String(code ?? '').trim().toUpperCase()
  if (!/^[A-Z]{2}$/.test(cc)) return c.json({ error: 'Code pays ISO-2 invalide' }, 400)
  if (!name || String(name).trim().length < 2) return c.json({ error: 'Nom de pays requis' }, 400)
  await c.env.DB
    .prepare(
      `INSERT INTO countries (code, name, enabled, priority) VALUES (?, ?, ?, ?)
       ON CONFLICT(code) DO UPDATE SET name = excluded.name, enabled = excluded.enabled, priority = excluded.priority`
    )
    .bind(cc, String(name).trim(), enabled === 0 ? 0 : 1, Number(priority) || 100)
    .run()
  return c.json({ ok: true }, 201)
})

admin.delete('/countries/:code', async (c) => {
  const result = await c.env.DB.prepare('DELETE FROM countries WHERE code = ?').bind(c.req.param('code').toUpperCase()).run()
  if (!result.meta.changes) return c.json({ error: 'Pays introuvable' }, 404)
  return c.json({ ok: true })
})

// ---------------------------------------------------------------- utilisateurs
admin.get('/users', async (c) => {
  const rows = await c.env.DB
    .prepare('SELECT id, email, name, role, created_at FROM users ORDER BY created_at DESC LIMIT 200')
    .all()
  return c.json({ items: rows.results })
})

admin.post('/users/:id/role', async (c) => {
  const id = Number(c.req.param('id'))
  const { role } = (await c.req.json().catch(() => ({}))) as any
  if (!['user', 'admin'].includes(role)) return c.json({ error: 'Rôle invalide' }, 400)
  const me = c.get('user')
  if (me && me.id === id && role !== 'admin')
    return c.json({ error: 'Vous ne pouvez pas retirer votre propre rôle administrateur' }, 400)
  const result = await c.env.DB.prepare('UPDATE users SET role = ? WHERE id = ?').bind(role, id).run()
  if (!result.meta.changes) return c.json({ error: 'Utilisateur introuvable' }, 404)
  return c.json({ ok: true })
})

// ---------------------------------------------------------------- journal des imports
admin.get('/imports', async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM import_runs ORDER BY created_at DESC LIMIT 50').all()
  return c.json({ items: rows.results })
})

// ---------------------------------------------------------------- doublons
admin.get('/duplicates/churches', async (c) => {
  const byNameCity = await c.env.DB
    .prepare(
      `SELECT lower(trim(name)) AS nkey, COALESCE(city,'') AS ckey, COUNT(*) AS n,
              GROUP_CONCAT(id) AS ids, GROUP_CONCAT(name, ' | ') AS names
       FROM churches GROUP BY nkey, ckey HAVING n > 1 ORDER BY n DESC LIMIT 50`
    )
    .all()
  const byGeo = await c.env.DB
    .prepare(
      `SELECT ROUND(latitude, 3) AS lat3, ROUND(longitude, 3) AS lng3, COUNT(*) AS n,
              GROUP_CONCAT(id) AS ids, GROUP_CONCAT(name, ' | ') AS names
       FROM churches WHERE latitude IS NOT NULL
       GROUP BY lat3, lng3 HAVING n > 1 ORDER BY n DESC LIMIT 50`
    )
    .all()
  return c.json({ by_name_city: byNameCity.results, by_geo: byGeo.results })
})

export default admin
