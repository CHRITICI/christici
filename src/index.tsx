import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'
import { renderer, type LayoutProps } from './renderer'
import media from './routes/media'
import churches from './routes/churches'
import directory from './routes/directory'
import profiles from './routes/profiles'
import infos from './routes/infos'
import search from './routes/search'
import submissions from './routes/submissions'
import home from './routes/home'
import auth from './routes/auth'
import reports from './routes/reports'
import admin from './routes/admin'
import offline from './routes/offline'
import capacity from './routes/capacity'
import my from './routes/my'
import uploads from './routes/uploads'
import community from './routes/community'
import { authMiddleware } from './lib/auth'
import { nextOccurrenceDate } from './lib/helpers'
import type { Bindings, AppVariables } from './types'
import { HomePage } from './pages/home'
import { EglisesPage } from './pages/eglises'
import { EgliseDetailPage } from './pages/eglise-detail'
import { DirectoryPage } from './pages/directory'
import { InfosPage } from './pages/infos'
import { MediasPage } from './pages/medias'
import { AboutPage } from './pages/about'
import { InscriptionPage } from './pages/inscription'
import { CollectePage } from './pages/collecte'
import { SearchPage } from './pages/search'
import { AccountPage } from './pages/account'
import { AdminPage } from './pages/admin'
import {
  DirectoryDetailPage,
  EventDetailPage,
  JobDetailPage,
  MediaDetailPage,
  NewsDetailPage,
  OfflinePage,
  ProfileDetailPage,
  PublicationDetailPage,
} from './pages/detail-pages'
import {
  BiblePage,
  BoutiquePage,
  ContactsPage,
  DiscussionsPage,
  MessagesPage,
  PasteursPage,
  RadioPage,
  RessourcesPage,
  TemoignagesPage,
} from './pages/flyer-pages'

const app = new Hono<{ Bindings: Bindings; Variables: AppVariables }>()

app.use('/api/*', cors())
app.use('/api/*', authMiddleware)
app.use('/static/*', serveStatic({ root: './public' }))

// ===== Routes API =====
app.route('/api/home', home)
app.route('/api/media', media)
app.route('/api/churches', churches)
app.route('/api/directory', directory)
app.route('/api/profiles', profiles)
app.route('/api/infos', infos)
app.route('/api/search', search)
app.route('/api/submissions', submissions)
app.route('/api/auth', auth)
app.route('/api', reports) // /api/reports + /api/claims
app.route('/api', uploads) // /api/uploads + /api/media-files/*
app.route('/api/admin', admin)
app.route('/api/offline', offline)
app.route('/api/capacity', capacity)
app.route('/api/my', my)
app.route('/api/community', community)
app.get('/api/health', (c) => c.json({ status: 'ok', service: 'christici' }))

// SEO : robots.txt + sitemap.xml dynamique
app.get('/robots.txt', (c) => {
  return c.text(
    `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: https://christici.com/sitemap.xml\n`,
    200,
    { 'Content-Type': 'text/plain' }
  )
})

app.get('/sitemap.xml', async (c) => {
  const base = 'https://christici.com'
  const staticPages = [
    '/', '/eglises', '/pasteurs', '/organisations', '/profils', '/affaires',
    '/infos', '/medias', '/messages', '/temoignages', '/ressources', '/radio',
    '/bible', '/boutique', '/discussions', '/collecte', '/inscription', '/a-propos',
    '/contacts', '/recherche',
  ]
  const [churchSlugs, dirSlugs, profSlugs] = await Promise.all([
    c.env.DB.prepare('SELECT slug FROM churches WHERE published = 1 ORDER BY id DESC LIMIT 2000').all<{ slug: string }>(),
    c.env.DB.prepare(
      `SELECT e.slug, cat.grp FROM directory_entries e JOIN categories cat ON cat.id = e.category_id
       WHERE e.published = 1 ORDER BY e.id DESC LIMIT 500`
    ).all<{ slug: string; grp: string }>(),
    c.env.DB.prepare('SELECT slug FROM profiles WHERE published = 1 ORDER BY id DESC LIMIT 500').all<{ slug: string }>(),
  ])

  const allUrls = [
    ...staticPages.map((p) => `${base}${p}`),
    ...(churchSlugs.results || []).map((r) => `${base}/eglises/${encodeURIComponent(r.slug)}`),
    ...(dirSlugs.results || []).map((r) => `${base}/${r.grp === 'affaire' ? 'affaires' : 'organisations'}/${encodeURIComponent(r.slug)}`),
    ...(profSlugs.results || []).map((r) => `${base}/profils/${encodeURIComponent(r.slug)}`),
  ]
  const urls = allUrls.map((u) => `  <url><loc>${u}</loc><changefreq>weekly</changefreq></url>`).join('\n')
  return c.text(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`,
    200,
    { 'Content-Type': 'application/xml' }
  )
})

// ===== Pages HTML (renderer JSX) =====
app.use(renderer)

function withLayout(c: { set: (k: string, v: unknown) => void }, props: LayoutProps) {
  c.set('layoutProps', props)
}

function renderNotFound(c: any, title: string, message: string, backHref: string, backLabel: string) {
  withLayout(c, { title, currentPath: backHref })
  c.status(404)
  return c.render(
    <section class="max-w-2xl mx-auto px-4 sm:px-6 py-20 text-center">
      <i class="fas fa-compass text-5xl text-blue-200 mb-6"></i>
      <h1 class="text-3xl font-extrabold mb-4">{title}</h1>
      <p class="text-slate-500 mb-8">{message}</p>
      <a href={backHref} class="btn-primary-sm"><i class="fas fa-arrow-left mr-2"></i>{backLabel}</a>
    </section>
  )
}

app.get('/', (c) => {
  withLayout(c, { title: undefined, currentPath: '/' })
  return c.render(<HomePage />)
})

app.get('/hors-ligne', (c) => {
  withLayout(c, { title: 'Mode hors ligne', currentPath: '/hors-ligne' })
  return c.render(<OfflinePage />)
})

app.get('/eglises', (c) => {
  withLayout(c, {
    title: 'Trouver une église',
    description: 'Trouvez une église au Togo par région, ville, quartier, confession, pasteur ou autour de votre position.',
    currentPath: '/eglises',
  })
  return c.render(<EglisesPage />)
})

app.get('/eglises/:slug', async (c) => {
  const slug = c.req.param('slug')
  const church = await c.env.DB
    .prepare('SELECT * FROM churches WHERE slug = ? AND published = 1')
    .bind(slug)
    .first<any>()
  if (!church) {
    return renderNotFound(c, 'Église introuvable', "Cette fiche n'existe pas, a été retirée ou n'est pas encore publiée.", '/eglises', "Retour à l'annuaire")
  }

  const { results: rawSlots } = await c.env.DB
    .prepare('SELECT * FROM service_slots WHERE church_id = ? AND active = 1 ORDER BY day_of_week, start_time')
    .bind(church.id)
    .all<any>()

  const slots = []
  for (const s of rawSlots || []) {
    const occurrenceDate = nextOccurrenceDate(Number(s.day_of_week))
    const sess = await c.env.DB
      .prepare("SELECT headcount, reserved_seats FROM capacity_sessions WHERE target_type = 'service_slot' AND target_id = ? AND occurrence_date = ?")
      .bind(s.id, occurrenceDate)
      .first<{ headcount: number; reserved_seats: number }>()
    const cap = s.capacity ?? church.capacity ?? null
    const headcount = Number(sess?.headcount ?? 0)
    const reserved = Number(sess?.reserved_seats ?? 0)
    slots.push({
      ...s,
      effective_capacity: cap,
      occurrence_date: occurrenceDate,
      headcount,
      reserved_seats: reserved,
      remaining: cap != null ? Math.max(0, cap - headcount - reserved) : null,
    })
  }

  withLayout(c, {
    title: church.name,
    description: (church.description || `${church.name} — église ${church.denomination || 'chrétienne'}${church.city ? ' à ' + church.city : ''}.`).slice(0, 300),
    currentPath: '/eglises',
  })
  return c.render(<EgliseDetailPage church={church} slots={slots} />)
})

app.get('/organisations', (c) => {
  withLayout(c, {
    title: 'Organisations chrétiennes',
    description: 'Associations chrétiennes, bibliothèques, instituts bibliques, centres de prière, camps de prière et centres de formation musicale.',
    currentPath: '/organisations',
  })
  return c.render(
    <DirectoryPage
      grp="organisation"
      title="Organisations chrétiennes"
      subtitle="Associations chrétiennes, bibliothèques et librairies, instituts et centres de formation biblique et théologique, centres de prière, camps de prière, centres de formation musicale."
      icon="fa-people-group"
    />
  )
})

app.get('/organisations/:slug', async (c) => {
  const entry = await c.env.DB
    .prepare(
      `SELECT e.*, cat.slug AS category_slug, cat.name AS category_name, cat.grp AS category_grp
       FROM directory_entries e JOIN categories cat ON cat.id = e.category_id
       WHERE e.slug = ? AND e.published = 1`
    )
    .bind(c.req.param('slug'))
    .first<any>()
  if (!entry) return renderNotFound(c, 'Organisation introuvable', "Cette fiche n'existe pas ou n'est pas encore publiée.", '/organisations', 'Toutes les organisations')
  withLayout(c, { title: entry.name, currentPath: '/organisations' })
  return c.render(<DirectoryDetailPage entry={entry} />)
})

app.get('/profils', (c) => {
  withLayout(c, {
    title: 'Profils chrétiens',
    description: 'Musiciens chrétiens, sociologues chrétiens, groupes musicaux gospel.',
    currentPath: '/profils',
  })
  return c.render(
    <DirectoryPage
      grp="profil"
      title="Profils chrétiens"
      subtitle="Musiciens chrétiens, sociologues chrétiens, groupes musicaux gospel… Trouvez le bon profil pour votre besoin."
      icon="fa-user-check"
    />
  )
})

app.get('/profils/:slug', async (c) => {
  const profile = await c.env.DB
    .prepare(
      `SELECT p.*, cat.slug AS category_slug, cat.name AS category_name, cat.grp AS category_grp
       FROM profiles p JOIN categories cat ON cat.id = p.category_id
       WHERE p.slug = ? AND p.published = 1`
    )
    .bind(c.req.param('slug'))
    .first<any>()
  if (!profile) return renderNotFound(c, 'Profil introuvable', "Ce profil n'existe pas ou n'est pas encore publié.", '/profils', 'Tous les profils')
  withLayout(c, { title: profile.full_name, currentPath: '/profils' })
  return c.render(<ProfileDetailPage profile={profile} />)
})

app.get('/affaires', (c) => {
  withLayout(c, {
    title: 'Affaires chrétiennes',
    description: 'Microfinances chrétiennes, hôpitaux, bars sans alcool, restaurants à restrictions chrétiennes, librairies et studios chrétiens.',
    currentPath: '/affaires',
  })
  return c.render(
    <DirectoryPage
      grp="affaire"
      title="Affaires chrétiennes"
      subtitle="Microfinances chrétiennes, hôpitaux et cliniques, bars sans alcool, restaurants à restrictions chrétiennes, librairies et studios chrétiens."
      icon="fa-briefcase"
    />
  )
})

app.get('/affaires/:slug', async (c) => {
  const entry = await c.env.DB
    .prepare(
      `SELECT e.*, cat.slug AS category_slug, cat.name AS category_name, cat.grp AS category_grp
       FROM directory_entries e JOIN categories cat ON cat.id = e.category_id
       WHERE e.slug = ? AND e.published = 1`
    )
    .bind(c.req.param('slug'))
    .first<any>()
  if (!entry) return renderNotFound(c, 'Établissement introuvable', "Cette fiche n'existe pas ou n'est pas encore publiée.", '/affaires', 'Toutes les affaires')
  withLayout(c, { title: entry.name, currentPath: '/affaires' })
  return c.render(<DirectoryDetailPage entry={entry} />)
})

app.get('/infos', (c) => {
  withLayout(c, {
    title: 'Infos — Événements, nouvelles, emplois, publications',
    description: "Événements chrétiens, nouvelles, offres d'emploi et publications en ligne.",
    currentPath: '/infos',
  })
  return c.render(<InfosPage />)
})

app.get('/infos/evenements/:slug', async (c) => {
  const ev = await c.env.DB.prepare('SELECT * FROM events WHERE slug = ? AND published = 1').bind(c.req.param('slug')).first<any>()
  if (!ev) return renderNotFound(c, 'Événement introuvable', "Cet événement n'existe pas ou a été retiré.", '/infos', 'Tous les événements')
  const date = String(ev.start_date || '').slice(0, 10)
  const sess = await c.env.DB
    .prepare("SELECT headcount, reserved_seats FROM capacity_sessions WHERE target_type = 'event' AND target_id = ? AND occurrence_date = ?")
    .bind(ev.id, date)
    .first<{ headcount: number; reserved_seats: number }>()
  const headcount = Number(sess?.headcount ?? 0)
  const reserved = Number(sess?.reserved_seats ?? 0)
  const cap = ev.capacity != null ? Number(ev.capacity) : null
  withLayout(c, { title: ev.title, currentPath: '/infos' })
  return c.render(
    <EventDetailPage
      event={ev}
      occupancy={{
        headcount,
        reserved_seats: reserved,
        remaining: cap != null ? Math.max(0, cap - headcount - reserved) : null,
        occurrence_date: date,
      }}
    />
  )
})

app.get('/infos/nouvelles/:slug', async (c) => {
  const item = await c.env.DB.prepare('SELECT * FROM news WHERE slug = ? AND published = 1').bind(c.req.param('slug')).first<any>()
  if (!item) return renderNotFound(c, 'Nouvelle introuvable', "Cet article n'existe pas.", '/infos#nouvelles', 'Toutes les nouvelles')
  withLayout(c, { title: item.title, currentPath: '/infos' })
  return c.render(<NewsDetailPage item={item} />)
})

app.get('/infos/emplois/:slug', async (c) => {
  const job = await c.env.DB.prepare('SELECT * FROM jobs WHERE slug = ? AND published = 1').bind(c.req.param('slug')).first<any>()
  if (!job) return renderNotFound(c, 'Offre introuvable', "Cette offre n'existe pas.", '/infos#emplois', "Toutes les offres d'emploi")
  withLayout(c, { title: job.title, currentPath: '/infos' })
  return c.render(<JobDetailPage job={job} />)
})

app.get('/infos/publications/:slug', async (c) => {
  const pub = await c.env.DB.prepare('SELECT * FROM publications WHERE slug = ? AND published = 1').bind(c.req.param('slug')).first<any>()
  if (!pub) return renderNotFound(c, 'Publication introuvable', "Cette publication n'existe pas.", '/infos#publications', 'Toutes les publications')
  withLayout(c, { title: pub.title, currentPath: '/infos' })
  return c.render(<PublicationDetailPage pub={pub} />)
})

app.get('/medias', (c) => {
  withLayout(c, { title: 'Médias — Vidéos, musique, images, articles', currentPath: '/medias' })
  return c.render(<MediasPage />)
})

app.get('/medias/:slug', async (c) => {
  const item = await c.env.DB.prepare('SELECT * FROM media_items WHERE slug = ? AND published = 1').bind(c.req.param('slug')).first<any>()
  if (!item) return renderNotFound(c, 'Média introuvable', "Ce contenu n'existe pas.", '/medias', 'Tous les médias')
  withLayout(c, { title: item.title, currentPath: '/medias' })
  return c.render(<MediaDetailPage item={item} />)
})

// Pages issues des plaquettes & collecte
app.get('/pasteurs', (c) => {
  withLayout(c, { title: 'Trouver un Pasteur', currentPath: '/pasteurs' })
  return c.render(<PasteursPage />)
})
app.get('/messages', (c) => {
  withLayout(c, { title: 'Messages & Enseignements', currentPath: '/messages' })
  return c.render(<MessagesPage />)
})
app.get('/temoignages', (c) => {
  withLayout(c, { title: 'Témoignages', currentPath: '/temoignages' })
  return c.render(<TemoignagesPage />)
})
app.get('/ressources', (c) => {
  withLayout(c, { title: 'Ressources — Films & Ebooks', currentPath: '/ressources' })
  return c.render(<RessourcesPage />)
})
app.get('/radio', (c) => {
  withLayout(c, { title: 'Radio en ligne', currentPath: '/radio' })
  return c.render(<RadioPage />)
})
app.get('/bible', (c) => {
  withLayout(c, { title: 'Bible & Verset du jour', currentPath: '/bible' })
  return c.render(<BiblePage />)
})
app.get('/boutique', (c) => {
  withLayout(c, { title: 'Business & Boutique', currentPath: '/boutique' })
  return c.render(<BoutiquePage />)
})
app.get('/discussions', (c) => {
  withLayout(c, { title: 'Discussion instantanée', currentPath: '/discussions' })
  return c.render(<DiscussionsPage />)
})
app.get('/contacts', (c) => {
  withLayout(c, { title: 'Contacts', currentPath: '/contacts' })
  return c.render(<ContactsPage />)
})

app.get('/collecte', (c) => {
  withLayout(c, {
    title: 'Collecte de données',
    description: 'Enregistrez une église, organisation, affaire, profil ou événement sur mobile, même hors ligne.',
    currentPath: '/collecte',
  })
  return c.render(<CollectePage />)
})

app.get('/a-propos', (c) => {
  withLayout(c, { title: 'Qui sommes-nous', currentPath: '/a-propos' })
  return c.render(<AboutPage />)
})

app.get('/inscription', (c) => {
  withLayout(c, { title: "Comment s'inscrire", currentPath: '/inscription' })
  return c.render(<InscriptionPage />)
})

app.get('/recherche', (c) => {
  withLayout(c, { title: 'Recherche', currentPath: '/recherche' })
  return c.render(<SearchPage />)
})

app.get('/compte', (c) => {
  withLayout(c, { title: 'Mon espace & Capacité', currentPath: '/compte' })
  return c.render(<AccountPage />)
})
app.get('/mon-espace', (c) => {
  withLayout(c, { title: 'Mon espace & Capacité', currentPath: '/compte' })
  return c.render(<AccountPage />)
})

app.get('/admin', (c) => {
  withLayout(c, { title: 'Administration', currentPath: '/admin' })
  return c.render(<AdminPage />)
})

app.notFound((c) => {
  return renderNotFound(c, 'Page introuvable', "La page que vous cherchez n'existe pas ou a été déplacée.", '/', "Retour à l'accueil")
})

export default app
