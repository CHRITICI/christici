// Fiche détaillée d'une église — statut, provenance, capacité d'accueil, créneaux & réservation, carte locale
import type { Church, ServiceSlot } from '../types'
import { dayLabelFr, nextOccurrenceDate, normalizeHttpUrl } from '../lib/helpers'

interface SlotWithOccupancy extends ServiceSlot {
  effective_capacity: number | null
  occurrence_date: string
  headcount: number
  reserved_seats: number
  remaining: number | null
}

interface Props {
  church: Church
  slots?: SlotWithOccupancy[]
}

function statusInfo(status?: string): { label: string; cls: string; icon: string; note: string } {
  switch (status) {
    case 'verifiee':
      return {
        label: 'Fiche vérifiée',
        cls: 'bg-green-50 text-green-800 border-green-200',
        icon: 'fa-circle-check',
        note: "Cette fiche a été vérifiée par l'équipe Christici ou revendiquée par son responsable.",
      }
    case 'signalee':
      return {
        label: 'Fiche signalée',
        cls: 'bg-red-50 text-red-800 border-red-200',
        icon: 'fa-flag',
        note: "Cette fiche a fait l'objet d'un signalement et est en cours de réexamen.",
      }
    default:
      return {
        label: 'À vérifier',
        cls: 'bg-amber-50 text-amber-800 border-amber-200',
        icon: 'fa-hourglass-half',
        note: "Fiche issue d'une source publique, en attente de vérification par la communauté ou le responsable.",
      }
  }
}

function osmUrl(sourceRef?: string | null): string | null {
  if (!sourceRef) return null
  const [type, id] = sourceRef.split('/')
  if (!type || !id || !['node', 'way', 'relation'].includes(type)) return null
  return `https://www.openstreetmap.org/${type}/${id}`
}

export function EgliseDetailPage({ church: ch, slots = [] }: Props) {
  const st = statusInfo(ch.status)
  const srcUrl = ch.source === 'OpenStreetMap' ? osmUrl(ch.source_ref) : null
  const hasCoords = ch.latitude != null && ch.longitude != null
  const siteUrl = normalizeHttpUrl(ch.website)
  const blogUrl = normalizeHttpUrl(ch.blog_url)
  const imgUrl = normalizeHttpUrl(ch.image_url) || (ch.image_url?.startsWith('/') ? ch.image_url : null)

  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb" aria-label="Fil d'Ariane">
            <a href="/">Accueil</a> <i class="fas fa-chevron-right"></i>{' '}
            <a href="/eglises">Églises</a> <i class="fas fa-chevron-right"></i> <span>{ch.name}</span>
          </nav>
          <h1 class="page-title"><i class="fas fa-church mr-3"></i>{ch.name}</h1>
          <p class="page-subtitle">
            {[ch.denomination, ch.district, ch.city, ch.region, ch.country].filter(Boolean).join(' · ')}
          </p>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Bandeau statut de vérification */}
        <div class={`border rounded-xl px-5 py-4 mb-7 flex flex-wrap items-center gap-3 ${st.cls}`}>
          <i class={`fas ${st.icon} text-lg`}></i>
          <div class="min-w-0">
            <p class="font-bold">{st.label}</p>
            <p class="text-sm opacity-90">{st.note}</p>
          </div>
          {ch.verified_at ? (
            <span class="ml-auto text-xs">Vérifiée le {String(ch.verified_at).slice(0, 10)}</span>
          ) : null}
        </div>

        <div class="grid lg:grid-cols-3 gap-7">
          {/* Colonne principale */}
          <div class="lg:col-span-2 space-y-7">
            {imgUrl ? (
              <div class="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                <img src={imgUrl} alt={ch.name} class="w-full max-h-80 object-cover" />
              </div>
            ) : null}

            {ch.description ? (
              <div class="detail-card">
                <h2 class="detail-title"><i class="fas fa-circle-info mr-2"></i>Présentation</h2>
                <p class="text-slate-600 leading-relaxed">{ch.description}</p>
              </div>
            ) : null}

            {/* Capacité d'accueil & Créneaux de culte */}
            <div class="detail-card">
              <div class="flex items-center justify-between flex-wrap gap-2 mb-4">
                <h2 class="detail-title mb-0"><i class="fas fa-users mr-2 text-blue-700"></i>Capacité d'accueil &amp; Cultes</h2>
                {ch.capacity ? (
                  <span class="tag tag-amber text-sm"><i class="fas fa-chair mr-1"></i>{ch.capacity} places assises</span>
                ) : null}
              </div>

              {slots.length > 0 ? (
                <div class="space-y-3">
                  {slots.map((s) => {
                    const cap = s.effective_capacity
                    const committed = s.headcount + s.reserved_seats
                    const pct = cap && cap > 0 ? Math.min(100, Math.round((committed * 100) / cap)) : null
                    const barColor = pct != null && pct >= 95 ? 'bg-red-500' : pct != null && pct >= 75 ? 'bg-amber-500' : 'bg-emerald-500'
                    return (
                      <div class="border border-slate-200 rounded-xl p-4 bg-slate-50/70">
                        <div class="flex items-start justify-between gap-3 flex-wrap">
                          <div>
                            <p class="font-bold text-slate-900">
                              {s.label} · {dayLabelFr(s.day_of_week)} à {s.start_time}
                              {s.end_time ? ` – ${s.end_time}` : ''}
                            </p>
                            <p class="text-xs text-slate-500 mt-0.5">
                              Prochain culte : {s.occurrence_date || nextOccurrenceDate(s.day_of_week)}
                              {s.language ? ` · Langue : ${s.language}` : ''}
                            </p>
                          </div>
                          {s.rsvp_enabled ? (
                            <button
                              type="button"
                              class="btn-primary-sm text-sm"
                              data-reserve-open
                              data-target-type="service_slot"
                              data-target-id={s.id}
                              data-target-label={`${ch.name} — ${s.label}`}
                              data-occurrence-date={s.occurrence_date}
                            >
                              <i class="fas fa-ticket mr-2"></i>Réserver une place
                            </button>
                          ) : null}
                        </div>
                        {cap != null ? (
                          <div class="mt-3">
                            <div class="flex justify-between text-xs text-slate-600 mb-1">
                              <span>Occupation : <strong>{committed}</strong> / {cap} places</span>
                              <span><strong>{s.remaining}</strong> restante(s)</span>
                            </div>
                            <div class="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                              <div class={`h-full ${barColor}`} style={{ width: `${pct}%` }}></div>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div class="text-sm text-slate-600 space-y-2">
                  {ch.service_times ? <p><strong>Horaires connus :</strong> {ch.service_times}</p> : null}
                  <p class="text-slate-500">
                    {ch.capacity
                      ? `Capacité déclarée : ${ch.capacity} places. Les créneaux détaillés peuvent être configurés par le responsable.`
                      : "Aucune capacité d'accueil vérifiée n'est encore renseignée pour cette église (aucun chiffre fictif affiché)."}
                  </p>
                </div>
              )}
            </div>

            {/* Carte locale Leaflet + lien Android Maps / GPS */}
            {hasCoords ? (
              <div class="detail-card">
                <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
                  <h2 class="detail-title mb-0"><i class="fas fa-map-location-dot mr-2"></i>Localisation</h2>
                  <a
                    href={`geo:${ch.latitude},${ch.longitude}?q=${ch.latitude},${ch.longitude}(${encodeURIComponent(ch.name)})`}
                    class="btn-near text-sm"
                  >
                    <i class="fas fa-diamond-turn-right mr-2"></i>Itinéraire GPS
                  </a>
                </div>
                <div
                  id="church-detail-map"
                  data-lat={ch.latitude}
                  data-lng={ch.longitude}
                  data-name={ch.name}
                  class="rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
                  style={{ height: '280px' }}
                ></div>
                <p class="text-xs text-slate-500 mt-2">
                  Coordonnées GPS : {ch.latitude}, {ch.longitude} · Carte ©{' '}
                  <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" class="underline">
                    OpenStreetMap contributors
                  </a>
                </p>
              </div>
            ) : null}

            {/* Provenance de la donnée */}
            <div class="detail-card">
              <h2 class="detail-title"><i class="fas fa-database mr-2"></i>Source de cette fiche</h2>
              {ch.source ? (
                <div class="text-sm text-slate-600 space-y-1">
                  <p>
                    <span class="font-semibold">Source :</span> {ch.source}
                    {srcUrl ? (
                      <>
                        {' '}—{' '}
                        <a href={srcUrl} target="_blank" rel="noopener noreferrer" class="text-blue-700 underline underline-offset-2">
                          voir la donnée originale <i class="fas fa-arrow-up-right-from-square text-xs"></i>
                        </a>
                      </>
                    ) : null}
                  </p>
                  {ch.source === 'OpenStreetMap' ? (
                    <p class="text-slate-500">
                      Donnée cartographique publique sous licence{' '}
                      <a href="https://opendatacommons.org/licenses/odbl/" target="_blank" rel="noopener noreferrer" class="underline">
                        ODbL
                      </a>{' '}
                      — © OpenStreetMap contributors.
                    </p>
                  ) : null}
                </div>
              ) : (
                <p class="text-sm text-slate-600">
                  Fiche enregistrée par Christici{ch.claimed_by ? ' et gérée par son responsable' : ''}.
                </p>
              )}
            </div>

            {/* Actions communautaires */}
            <div class="detail-card">
              <h2 class="detail-title"><i class="fas fa-hands-helping mr-2"></i>Contribuer</h2>
              <div class="grid sm:grid-cols-2 gap-4">
                <div class="border border-slate-200 rounded-xl p-4">
                  <h3 class="font-bold text-slate-900 mb-1"><i class="fas fa-building-circle-check mr-2 text-blue-600"></i>C'est votre église ?</h3>
                  <p class="text-sm text-slate-500 mb-3">
                    Revendiquez cette fiche pour gérer les horaires, la capacité d'accueil et le compteur d'entrées.
                  </p>
                  <button class="btn-primary-sm w-full" data-claim-open data-entity-type="church" data-entity-id={ch.id} data-entity-name={ch.name}>
                    <i class="fas fa-hand-pointer mr-2"></i>Revendiquer cette fiche
                  </button>
                </div>
                <div class="border border-slate-200 rounded-xl p-4">
                  <h3 class="font-bold text-slate-900 mb-1"><i class="fas fa-flag mr-2 text-red-500"></i>Une erreur ?</h3>
                  <p class="text-sm text-slate-500 mb-3">
                    Adresse erronée, église fermée, doublon… Signalez-le même hors connexion.
                  </p>
                  <button class="btn-ghost-sm w-full" data-report-open data-entity-type="church" data-entity-id={ch.id} data-entity-name={ch.name}>
                    <i class="fas fa-flag mr-2"></i>Signaler une erreur
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Colonne latérale */}
          <aside class="space-y-6">
            <div class="detail-card">
              <h2 class="detail-title"><i class="fas fa-address-card mr-2"></i>Informations</h2>
              <dl class="detail-list">
                {ch.denomination ? (<><dt>Confession</dt><dd>{ch.denomination}</dd></>) : null}
                {ch.pastor_name ? (<><dt>Pasteur</dt><dd>{ch.pastor_title ? `${ch.pastor_title} ` : ''}{ch.pastor_name}</dd></>) : null}
                {ch.pastor_phone ? (<><dt>Tél. pasteur</dt><dd><a href={`tel:${ch.pastor_phone}`} class="text-blue-700">{ch.pastor_phone}</a></dd></>) : null}
                {ch.address ? (<><dt>Adresse</dt><dd>{ch.address}</dd></>) : null}
                {[ch.district, ch.city, ch.region].filter(Boolean).length ? (
                  <><dt>Localité</dt><dd>{[ch.district, ch.city, ch.region].filter(Boolean).join(' · ')}</dd></>
                ) : null}
                <dt>Pays</dt><dd>{ch.country}</dd>
                {ch.phone ? (<><dt>Téléphone</dt><dd><a href={`tel:${ch.phone}`} class="text-blue-700">{ch.phone}</a></dd></>) : null}
                {ch.email ? (<><dt>Email</dt><dd><a href={`mailto:${ch.email}`} class="text-blue-700 break-all">{ch.email}</a></dd></>) : null}
                {siteUrl ? (
                  <><dt>Site web</dt><dd><a href={siteUrl} target="_blank" rel="noopener noreferrer" class="text-blue-700 break-all">{siteUrl}</a></dd></>
                ) : null}
                {blogUrl ? (
                  <><dt>Blog</dt><dd><a href={blogUrl} target="_blank" rel="noopener noreferrer" class="text-blue-700 break-all">{blogUrl}</a></dd></>
                ) : null}
                {ch.service_times ? (<><dt>Horaires</dt><dd>{ch.service_times}</dd></>) : null}
                {ch.capacity ? (<><dt>Capacité</dt><dd>{ch.capacity} places</dd></>) : null}
              </dl>
              <div class="mt-4 pt-4 border-t border-slate-100 flex flex-col gap-2">
                <a href={`/discussions?target_type=church&target_id=${ch.id}&subject=${encodeURIComponent('Question à ' + ch.name)}`} class="btn-ghost-sm w-full">
                  <i class="fas fa-comments mr-2"></i>Écrire à l'église
                </a>
                <a href="/eglises" class="btn-ghost-sm w-full"><i class="fas fa-arrow-left mr-2"></i>Retour à l'annuaire</a>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Modale réservation de place */}
      <div id="modal-reserve" class="modal hidden" role="dialog" aria-modal="true" aria-labelledby="modal-reserve-title">
        <div class="modal-box">
          <h3 id="modal-reserve-title" class="text-xl font-bold mb-1"><i class="fas fa-ticket text-blue-700 mr-2"></i>Réserver une place</h3>
          <p class="text-sm text-slate-500 mb-4" id="reserve-target-label"></p>
          <form id="form-reserve" class="space-y-3">
            <input type="hidden" id="reserve-target-type" />
            <input type="hidden" id="reserve-target-id" />
            <div>
              <label class="filter-label" for="reserve-date">Date *</label>
              <input id="reserve-date" type="date" class="filter-input" required />
            </div>
            <div>
              <label class="filter-label" for="reserve-name">Nom complet *</label>
              <input id="reserve-name" class="filter-input" required placeholder="Votre nom" />
            </div>
            <div class="grid sm:grid-cols-2 gap-3">
              <div>
                <label class="filter-label" for="reserve-contact">Téléphone ou email *</label>
                <input id="reserve-contact" class="filter-input" required placeholder="+228 …" />
              </div>
              <div>
                <label class="filter-label" for="reserve-seats">Places *</label>
                <input id="reserve-seats" type="number" min="1" max="20" value="1" class="filter-input" required />
              </div>
            </div>
            <p id="reserve-msg" class="text-sm hidden" role="status"></p>
            <div class="flex gap-3 pt-1">
              <button type="submit" class="btn-primary-sm flex-1"><i class="fas fa-check mr-2"></i>Confirmer la place</button>
              <button type="button" class="btn-ghost-sm" data-modal-close>Fermer</button>
            </div>
          </form>
        </div>
      </div>

      {/* Modale signalement */}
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
                <option value="Église fermée / inexistante">Église fermée / inexistante</option>
                <option value="Doublon">Doublon (fiche en double)</option>
                <option value="Contenu inapproprié">Contenu inapproprié</option>
                <option value="Autre">Autre</option>
              </select>
            </div>
            <div>
              <label class="filter-label" for="report-details">Détails</label>
              <textarea id="report-details" class="filter-input" rows={3} placeholder="Précisez l'erreur ou la bonne information…"></textarea>
            </div>
            <div>
              <label class="filter-label" for="report-email">Votre email (facultatif)</label>
              <input id="report-email" type="email" class="filter-input" placeholder="vous@exemple.com" />
            </div>
            <p id="report-msg" class="text-sm hidden" role="status"></p>
            <div class="flex gap-3 pt-1">
              <button type="submit" class="btn-primary-sm flex-1"><i class="fas fa-paper-plane mr-2"></i>Envoyer le signalement</button>
              <button type="button" class="btn-ghost-sm" data-modal-close>Annuler</button>
            </div>
          </form>
        </div>
      </div>

      {/* Modale revendication */}
      <div id="modal-claim" class="modal hidden" role="dialog" aria-modal="true" aria-labelledby="modal-claim-title">
        <div class="modal-box">
          <h3 id="modal-claim-title" class="text-xl font-bold mb-1"><i class="fas fa-building-circle-check text-blue-600 mr-2"></i>Revendiquer cette fiche</h3>
          <p class="text-sm text-slate-500 mb-4">
            Vous êtes responsable de <strong id="claim-entity-label"></strong> ? Laissez vos coordonnées :
            notre équipe vous contactera avant de vous donner la main sur la fiche.
          </p>
          <form id="form-claim" class="space-y-3">
            <input type="hidden" id="claim-entity-type" />
            <input type="hidden" id="claim-entity-id" />
            <div class="grid sm:grid-cols-2 gap-3">
              <div>
                <label class="filter-label" for="claim-name">Votre nom *</label>
                <input id="claim-name" class="filter-input" required placeholder="Nom et prénom" />
              </div>
              <div>
                <label class="filter-label" for="claim-role">Votre rôle</label>
                <input id="claim-role" class="filter-input" placeholder="Pasteur, secrétaire…" />
              </div>
            </div>
            <div class="grid sm:grid-cols-2 gap-3">
              <div>
                <label class="filter-label" for="claim-email">Email *</label>
                <input id="claim-email" type="email" class="filter-input" required placeholder="vous@eglise.org" />
              </div>
              <div>
                <label class="filter-label" for="claim-phone">Téléphone</label>
                <input id="claim-phone" type="tel" autocomplete="tel" class="filter-input" placeholder="+228 …" />
              </div>
            </div>
            <div>
              <label class="filter-label" for="claim-message">Message</label>
              <textarea id="claim-message" class="filter-input" rows={3} placeholder="Précisez les informations à compléter ou corriger…"></textarea>
            </div>
            <p id="claim-msg" class="text-sm hidden" role="status"></p>
            <div class="flex gap-3 pt-1">
              <button type="submit" class="btn-primary-sm flex-1"><i class="fas fa-paper-plane mr-2"></i>Envoyer la demande</button>
              <button type="button" class="btn-ghost-sm" data-modal-close>Annuler</button>
            </div>
          </form>
        </div>
      </div>

      <link rel="stylesheet" href="/static/vendor/leaflet/leaflet.css" />
      <script defer src="/static/vendor/leaflet/leaflet.js"></script>
      <script defer src="/static/pages/eglise-detail.js?v=20261230"></script>
    </>
  )
}
