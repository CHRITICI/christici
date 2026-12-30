import { Hono } from 'hono'
import type { Bindings } from '../types'
import { todayIsoDate } from '../lib/helpers'

const home = new Hono<{ Bindings: Bindings }>()

// GET /api/home — agrégat complet pour la page d'accueil
home.get('/', async (c) => {
  const db = c.env.DB
  const today = todayIsoDate()

  const [
    churches,
    organisations,
    profils,
    events,
    news,
    jobs,
    publications,
    videos,
    music,
    images,
    articles,
    dailyVerse,
    clipOfDay,
    testimonies,
    radios,
    statsRow,
  ] = await Promise.all([
    db.prepare(
      `SELECT id, name, slug, denomination, city, region, district, pastor_name, service_times, website, blog_url, capacity, status, image_url
       FROM churches WHERE published = 1 ORDER BY featured DESC, created_at DESC LIMIT 6`
    ).all(),
    db.prepare(
      `SELECT e.id, e.name, e.slug, e.city, e.region, e.description, e.opening_hours, e.website, e.blog_url, e.status, e.image_url, cat.name AS category_name, cat.icon
       FROM directory_entries e JOIN categories cat ON cat.id = e.category_id
       WHERE e.published = 1 AND cat.grp = 'organisation' ORDER BY e.featured DESC, e.created_at DESC LIMIT 6`
    ).all(),
    db.prepare(
      `SELECT p.id, p.full_name, p.slug, p.title, p.bio, p.skills, p.city, p.website, p.blog_url, p.available, p.status, p.photo_url, cat.name AS category_name, cat.icon
       FROM profiles p JOIN categories cat ON cat.id = p.category_id
       WHERE p.published = 1 ORDER BY p.featured DESC, p.created_at DESC LIMIT 6`
    ).all(),
    db.prepare(
      `SELECT id, title, slug, event_type, start_date, city, location_name, organizer, capacity, rsvp_enabled, image_url
       FROM events WHERE published = 1 AND date(start_date) >= date('now') ORDER BY featured DESC, start_date ASC LIMIT 4`
    ).all(),
    db.prepare(
      `SELECT id, title, slug, excerpt, image_url, source, created_at
       FROM news WHERE published = 1 ORDER BY created_at DESC LIMIT 4`
    ).all(),
    db.prepare(
      `SELECT id, title, slug, organization, city, contract_type, apply_email, apply_url, deadline
       FROM jobs WHERE published = 1 ORDER BY created_at DESC LIMIT 3`
    ).all(),
    db.prepare(
      `SELECT id, title, slug, author, description, cover_url, link, published_date
       FROM publications WHERE published = 1 ORDER BY featured DESC, published_date DESC LIMIT 3`
    ).all(),
    db.prepare(
      `SELECT id, title, slug, category, speaker_name, scripture_ref, description, thumbnail_url, media_url, metadata
       FROM media_items WHERE published = 1 AND type = 'video' ORDER BY featured DESC, created_at DESC LIMIT 4`
    ).all(),
    db.prepare(
      `SELECT id, title, slug, category, speaker_name, scripture_ref, description, thumbnail_url, media_url, metadata
       FROM media_items WHERE published = 1 AND type = 'music' ORDER BY featured DESC, created_at DESC LIMIT 4`
    ).all(),
    db.prepare(
      `SELECT id, title, slug, category, speaker_name, description, thumbnail_url, media_url, metadata
       FROM media_items WHERE published = 1 AND type = 'image' ORDER BY featured DESC, created_at DESC LIMIT 4`
    ).all(),
    db.prepare(
      `SELECT id, title, slug, category, speaker_name, scripture_ref, description, thumbnail_url, media_url, metadata
       FROM media_items WHERE published = 1 AND type = 'article' ORDER BY featured DESC, created_at DESC LIMIT 4`
    ).all(),
    db.prepare(
      `SELECT * FROM daily_verses WHERE published = 1 AND display_date <= ? ORDER BY display_date DESC LIMIT 1`
    ).bind(today).first(),
    db.prepare(
      `SELECT id, title, slug, type, category, speaker_name, description, thumbnail_url, media_url, metadata
       FROM media_items WHERE published = 1 AND is_clip_of_day = 1 ORDER BY created_at DESC LIMIT 1`
    ).first(),
    db.prepare(
      `SELECT id, title, slug, author_name, city, status, created_at FROM testimonies WHERE published = 1 ORDER BY featured DESC, created_at DESC LIMIT 3`
    ).all(),
    db.prepare(
      `SELECT id, name, slug, frequency, city, stream_url FROM radio_stations WHERE published = 1 ORDER BY sort_order ASC, name ASC LIMIT 4`
    ).all(),
    db.prepare(
      `SELECT
        (SELECT COUNT(*) FROM churches WHERE published = 1) AS churches,
        (SELECT COUNT(*) FROM directory_entries e JOIN categories cat ON cat.id = e.category_id WHERE e.published = 1 AND cat.grp = 'organisation') AS organisations,
        (SELECT COUNT(*) FROM directory_entries e JOIN categories cat ON cat.id = e.category_id WHERE e.published = 1 AND cat.grp = 'affaire') AS affaires,
        (SELECT COUNT(*) FROM profiles WHERE published = 1) AS profils,
        (SELECT COUNT(*) FROM events WHERE published = 1 AND date(start_date) >= date('now')) AS events,
        (SELECT COUNT(*) FROM media_items WHERE published = 1) AS medias,
        (SELECT COUNT(*) FROM churches WHERE published = 1 AND pastor_name IS NOT NULL AND trim(pastor_name) != '') AS pastors,
        (SELECT COUNT(*) FROM testimonies WHERE published = 1) AS testimonies,
        (SELECT COUNT(*) FROM radio_stations WHERE published = 1) AS radios`
    ).first<Record<string, number>>(),
  ])

  return c.json({
    churches: churches.results,
    organisations: organisations.results,
    profils: profils.results,
    events: events.results,
    news: news.results,
    jobs: jobs.results,
    publications: publications.results,
    media: {
      video: videos.results,
      music: music.results,
      image: images.results,
      article: articles.results,
    },
    daily_verse: dailyVerse ?? null,
    clip_of_day: clipOfDay ?? null,
    testimonies: testimonies.results,
    radios: radios.results,
    stats: {
      churches: statsRow?.churches ?? 0,
      organisations: statsRow?.organisations ?? 0,
      affaires: statsRow?.affaires ?? 0,
      profils: statsRow?.profils ?? 0,
      events: statsRow?.events ?? 0,
      medias: statsRow?.medias ?? 0,
      pastors: statsRow?.pastors ?? 0,
      testimonies: statsRow?.testimonies ?? 0,
      radios: statsRow?.radios ?? 0,
    },
  })
})

export default home
