// Espace administrateur — modération, CRUD, conversion de collectes, pays, catégories, imports
export function AdminPage() {
  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb" aria-label="Fil d'Ariane">
            <a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <span>Administration</span>
          </nav>
          <h1 class="page-title"><i class="fas fa-gauge-high mr-3"></i>Administration</h1>
          <p class="page-subtitle">
            Modération des fiches, conversion des collectes terrain, signalements, revendications, capacités et contenus.
          </p>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div id="admin-denied" class="detail-card max-w-lg mx-auto text-center hidden">
          <i class="fas fa-lock text-4xl text-slate-300 mb-4"></i>
          <h2 class="text-xl font-extrabold mb-2">Accès réservé</h2>
          <p class="text-slate-500 text-sm mb-5">
            Cet espace est réservé aux administrateurs Christici. Connectez-vous avec un compte administrateur.
          </p>
          <a href="/compte" class="btn-primary-sm"><i class="fas fa-right-to-bracket mr-2"></i>Se connecter</a>
        </div>

        <div id="admin-loading" class="loading-state">
          <i class="fas fa-circle-notch fa-spin mr-2"></i>Vérification des droits d'accès…
        </div>

        <div id="admin-app" class="hidden">
          <div id="admin-stats" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mb-6"></div>

          <div class="flex gap-2 overflow-x-auto pb-2 mb-5" id="admin-tabs">
            <button class="admin-tab active" data-tab="churches"><i class="fas fa-church mr-1"></i>Églises</button>
            <button class="admin-tab" data-tab="directory"><i class="fas fa-building mr-1"></i>Annuaire</button>
            <button class="admin-tab" data-tab="profiles"><i class="fas fa-user-check mr-1"></i>Profils</button>
            <button class="admin-tab" data-tab="events"><i class="fas fa-calendar-days mr-1"></i>Événements</button>
            <button class="admin-tab" data-tab="news"><i class="fas fa-newspaper mr-1"></i>Nouvelles</button>
            <button class="admin-tab" data-tab="jobs"><i class="fas fa-user-tie mr-1"></i>Emplois</button>
            <button class="admin-tab" data-tab="publications"><i class="fas fa-book mr-1"></i>Publications</button>
            <button class="admin-tab" data-tab="media"><i class="fas fa-photo-film mr-1"></i>Médias</button>
            <button class="admin-tab" data-tab="testimonies"><i class="fas fa-hands-praying mr-1"></i>Témoignages</button>
            <button class="admin-tab" data-tab="radios"><i class="fas fa-radio mr-1"></i>Radios</button>
            <button class="admin-tab" data-tab="verses"><i class="fas fa-book-bible mr-1"></i>Versets</button>
            <button class="admin-tab" data-tab="boutique"><i class="fas fa-store mr-1"></i>Boutique</button>
            <button class="admin-tab" data-tab="submissions"><i class="fas fa-inbox mr-1"></i>Collectes <span class="admin-badge admin-badge-pending ml-1" data-count="pending_submissions"></span></button>
            <button class="admin-tab" data-tab="reports"><i class="fas fa-flag mr-1"></i>Signalements <span class="admin-badge admin-badge-pending ml-1" data-count="pending_reports"></span></button>
            <button class="admin-tab" data-tab="claims"><i class="fas fa-hand-pointer mr-1"></i>Revendications <span class="admin-badge admin-badge-pending ml-1" data-count="pending_claims"></span></button>
            <button class="admin-tab" data-tab="contacts"><i class="fas fa-envelope mr-1"></i>Contacts <span class="admin-badge admin-badge-pending ml-1" data-count="pending_contacts"></span></button>
            <button class="admin-tab" data-tab="categories"><i class="fas fa-tags mr-1"></i>Catégories</button>
            <button class="admin-tab" data-tab="countries"><i class="fas fa-globe mr-1"></i>Pays</button>
            <button class="admin-tab" data-tab="imports"><i class="fas fa-file-import mr-1"></i>Imports</button>
            <button class="admin-tab" data-tab="duplicates"><i class="fas fa-clone mr-1"></i>Doublons</button>
            <button class="admin-tab" data-tab="users"><i class="fas fa-users mr-1"></i>Utilisateurs</button>
          </div>

          <div id="admin-toolbar" class="filter-panel mb-5">
            <div class="flex flex-wrap gap-3 items-end">
              <div class="flex-1 min-w-[200px]">
                <label class="filter-label" for="admin-q">Rechercher</label>
                <input id="admin-q" type="search" class="filter-input" placeholder="Nom, ville, pasteur, titre…" />
              </div>
              <div id="admin-status-wrap">
                <label class="filter-label" for="admin-status">Statut</label>
                <select id="admin-status" class="filter-input">
                  <option value="">Tous</option>
                  <option value="a_verifier">À vérifier</option>
                  <option value="verifiee">Vérifiée</option>
                  <option value="signalee">Signalée</option>
                </select>
              </div>
              <div id="admin-published-wrap">
                <label class="filter-label" for="admin-published">Publication</label>
                <select id="admin-published" class="filter-input">
                  <option value="">Toutes</option>
                  <option value="1">Publiées</option>
                  <option value="0">Non publiées</option>
                </select>
              </div>
              <button id="admin-search-btn" class="btn-primary-sm"><i class="fas fa-magnifying-glass mr-2"></i>Rechercher</button>
            </div>
          </div>

          <div id="admin-content"></div>
          <div id="admin-pagination" class="flex justify-center gap-2 mt-6 flex-wrap"></div>
        </div>
      </section>

      <div id="modal-edit" class="modal hidden" role="dialog" aria-modal="true" aria-labelledby="modal-edit-title">
        <div class="modal-box" style={{ maxWidth: '46rem' }}>
          <div class="flex items-center justify-between mb-4">
            <h3 id="modal-edit-title" class="text-xl font-bold">Éditer la fiche</h3>
            <button type="button" class="btn-ghost-sm" data-modal-close><i class="fas fa-xmark"></i></button>
          </div>
          <form id="form-edit" class="space-y-3">
            <div id="edit-fields" class="grid sm:grid-cols-2 gap-3"></div>
            <p id="edit-msg" class="text-sm hidden" role="status"></p>
            <div class="flex gap-3 pt-2">
              <button type="submit" class="btn-primary-sm flex-1"><i class="fas fa-save mr-2"></i>Enregistrer</button>
              <button type="button" class="btn-ghost-sm" data-modal-close>Annuler</button>
            </div>
          </form>
        </div>
      </div>

      <script defer src="/static/pages/admin.js?v=20261230"></script>
    </>
  )
}
