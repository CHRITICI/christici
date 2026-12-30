// Stockage média via R2 (MEDIA_BUCKET) avec compatibilité locale dans server.mjs
import { Hono } from 'hono'
import type { AppVariables, Bindings } from '../types'

const uploads = new Hono<{ Bindings: Bindings; Variables: AppVariables }>()

const ALLOWED_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}
const MAX_BYTES = 5 * 1024 * 1024 // 5 Mo max par photo

function randomKey(ext: string): string {
  const bytes = new Uint8Array(12)
  crypto.getRandomValues(bytes)
  const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('')
  const ym = new Date().toISOString().slice(0, 7)
  return `collecte/${ym}/${hex}.${ext}`
}

// POST /api/uploads — upload photo pour collecte terrain ou fiche
uploads.post('/uploads', async (c) => {
  const bucket = c.env.MEDIA_BUCKET
  if (!bucket) {
    return c.json({ error: 'Stockage R2 non configuré sur cet environnement' }, 503)
  }

  let form: FormData
  try {
    form = await c.req.formData()
  } catch {
    return c.json({ error: 'FormData attendu (champ file)' }, 400)
  }

  const file = form.get('file')
  if (!file || typeof file === 'string') {
    return c.json({ error: 'Aucun fichier reçu' }, 400)
  }

  const mime = String(file.type || '').toLowerCase()
  const ext = ALLOWED_MIMES[mime]
  if (!ext) {
    return c.json({ error: 'Format non supporté (JPEG, PNG ou WebP uniquement)' }, 400)
  }

  const buf = await file.arrayBuffer()
  if (buf.byteLength <= 0 || buf.byteLength > MAX_BYTES) {
    return c.json({ error: 'Taille invalide (5 Mo maximum)' }, 400)
  }

  const key = randomKey(ext)
  await bucket.put(key, buf, {
    httpMetadata: { contentType: mime },
  })

  const user = c.get('user')
  await c.env.DB
    .prepare('INSERT INTO media_uploads (object_key, mime_type, byte_size, uploader_id) VALUES (?, ?, ?, ?)')
    .bind(key, mime, buf.byteLength, user ? user.id : null)
    .run()

  return c.json({
    ok: true,
    key,
    url: `/api/media-files/${key}`,
    mime_type: mime,
    byte_size: buf.byteLength,
  }, 201)
})

// GET /api/media-files/* — lecture des fichiers R2
uploads.get('/media-files/*', async (c) => {
  const bucket = c.env.MEDIA_BUCKET
  if (!bucket) return c.json({ error: 'Stockage indisponible' }, 503)

  const prefix = '/api/media-files/'
  const path = new URL(c.req.url).pathname
  const key = decodeURIComponent(path.startsWith(prefix) ? path.slice(prefix.length) : '')
  if (!key || key.includes('..') || key.startsWith('/')) {
    return c.json({ error: 'Clé invalide' }, 400)
  }

  const obj = await bucket.get(key)
  if (!obj) return c.json({ error: 'Fichier introuvable' }, 404)

  const headers = new Headers()
  headers.set('Content-Type', obj.httpMetadata?.contentType || 'application/octet-stream')
  headers.set('Cache-Control', 'public, max-age=31536000, immutable')
  return new Response(obj.body, { status: 200, headers })
})

export default uploads
