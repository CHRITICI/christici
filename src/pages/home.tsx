// Page d'accueil Christici — optimisée mobile (recherche immédiate + accès rapide collecte & capacité)
export function HomePage() {
  return (
    <>
      {/* ===== Hero ===== */}
      <section id="hero-section" class="relative bg-gradient-to-br from-blue-800 via-blue-700 to-indigo-800 text-white overflow-hidden">
        <div class="hero-pattern" aria-hidden="true"></div>
        <div class="relative max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-14 sm:pt-20 sm:pb-24 text-center">
          <img src="/static/images/logo.png" alt="Christici" class="h-12 sm:h-18 w-auto mx-auto bg-white rounded-2xl px-4 py-2 shadow-xl mb-5 sm:mb-7" />
          <p class="text-amber-300 font-semibold tracking-widest uppercase text-xs sm:text-sm mb-3">
            Le 1<sup>er</sup> site 100% chrétien au Togo
          </p>
          <h1 class="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight mb-4 sm:mb-6">
            Bienvenue sur Christici
          </h1>
          <p class="max-w-2xl mx-auto text-base sm:text-xl text-blue-100 leading-relaxed mb-7 sm:mb-9">
            Trouvez une église, un pasteur, les capacités d'accueil, les organisations et les événements chrétiens près de chez vous — même hors connexion.
          </p>
          <div class="flex flex-wrap gap-3 justify-center">
            <a href="/eglises" class="btn-hero-primary">
              <i class="fas fa-church mr-2"></i>Trouver une église
            </a>
            <a href="/collecte" class="btn-hero-secondary">
              <i class="fas fa-circle-plus mr-2"></i>Collecter une fiche
            </a>
            <a href="/pasteurs" class="hidden sm:inline-flex btn-hero-secondary">
              <i class="fas fa-user-tie mr-2"></i>Trouver un pasteur
            </a>
          </div>
        </div>
      </section>

      {/* ===== Recherche rapide (visible dès le 1er écran mobile) ===== */}
      <section id="quick-search" class="max-w-3xl mx-auto px-4 sm:px-6 -mt-7 relative z-10">
        <form action="/recherche" method="get" class="flex shadow-2xl rounded-2xl overflow-hidden bg-white border border-slate-200">
          <input
            type="search"
            name="q"
            placeholder="Église, pasteur, ville, événement…"
            class="flex-1 px-4 sm:px-5 py-3.5 sm:py-4 text-base text-slate-800 placeholder-slate-400 focus:outline-none min-w-0"
            aria-label="Recherche globale"
          />
          <button type="submit" class="bg-blue-700 hover:bg-blue-800 text-white px-5 sm:px-8 font-semibold transition-colors min-h-[52px]" aria-label="Lancer la recherche">
            <i class="fas fa-search sm:mr-2"></i><span class="hidden sm:inline">Rechercher</span>
          </button>
        </form>
      </section>

      {/* ===== Statistiques ===== */}
      <section id="stats-section" class="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div id="stats-grid" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          <a href="/eglises" class="stat-card"><i class="fas fa-church"></i><span class="stat-num">—</span><span class="stat-label">Églises</span></a>
          <a href="/organisations" class="stat-card"><i class="fas fa-people-group"></i><span class="stat-num">—</span><span class="stat-label">Organisations</span></a>
          <a href="/affaires" class="stat-card"><i class="fas fa-briefcase"></i><span class="stat-num">—</span><span class="stat-label">Affaires</span></a>
          <a href="/profils" class="stat-card"><i class="fas fa-user-check"></i><span class="stat-num">—</span><span class="stat-label">Profils</span></a>
          <a href="/infos" class="stat-card"><i class="fas fa-calendar-days"></i><span class="stat-num">—</span><span class="stat-label">Événements</span></a>
          <a href="/medias" class="stat-card"><i class="fas fa-photo-film"></i><span class="stat-num">—</span><span class="stat-label">Médias</span></a>
        </div>
      </section>

      {/* ===== Verset du jour ===== */}
      <section class="max-w-7xl mx-auto px-4 sm:px-6 pb-8">
        <div id="home-daily-verse"></div>
      </section>

      {/* ===== Catégories principales ===== */}
      <section id="categories-section" class="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div class="section-head">
          <h2 class="section-title">Explorer Christici</h2>
          <p class="section-sub">Annuaire vérifiable, gestion de capacité d'accueil et vie chrétienne</p>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4" id="home-categories">
          <a href="/eglises" class="cat-card">
            <i class="fas fa-church text-blue-700"></i>
            <h3>Églises &amp; Capacité</h3>
            <p>Région, ville, quartier, proximité GPS et places assises</p>
          </a>
          <a href="/pasteurs" class="cat-card">
            <i class="fas fa-user-tie text-indigo-600"></i>
            <h3>Trouver un pasteur</h3>
            <p>Nom du pasteur, église, horaires et localisation</p>
          </a>
          <a href="/collecte" class="cat-card">
            <i class="fas fa-clipboard-check text-emerald-600"></i>
            <h3>Collecte terrain</h3>
            <p>Enregistrer une fiche sur mobile, même hors ligne</p>
          </a>
          <a href="/organisations" class="cat-card">
            <i class="fas fa-people-group text-teal-600"></i>
            <h3>Organisations</h3>
            <p>Associations, instituts bibliques, centres de prière…</p>
          </a>
          <a href="/profils" class="cat-card">
            <i class="fas fa-user-check text-violet-600"></i>
            <h3>Profils chrétiens</h3>
            <p>Musiciens, sociologues, groupes gospel…</p>
          </a>
          <a href="/affaires" class="cat-card">
            <i class="fas fa-briefcase text-amber-600"></i>
            <h3>Affaires &amp; Boutique</h3>
            <p>Microfinances, hôpitaux, librairies, studios…</p>
          </a>
          <a href="/messages" class="cat-card">
            <i class="fas fa-microphone-lines text-rose-600"></i>
            <h3>Messages &amp; Radio</h3>
            <p>Prédications, témoignages, films, ebooks et radio</p>
          </a>
          <a href="/infos" class="cat-card">
            <i class="fas fa-calendar-days text-sky-600"></i>
            <h3>Infos &amp; Événements</h3>
            <p>Concerts, croisades, nouvelles, emplois et ouvrages</p>
          </a>
        </div>
      </section>

      {/* ===== Églises mises en avant ===== */}
      <section id="home-churches" class="bg-white border-y border-slate-200 py-12">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <div class="section-head flex-wrap flex items-end justify-between gap-3">
            <div>
              <h2 class="section-title"><i class="fas fa-church mr-3 text-blue-700"></i>Églises à découvrir</h2>
              <p class="section-sub">Trouvez une église par région, ville, quartier ou autour de votre position</p>
            </div>
            <a href="/eglises" class="link-more">Toutes les églises <i class="fas fa-arrow-right ml-1"></i></a>
          </div>
          <div id="home-churches-grid" class="grid-cards">
            <div class="loading-state"><i class="fas fa-circle-notch fa-spin mr-2"></i>Chargement…</div>
          </div>
        </div>
      </section>

      {/* ===== Organisations mises en avant ===== */}
      <section id="home-organisations" class="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div class="section-head flex-wrap flex items-end justify-between gap-3">
          <div>
            <h2 class="section-title"><i class="fas fa-people-group mr-3 text-teal-600"></i>Organisations chrétiennes</h2>
            <p class="section-sub">Associations, instituts bibliques, centres de prière et de formation</p>
          </div>
          <a href="/organisations" class="link-more">Toutes les organisations <i class="fas fa-arrow-right ml-1"></i></a>
        </div>
        <div id="home-organisations-grid" class="grid-cards">
          <div class="loading-state"><i class="fas fa-circle-notch fa-spin mr-2"></i>Chargement…</div>
        </div>
      </section>

      {/* ===== Événements + Nouvelles + Emplois + Publications ===== */}
      <section id="home-infos" class="bg-white border-y border-slate-200 py-12">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-10">
          <div>
            <div class="section-head flex-wrap flex items-end justify-between gap-3">
              <h2 class="section-title"><i class="fas fa-calendar-days mr-3 text-rose-600"></i>Événements à venir</h2>
              <a href="/infos" class="link-more">Tout voir <i class="fas fa-arrow-right ml-1"></i></a>
            </div>
            <div id="home-events-list" class="space-y-4">
              <div class="loading-state"><i class="fas fa-circle-notch fa-spin mr-2"></i>Chargement…</div>
            </div>
          </div>
          <div>
            <div class="section-head flex-wrap flex items-end justify-between gap-3">
              <h2 class="section-title"><i class="fas fa-newspaper mr-3 text-sky-600"></i>Dernières nouvelles</h2>
              <a href="/infos#nouvelles" class="link-more">Tout voir <i class="fas fa-arrow-right ml-1"></i></a>
            </div>
            <div id="home-news-list" class="space-y-4">
              <div class="loading-state"><i class="fas fa-circle-notch fa-spin mr-2"></i>Chargement…</div>
            </div>
          </div>
        </div>
        <div class="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-10 mt-12">
          <div>
            <div class="section-head flex-wrap flex items-end justify-between gap-3">
              <h2 class="text-xl font-extrabold text-slate-900"><i class="fas fa-user-tie mr-2 text-emerald-600"></i>Offres d'emploi</h2>
              <a href="/infos#emplois" class="link-more">Tout voir <i class="fas fa-arrow-right ml-1"></i></a>
            </div>
            <div id="home-jobs-list" class="space-y-3"></div>
          </div>
          <div>
            <div class="section-head flex-wrap flex items-end justify-between gap-3">
              <h2 class="text-xl font-extrabold text-slate-900"><i class="fas fa-book-open mr-2 text-amber-600"></i>Nouvelles publications</h2>
              <a href="/infos#publications" class="link-more">Tout voir <i class="fas fa-arrow-right ml-1"></i></a>
            </div>
            <div id="home-pubs-list" class="grid gap-3"></div>
          </div>
        </div>
      </section>

      {/* ===== Profils mis en avant ===== */}
      <section id="home-profils" class="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div class="section-head flex-wrap flex items-end justify-between gap-3">
          <div>
            <h2 class="section-title"><i class="fas fa-user-check mr-3 text-violet-600"></i>Profils chrétiens</h2>
            <p class="section-sub">Musiciens, sociologues ou groupes musicaux chrétiens</p>
          </div>
          <a href="/profils" class="link-more">Tous les profils <i class="fas fa-arrow-right ml-1"></i></a>
        </div>
        <div id="home-profils-grid" class="grid-cards">
          <div class="loading-state"><i class="fas fa-circle-notch fa-spin mr-2"></i>Chargement…</div>
        </div>
      </section>

      {/* ===== Médias ===== */}
      <section id="home-medias" class="bg-white border-y border-slate-200 py-12">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <div class="section-head flex-wrap flex items-end justify-between gap-3">
            <div>
              <h2 class="section-title"><i class="fas fa-photo-film mr-3 text-indigo-600"></i>Contenus multimédias</h2>
              <p class="section-sub">Vidéos, musique, images et articles</p>
            </div>
            <a href="/medias" class="link-more">Tous les médias <i class="fas fa-arrow-right ml-1"></i></a>
          </div>
          <div class="flex gap-2 mb-6 flex-wrap" role="tablist" aria-label="Types de médias">
            <button class="media-tab active" data-tab="video"><i class="fas fa-video mr-1.5"></i>Vidéos</button>
            <button class="media-tab" data-tab="music"><i class="fas fa-music mr-1.5"></i>Musique</button>
            <button class="media-tab" data-tab="image"><i class="fas fa-image mr-1.5"></i>Images</button>
            <button class="media-tab" data-tab="article"><i class="fas fa-pen-nib mr-1.5"></i>Articles</button>
          </div>
          <div id="home-media-grid" class="grid-cards">
            <div class="loading-state"><i class="fas fa-circle-notch fa-spin mr-2"></i>Chargement…</div>
          </div>
        </div>
      </section>

      {/* ===== Appel à l'inscription / collecte ===== */}
      <section id="cta-section" class="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div class="bg-gradient-to-r from-blue-700 to-indigo-700 rounded-3xl text-white text-center px-6 py-12 shadow-xl">
          <h2 class="font-display text-2xl sm:text-4xl font-extrabold mb-3">Votre organisation chrétienne mérite d'être visible</h2>
          <p class="max-w-xl mx-auto text-blue-100 mb-7">
            Église, association, institut, entreprise ou talent chrétien : collectez vos données, gérez vos places d'accueil et publiez votre fiche.
          </p>
          <div class="flex flex-wrap gap-3 justify-center">
            <a href="/collecte" class="btn-hero-primary inline-flex">
              <i class="fas fa-circle-plus mr-2"></i>Collecter / Inscrire
            </a>
            <a href="/compte" class="btn-hero-secondary inline-flex">
              <i class="fas fa-gauge-high mr-2"></i>Gérer ma capacité
            </a>
          </div>
        </div>
      </section>
    </>
  )
}
