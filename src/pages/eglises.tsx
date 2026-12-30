// Page "Trouver une église" — UX mobile avec chips rapides, tiroir de filtres dépliable et carte Leaflet locale
export function EglisesPage() {
  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb" aria-label="Fil d'Ariane">
            <a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <span>Églises</span>
          </nav>
          <h1 class="page-title"><i class="fas fa-church mr-3"></i>Trouver une église</h1>
          <p class="page-subtitle">
            Recherchez par nom, pasteur, région, ville, quartier ou autour de votre position — consultable même hors ligne.
          </p>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {/* Barre recherche compacte + chips inspirées des meilleurs annuaires mobiles */}
        <div class="filter-panel mb-5">
          <div class="flex gap-2 mb-3">
            <input
              id="filter-q"
              type="search"
              class="filter-input flex-1"
              placeholder="Nom d'église, pasteur, quartier, ville…"
              aria-label="Rechercher une église"
            />
            <button id="btn-filter" class="btn-primary-sm px-4 flex-shrink-0" aria-label="Rechercher">
              <i class="fas fa-search sm:mr-2"></i><span class="hidden sm:inline">Rechercher</span>
            </button>
          </div>

          <div class="chip-bar">
            <button type="button" id="btn-nearby" class="filter-chip">
              <i class="fas fa-location-crosshairs text-teal-600"></i>Autour de moi
            </button>
            <button type="button" id="chip-verified" class="filter-chip">
              <i class="fas fa-circle-check text-emerald-600"></i>Vérifiées
            </button>
            <button type="button" id="chip-capacity" class="filter-chip">
              <i class="fas fa-users text-amber-600"></i>Avec capacité
            </button>
            <button type="button" id="btn-toggle-filters" class="filter-chip" aria-expanded="false" aria-controls="advanced-filters">
              <i class="fas fa-sliders text-blue-700"></i>Filtres
            </button>
            <button type="button" id="btn-reset" class="filter-chip">
              <i class="fas fa-rotate-left"></i>Réinitialiser
            </button>
          </div>

          {/* Tiroir filtres détaillés (ouvert sur desktop, dépliable sur mobile) */}
          <div id="advanced-filters" class="hidden lg:block mt-4 pt-4 border-t border-slate-100">
            <div class="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label for="filter-country" class="filter-label">Pays</label>
                <select id="filter-country" class="filter-input"><option value="">Tous les pays</option></select>
              </div>
              <div>
                <label for="filter-region" class="filter-label">Région</label>
                <select id="filter-region" class="filter-input"><option value="">Toutes les régions</option></select>
              </div>
              <div>
                <label for="filter-city" class="filter-label">Ville</label>
                <select id="filter-city" class="filter-input"><option value="">Toutes les villes</option></select>
              </div>
              <div>
                <label for="filter-district" class="filter-label">Quartier</label>
                <select id="filter-district" class="filter-input"><option value="">Tous les quartiers</option></select>
              </div>
              <div>
                <label for="filter-denomination" class="filter-label">Confession</label>
                <select id="filter-denomination" class="filter-input"><option value="">Toutes les confessions</option></select>
              </div>
              <div>
                <label for="filter-status" class="filter-label">Vérification</label>
                <select id="filter-status" class="filter-input">
                  <option value="">Tous les statuts</option>
                  <option value="verifiee">Vérifiées</option>
                  <option value="a_verifier">À vérifier</option>
                  <option value="signalee">Signalées</option>
                </select>
              </div>
              <div class="sm:col-span-2">
                <label for="filter-pastor" class="filter-label">Nom du pasteur / responsable</label>
                <input id="filter-pastor" type="search" class="filter-input" placeholder="Ex. Pasteur…" />
              </div>
            </div>
          </div>

          <p id="geo-status" class="text-sm text-slate-500 mt-3 hidden" role="status"></p>
        </div>

        {/* Résultats : compteur + bascule Liste / Carte */}
        <div class="flex items-center justify-between mb-4 flex-wrap gap-3">
          <p id="results-count" class="text-sm text-slate-600 font-medium"></p>
          <div class="flex gap-2">
            <button id="view-list" class="admin-tab active"><i class="fas fa-list mr-1.5"></i>Liste</button>
            <button id="view-map" class="admin-tab"><i class="fas fa-map-location-dot mr-1.5"></i>Carte</button>
          </div>
        </div>

        <div id="churches-grid" class="grid-cards">
          <div class="loading-state"><i class="fas fa-circle-notch fa-spin mr-2"></i>Chargement des églises…</div>
        </div>
        <div id="churches-map" class="hidden rounded-2xl overflow-hidden border border-slate-200" style={{ height: '58vh', minHeight: '320px', maxHeight: '540px' }}></div>
        <div id="pagination" class="flex justify-center gap-2 mt-8 flex-wrap"></div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 pb-10">
        <div class="bg-blue-50 border border-blue-200 rounded-xl px-5 py-4 text-sm text-blue-900 flex gap-3">
          <i class="fas fa-shield-halved mt-0.5 flex-shrink-0"></i>
          <p>
            Christici n'affiche que des fiches d'églises réelles issues de sources publiques vérifiables (OpenStreetMap, licence ODbL) ou collectées par leurs responsables.{' '}
            <a href="/collecte" class="font-semibold underline underline-offset-2">Ajouter ou compléter une église</a>.
          </p>
        </div>
      </section>

      <link rel="stylesheet" href="/static/vendor/leaflet/leaflet.css" />
      <script defer src="/static/vendor/leaflet/leaflet.js"></script>
      <script defer src="/static/pages/eglises.js?v=20261230"></script>
    </>
  )
}
