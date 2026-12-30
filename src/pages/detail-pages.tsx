// Pages détaillées pour Organisations, Affaires, Profils, Infos, Médias et Hors ligne
import type { DirectoryEntry, EventItem, JobItem, MediaItem, NewsItem, Profile, PublicationItem } from '../types'
import { normalizeHttpUrl } from '../lib/helpers'

function statusBadgeHtml(status?: string) {
  if (status === 'verifiee') return <span class="tag tag-green"><i class="fas fa-circle-check mr-1"></i>Vérifiée</span>
  if (status === 'signalee') return <span class="tag tag-red"><i class="fas fa-flag mr-1"></i>Signalée</span>
  return <span class="tag tag-slate"><i class="fas fa-hourglass-half mr-1"></i>À vérifier</span>
}

export function DirectoryDetailPage({ entry: en }: { entry: DirectoryEntry }) {
  const isAffaire = en.category_grp === 'affaire'
  const backPath = isAffaire ? '/affaires' : '/organisations'
  const backLabel = isAffaire ? 'Affaires chrétiennes' : 'Organisations chrétiennes'
  const site = normalizeHttpUrl(en.website)
  const blog = normalizeHttpUrl(en.blog_url)
  const hasCoords = en.latitude != null && en.longitude != null

  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb" aria-label="Fil d'Ariane">
            <a href="/">Accueil</a> <i class="fas fa-chevron-right"></i>{' '}
            <a href={backPath}>{backLabel}</a> <i class="fas fa-chevron-right"></i> <span>{en.name}</span>
          </nav>
          <h1 class="page-title"><i class={`fas ${isAffaire ? 'fa-briefcase' : 'fa-people-group'} mr-3`}></i>{en.name}</h1>
          <p class="page-subtitle">{[en.category_name, en.district, en.city, en.region, en.country].filter(Boolean).join(' · ')}</p>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 grid lg:grid-cols-3 gap-7">
        <div class="lg:col-span-2 space-y-6">
          <div class="detail-card">
            <div class="flex items-center gap-2 flex-wrap mb-3">
              {statusBadgeHtml(en.status)}
              {en.category_name ? <span class="tag tag-blue">{en.category_name}</span> : null}
              {en.capacity ? <span class="tag tag-amber"><i class="fas fa-users mr-1"></i>{en.capacity} places</span> : null}
            </div>
            {en.description ? <p class="text-slate-600 leading-relaxed">{en.description}</p> : <p class="text-sm text-slate-400">Aucune description complémentaire pour le moment.</p>}
          </div>

          {hasCoords ? (
            <div class="detail-card">
              <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
                <h2 class="detail-title mb-0"><i class="fas fa-map-location-dot mr-2"></i>Localisation</h2>
                <a href={`geo:${en.latitude},${en.longitude}?q=${en.latitude},${en.longitude}(${encodeURIComponent(en.name)})`} class="btn-near text-sm">
                  <i class="fas fa-diamond-turn-right mr-2"></i>Itinéraire GPS
                </a>
              </div>
              <div id="church-detail-map" data-lat={en.latitude} data-lng={en.longitude} data-name={en.name} class="rounded-xl overflow-hidden border border-slate-200 bg-slate-100" style={{ height: '260px' }}></div>
            </div>
          ) : null}

          <div class="detail-card">
            <h2 class="detail-title"><i class="fas fa-hands-helping mr-2"></i>Contribuer</h2>
            <div class="grid sm:grid-cols-2 gap-4">
              <button class="btn-primary-sm w-full" data-claim-open data-entity-type="directory" data-entity-id={en.id} data-entity-name={en.name}>
                <i class="fas fa-hand-pointer mr-2"></i>Revendiquer cette fiche
              </button>
              <button class="btn-ghost-sm w-full" data-report-open data-entity-type="directory" data-entity-id={en.id} data-entity-name={en.name}>
                <i class="fas fa-flag mr-2"></i>Signaler une erreur
              </button>
            </div>
          </div>
        </div>

        <aside class="space-y-6">
          <div class="detail-card">
            <h2 class="detail-title"><i class="fas fa-address-card mr-2"></i>Informations</h2>
            <dl class="detail-list">
              {en.address ? (<><dt>Adresse</dt><dd>{en.address}</dd></>) : null}
              {en.city ? (<><dt>Ville</dt><dd>{[en.district, en.city, en.region].filter(Boolean).join(' · ')}</dd></>) : null}
              <dt>Pays</dt><dd>{en.country}</dd>
              {en.phone ? (<><dt>Téléphone</dt><dd><a href={`tel:${en.phone}`} class="text-blue-700">{en.phone}</a></dd></>) : null}
              {en.email ? (<><dt>Email</dt><dd><a href={`mailto:${en.email}`} class="text-blue-700 break-all">{en.email}</a></dd></>) : null}
              {site ? (<><dt>Site web</dt><dd><a href={site} target="_blank" rel="noopener noreferrer" class="text-blue-700 break-all">{site}</a></dd></>) : null}
              {blog ? (<><dt>Blog</dt><dd><a href={blog} target="_blank" rel="noopener noreferrer" class="text-blue-700 break-all">{blog}</a></dd></>) : null}
              {en.opening_hours ? (<><dt>Horaires</dt><dd>{en.opening_hours}</dd></>) : null}
              {en.source ? (<><dt>Source</dt><dd>{en.source}</dd></>) : null}
            </dl>
            <div class="mt-4 pt-4 border-t border-slate-100 flex flex-col gap-2">
              <a href={`/discussions?target_type=directory&target_id=${en.id}&subject=${encodeURIComponent('Question à ' + en.name)}`} class="btn-ghost-sm w-full">
                <i class="fas fa-comments mr-2"></i>Écrire à la structure
              </a>
              <a href={backPath} class="btn-ghost-sm w-full"><i class="fas fa-arrow-left mr-2"></i>Retour</a>
            </div>
          </div>
        </aside>
      </section>

      {/* Modales partagées */}
      <SharedClaimReportModals />
      <link rel="stylesheet" href="/static/vendor/leaflet/leaflet.css" />
      <script defer src="/static/vendor/leaflet/leaflet.js"></script>
      <script defer src="/static/pages/eglise-detail.js?v=20261230"></script>
    </>
  )
}

export function ProfileDetailPage({ profile: p }: { profile: Profile }) {
  const site = normalizeHttpUrl(p.website)
  const blog = normalizeHttpUrl(p.blog_url)
  let skills: string[] = []
  try { skills = JSON.parse(p.skills || '[]') } catch {}

  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb" aria-label="Fil d'Ariane">
            <a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <a href="/profils">Profils</a> <i class="fas fa-chevron-right"></i> <span>{p.full_name}</span>
          </nav>
          <h1 class="page-title"><i class="fas fa-user-check mr-3"></i>{p.full_name}</h1>
          <p class="page-subtitle">{[p.title, p.category_name, p.city, p.country].filter(Boolean).join(' · ')}</p>
        </div>
      </section>

      <section class="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 grid lg:grid-cols-3 gap-7">
        <div class="lg:col-span-2 space-y-6">
          <div class="detail-card space-y-4">
            <div class="flex flex-wrap gap-2">
              {statusBadgeHtml(p.status)}
              {p.category_name ? <span class="tag tag-blue">{p.category_name}</span> : null}
              {p.available ? <span class="tag tag-green">Disponible</span> : null}
            </div>
            {p.bio ? <p class="text-slate-600 leading-relaxed whitespace-pre-line">{p.bio}</p> : null}
            {skills.length ? (
              <div class="flex flex-wrap gap-2">
                {skills.map((s) => <span class="tag">{s}</span>)}
              </div>
            ) : null}
          </div>
          <div class="detail-card grid sm:grid-cols-2 gap-4">
            <button class="btn-primary-sm w-full" data-claim-open data-entity-type="profile" data-entity-id={p.id} data-entity-name={p.full_name}>
              <i class="fas fa-hand-pointer mr-2"></i>Revendiquer ce profil
            </button>
            <button class="btn-ghost-sm w-full" data-report-open data-entity-type="profile" data-entity-id={p.id} data-entity-name={p.full_name}>
              <i class="fas fa-flag mr-2"></i>Signaler une erreur
            </button>
          </div>
        </div>
        <aside class="detail-card space-y-4 self-start">
          <h2 class="detail-title"><i class="fas fa-address-card mr-2"></i>Contact</h2>
          <dl class="detail-list">
            {p.city ? (<><dt>Ville</dt><dd>{[p.city, p.region].filter(Boolean).join(' · ')}</dd></>) : null}
            <dt>Pays</dt><dd>{p.country}</dd>
            {p.phone ? (<><dt>Téléphone</dt><dd><a href={`tel:${p.phone}`} class="text-blue-700">{p.phone}</a></dd></>) : null}
            {p.email ? (<><dt>Email</dt><dd><a href={`mailto:${p.email}`} class="text-blue-700 break-all">{p.email}</a></dd></>) : null}
            {site ? (<><dt>Site web</dt><dd><a href={site} target="_blank" rel="noopener noreferrer" class="text-blue-700 break-all">{site}</a></dd></>) : null}
            {blog ? (<><dt>Blog</dt><dd><a href={blog} target="_blank" rel="noopener noreferrer" class="text-blue-700 break-all">{blog}</a></dd></>) : null}
          </dl>
          <a href={`/discussions?target_type=profile&target_id=${p.id}&subject=${encodeURIComponent('Contact : ' + p.full_name)}`} class="btn-ghost-sm w-full">
            <i class="fas fa-comments mr-2"></i>Contacter
          </a>
        </aside>
      </section>

      <SharedClaimReportModals />
      <script defer src="/static/pages/eglise-detail.js?v=20261230"></script>
    </>
  )
}

export function EventDetailPage({
  event: ev,
  occupancy,
}: {
  event: EventItem
  occupancy: { headcount: number; reserved_seats: number; remaining: number | null; occurrence_date: string }
}) {
  const site = normalizeHttpUrl(ev.website)
  const cap = ev.capacity != null ? Number(ev.capacity) : null
  const committed = occupancy.headcount + occupancy.reserved_seats
  const pct = cap && cap > 0 ? Math.min(100, Math.round((committed * 100) / cap)) : null

  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb" aria-label="Fil d'Ariane">
            <a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <a href="/infos">Infos</a> <i class="fas fa-chevron-right"></i> <span>{ev.title}</span>
          </nav>
          <h1 class="page-title"><i class="fas fa-calendar-days mr-3"></i>{ev.title}</h1>
          <p class="page-subtitle">{[ev.event_type, ev.start_date, ev.location_name, ev.city, ev.country].filter(Boolean).join(' · ')}</p>
        </div>
      </section>

      <section class="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 grid lg:grid-cols-3 gap-7">
        <div class="lg:col-span-2 space-y-6">
          <div class="detail-card space-y-4">
            <h2 class="detail-title">À propos de l'événement</h2>
            <p class="text-slate-600 leading-relaxed whitespace-pre-line">{ev.description || 'Aucune description détaillée renseignée.'}</p>
          </div>

          <div class="detail-card space-y-4">
            <div class="flex items-center justify-between flex-wrap gap-2">
              <h2 class="detail-title mb-0"><i class="fas fa-users mr-2 text-blue-700"></i>Capacité &amp; Inscriptions</h2>
              {cap ? <span class="tag tag-amber">{cap} places</span> : null}
            </div>
            {pct != null ? (
              <div>
                <div class="flex justify-between text-xs text-slate-600 mb-1">
                  <span>Inscrits / présents : <strong>{committed}</strong> / {cap}</span>
                  <span><strong>{occupancy.remaining}</strong> place(s) disponible(s)</span>
                </div>
                <div class="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                  <div class="h-full bg-emerald-500" style={{ width: `${pct}%` }}></div>
                </div>
              </div>
            ) : (
              <p class="text-sm text-slate-500">Entrée libre (aucune limite de capacité renseignée).</p>
            )}
            {ev.rsvp_enabled !== 0 ? (
              <button
                type="button"
                class="btn-primary-sm"
                data-reserve-open
                data-target-type="event"
                data-target-id={ev.id}
                data-target-label={ev.title}
                data-occurrence-date={occupancy.occurrence_date}
              >
                <i class="fas fa-ticket mr-2"></i>Réserver ma place
              </button>
            ) : null}
          </div>
        </div>

        <aside class="detail-card space-y-4 self-start">
          <h2 class="detail-title">Détails pratiques</h2>
          <dl class="detail-list">
            <dt>Début</dt><dd>{ev.start_date}</dd>
            {ev.end_date ? (<><dt>Fin</dt><dd>{ev.end_date}</dd></>) : null}
            {ev.location_name ? (<><dt>Lieu</dt><dd>{ev.location_name}</dd></>) : null}
            {ev.address ? (<><dt>Adresse</dt><dd>{ev.address}</dd></>) : null}
            {ev.city ? (<><dt>Ville</dt><dd>{ev.city}</dd></>) : null}
            {ev.organizer ? (<><dt>Organisateur</dt><dd>{ev.organizer}</dd></>) : null}
            {site ? (<><dt>Site</dt><dd><a href={site} target="_blank" rel="noopener noreferrer" class="text-blue-700 break-all">{site}</a></dd></>) : null}
          </dl>
          <a href="/infos" class="btn-ghost-sm w-full"><i class="fas fa-arrow-left mr-2"></i>Retour aux infos</a>
        </aside>
      </section>

      <div id="modal-reserve" class="modal hidden" role="dialog" aria-modal="true" aria-labelledby="modal-reserve-title">
        <div class="modal-box">
          <h3 id="modal-reserve-title" class="text-xl font-bold mb-1"><i class="fas fa-ticket text-blue-700 mr-2"></i>Réserver une place</h3>
          <p class="text-sm text-slate-500 mb-4" id="reserve-target-label"></p>
          <form id="form-reserve" class="space-y-3">
            <input type="hidden" id="reserve-target-type" />
            <input type="hidden" id="reserve-target-id" />
            <div><label class="filter-label" for="reserve-date">Date *</label><input id="reserve-date" type="date" class="filter-input" required /></div>
            <div><label class="filter-label" for="reserve-name">Nom complet *</label><input id="reserve-name" class="filter-input" required /></div>
            <div class="grid sm:grid-cols-2 gap-3">
              <div><label class="filter-label" for="reserve-contact">Téléphone ou email *</label><input id="reserve-contact" class="filter-input" required /></div>
              <div><label class="filter-label" for="reserve-seats">Places *</label><input id="reserve-seats" type="number" min="1" max="20" value="1" class="filter-input" required /></div>
            </div>
            <p id="reserve-msg" class="text-sm hidden" role="status"></p>
            <div class="flex gap-3 pt-1">
              <button type="submit" class="btn-primary-sm flex-1">Confirmer</button>
              <button type="button" class="btn-ghost-sm" data-modal-close>Fermer</button>
            </div>
          </form>
        </div>
      </div>
      <script defer src="/static/pages/eglise-detail.js"></script>
    </>
  )
}

export function NewsDetailPage({ item }: { item: NewsItem }) {
  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb"><a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <a href="/infos#nouvelles">Nouvelles</a> <i class="fas fa-chevron-right"></i> <span>Article</span></nav>
          <h1 class="page-title">{item.title}</h1>
          <p class="page-subtitle">{[item.source ? `Source : ${item.source}` : null, String(item.created_at).slice(0, 10)].filter(Boolean).join(' · ')}</p>
        </div>
      </section>
      <section class="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <article class="detail-card space-y-5">
          {item.excerpt ? <p class="text-lg font-medium text-slate-700 leading-relaxed">{item.excerpt}</p> : null}
          <div class="text-slate-700 leading-relaxed whitespace-pre-line">{item.body || item.excerpt || ''}</div>
          <a href="/infos#nouvelles" class="btn-ghost-sm"><i class="fas fa-arrow-left mr-2"></i>Toutes les nouvelles</a>
        </article>
      </section>
    </>
  )
}

export function JobDetailPage({ job }: { job: JobItem }) {
  const applyUrl = normalizeHttpUrl(job.apply_url)
  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb"><a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <a href="/infos#emplois">Emplois</a> <i class="fas fa-chevron-right"></i> <span>Offre</span></nav>
          <h1 class="page-title">{job.title}</h1>
          <p class="page-subtitle">{[job.organization, job.city, job.country, job.contract_type].filter(Boolean).join(' · ')}</p>
        </div>
      </section>
      <section class="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <article class="detail-card space-y-5">
          {job.deadline ? <p class="tag tag-amber inline-block">Date limite : {job.deadline}</p> : null}
          <div class="text-slate-700 leading-relaxed whitespace-pre-line">{job.description || 'Voir les modalités de candidature ci-dessous.'}</div>
          <div class="flex flex-wrap gap-3 pt-2">
            {job.apply_email ? <a href={`mailto:${job.apply_email}`} class="btn-primary-sm"><i class="fas fa-envelope mr-2"></i>Postuler par email</a> : null}
            {applyUrl ? <a href={applyUrl} target="_blank" rel="noopener noreferrer" class="btn-near"><i class="fas fa-arrow-up-right-from-square mr-2"></i>Postuler en ligne</a> : null}
            <a href="/infos#emplois" class="btn-ghost-sm">Retour aux offres</a>
          </div>
        </article>
      </section>
    </>
  )
}

export function PublicationDetailPage({ pub }: { pub: PublicationItem }) {
  const link = normalizeHttpUrl(pub.link)
  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb"><a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <a href="/infos#publications">Publications</a> <i class="fas fa-chevron-right"></i> <span>Ouvrage</span></nav>
          <h1 class="page-title">{pub.title}</h1>
          <p class="page-subtitle">{[pub.author, pub.published_date].filter(Boolean).join(' · ')}</p>
        </div>
      </section>
      <section class="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <article class="detail-card space-y-5">
          <p class="text-slate-700 leading-relaxed whitespace-pre-line">{pub.description || ''}</p>
          <div class="flex flex-wrap gap-3">
            {link ? <a href={link} target="_blank" rel="noopener noreferrer" class="btn-primary-sm"><i class="fas fa-book-open mr-2"></i>Consulter l'ouvrage</a> : null}
            <a href="/infos#publications" class="btn-ghost-sm">Toutes les publications</a>
          </div>
        </article>
      </section>
    </>
  )
}

export function MediaDetailPage({ item }: { item: MediaItem }) {
  const mediaUrl = normalizeHttpUrl(item.media_url) || (item.media_url?.startsWith('/') ? item.media_url : null)
  const thumbUrl = normalizeHttpUrl(item.thumbnail_url) || (item.thumbnail_url?.startsWith('/') ? item.thumbnail_url : null)

  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb"><a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <a href="/medias">Médias</a> <i class="fas fa-chevron-right"></i> <span>{item.title}</span></nav>
          <h1 class="page-title">{item.title}</h1>
          <p class="page-subtitle">{[item.speaker_name, item.scripture_ref, item.language, item.duration_label].filter(Boolean).join(' · ')}</p>
        </div>
      </section>
      <section class="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <article class="detail-card space-y-5">
          {item.type === 'video' && mediaUrl ? (
            <div class="rounded-xl overflow-hidden bg-black">
              <video controls preload="metadata" poster={thumbUrl || undefined} class="w-full max-h-[480px]">
                <source src={mediaUrl} />
              </video>
            </div>
          ) : null}
          {item.type === 'music' && mediaUrl ? (
            <div class="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <audio controls preload="metadata" class="w-full">
                <source src={mediaUrl} />
              </audio>
            </div>
          ) : null}
          {item.type === 'image' && (mediaUrl || thumbUrl) ? (
            <img src={mediaUrl || thumbUrl || ''} alt={item.title} class="w-full rounded-xl border border-slate-200" />
          ) : null}
          {item.description ? <p class="text-slate-700 leading-relaxed">{item.description}</p> : null}
          {item.body ? <div class="text-slate-700 leading-relaxed whitespace-pre-line border-t border-slate-100 pt-4">{item.body}</div> : null}
          {mediaUrl ? (
            <a href={mediaUrl} target="_blank" rel="noopener noreferrer" class="btn-primary-sm"><i class="fas fa-arrow-up-right-from-square mr-2"></i>Ouvrir la source média</a>
          ) : null}
        </article>
      </section>
    </>
  )
}

export function OfflinePage() {
  return (
    <section class="max-w-xl mx-auto px-4 sm:px-6 py-16 text-center space-y-5">
      <div class="w-16 h-16 mx-auto rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-2xl">
        <i class="fas fa-wifi"></i>
      </div>
      <h1 class="text-2xl font-extrabold text-slate-900">Vous êtes actuellement hors ligne</h1>
      <p class="text-slate-600 text-sm leading-relaxed">
        Les églises déjà synchronisées et la collecte de fiches restent accessibles sans internet. Vos saisies seront envoyées automatiquement dès le retour de la connexion.
      </p>
      <div class="flex flex-wrap gap-3 justify-center">
        <a href="/eglises" class="btn-primary-sm"><i class="fas fa-church mr-2"></i>Annuaire églises</a>
        <a href="/collecte" class="btn-near"><i class="fas fa-circle-plus mr-2"></i>Collecter hors ligne</a>
        <a href="/" class="btn-ghost-sm">Accueil</a>
      </div>
    </section>
  )
}

function SharedClaimReportModals() {
  return (
    <>
      <div id="modal-report" class="modal hidden" role="dialog" aria-modal="true" aria-labelledby="modal-report-title">
        <div class="modal-box">
          <h3 id="modal-report-title" class="text-xl font-bold mb-1"><i class="fas fa-flag text-red-500 mr-2"></i>Signaler une erreur</h3>
          <p class="text-sm text-slate-500 mb-4" id="report-entity-label"></p>
          <form id="form-report" class="space-y-3">
            <input type="hidden" id="report-entity-type" />
            <input type="hidden" id="report-entity-id" />
            <div>
              <label class="filter-label" for="report-reason">Motif *</label>
              <select id="report-reason" class="filter-input" required>
                <option value="">Choisir…</option>
                <option value="Information erronée">Information erronée</option>
                <option value="Structure fermée / inexistante">Structure fermée / inexistante</option>
                <option value="Doublon">Doublon</option>
                <option value="Autre">Autre</option>
              </select>
            </div>
            <div><label class="filter-label" for="report-details">Détails</label><textarea id="report-details" class="filter-input" rows={3}></textarea></div>
            <div><label class="filter-label" for="report-email">Email (facultatif)</label><input id="report-email" type="email" class="filter-input" /></div>
            <p id="report-msg" class="text-sm hidden" role="status"></p>
            <div class="flex gap-3 pt-1">
              <button type="submit" class="btn-primary-sm flex-1">Envoyer</button>
              <button type="button" class="btn-ghost-sm" data-modal-close>Annuler</button>
            </div>
          </form>
        </div>
      </div>

      <div id="modal-claim" class="modal hidden" role="dialog" aria-modal="true" aria-labelledby="modal-claim-title">
        <div class="modal-box">
          <h3 id="modal-claim-title" class="text-xl font-bold mb-1"><i class="fas fa-building-circle-check text-blue-600 mr-2"></i>Revendiquer cette fiche</h3>
          <p class="text-sm text-slate-500 mb-4">Responsable de <strong id="claim-entity-label"></strong> ? Laissez vos coordonnées.</p>
          <form id="form-claim" class="space-y-3">
            <input type="hidden" id="claim-entity-type" />
            <input type="hidden" id="claim-entity-id" />
            <div class="grid sm:grid-cols-2 gap-3">
              <div><label class="filter-label" for="claim-name">Votre nom *</label><input id="claim-name" class="filter-input" required /></div>
              <div><label class="filter-label" for="claim-role">Rôle</label><input id="claim-role" class="filter-input" /></div>
            </div>
            <div class="grid sm:grid-cols-2 gap-3">
              <div><label class="filter-label" for="claim-email">Email *</label><input id="claim-email" type="email" class="filter-input" required /></div>
              <div><label class="filter-label" for="claim-phone">Téléphone</label><input id="claim-phone" type="tel" class="filter-input" /></div>
            </div>
            <div><label class="filter-label" for="claim-message">Message</label><textarea id="claim-message" class="filter-input" rows={3}></textarea></div>
            <p id="claim-msg" class="text-sm hidden" role="status"></p>
            <div class="flex gap-3 pt-1">
              <button type="submit" class="btn-primary-sm flex-1">Envoyer</button>
              <button type="button" class="btn-ghost-sm" data-modal-close>Annuler</button>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}
