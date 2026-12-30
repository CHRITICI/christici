import { Hono } from 'hono'
import type { Bindings } from '../types'

const offline = new Hono<{ Bindings: Bindings }>()

// GET /api/offline/bundle — jeu de données léger pour la consultation hors ligne Android PWA
offline.get('/bundle', async (c) => {
  const country = (c.req.query('country') || '').trim()
  const churchSql = country
    ? `SELECT id, slug, name, denomination, country, region, city, district, address, phone, website, blog_url, pastor_name, service_times, capacity, allow_rsvp, latitude, longitude, status
       FROM churches WHERE published = 1 AND country = ? ORDER BY featured DESC, name ASC LIMIT 3000`
    : `SELECT id, slug, name, denomination, country, region, city, district, address, phone, website, blog_url, pastor_name, service_times, capacity, allow_rsvp, latitude, longitude, status
       FROM churches WHERE published = 1 ORDER BY featured DESC, name ASC LIMIT 3000`

  const [churchesRes, categoriesRes, countriesRes, eventsRes] = await Promise.all([
    country
      ? c.env.DB.prepare(churchSql).bind(country).all()
      : c.env.DB.prepare(churchSql).all(),
    c.env.DB.prepare('SELECT id, slug, name, grp, icon, sort_order FROM categories ORDER BY grp, sort_order, name').all(),
    c.env.DB.prepare('SELECT code, name, enabled, priority FROM countries WHERE enabled = 1 ORDER BY priority, name').all(),
    c.env.DB.prepare(
      `SELECT id, title, slug, event_type, start_date, location_name, city, capacity, rsvp_enabled
       FROM events WHERE published = 1 AND date(start_date) >= date('now') ORDER BY start_date ASC LIMIT 100`
    ).all(),
  ])

  return c.json({
    version: Date.now(),
    synced_at: new Date().toISOString(),
    categories: categoriesRes.results,
    countries: countriesRes.results,
    churches: churchesRes.results,
    events: eventsRes.results,
  })
})

export default offline
