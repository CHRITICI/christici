// Page Mon compte / Mon espace — session, fiches revendiquées, gestion de capacité & compteur tactile
export function AccountPage() {
  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb" aria-label="Fil d'Ariane">
            <a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <span>Mon espace</span>
          </nav>
          <h1 class="page-title"><i class="fas fa-user-circle mr-3"></i>Mon espace &amp; Capacité</h1>
          <p class="page-subtitle">
            Gérez vos fiches revendiquées, vos créneaux de culte, vos réservations et le compteur d'accueil en direct.
          </p>
        </div>
      </section>

      <section class="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div id="account-loading" class="loading-state">
          <i class="fas fa-circle-notch fa-spin mr-2"></i>Vérification de votre session…
        </div>

        {/* Connecté */}
        <div id="account-logged" class="hidden space-y-6">
          <div class="detail-card flex flex-wrap items-center justify-between gap-4">
            <div class="flex items-center gap-4 min-w-0">
              <div class="entry-icon"><i class="fas fa-user"></i></div>
              <div class="min-w-0">
                <h2 id="account-name" class="font-extrabold text-lg text-slate-900 truncate"></h2>
                <p id="account-email" class="text-sm text-slate-500 truncate"></p>
                <span id="account-role" class="tag tag-blue mt-1 inline-block"></span>
              </div>
            </div>
            <div class="flex flex-wrap gap-2">
              <a href="/collecte" class="btn-primary-sm text-sm"><i class="fas fa-plus mr-1.5"></i>Collecter</a>
              <a id="account-admin-link" href="/admin" class="btn-near text-sm hidden"><i class="fas fa-gauge-high mr-1.5"></i>Administration</a>
              <button id="btn-logout" class="btn-ghost-sm text-sm"><i class="fas fa-right-from-bracket mr-1.5"></i>Déconnexion</button>
            </div>
          </div>

          {/* Onglets espace */}
          <div class="flex gap-2 overflow-x-auto pb-1" id="my-tabs">
            <button class="admin-tab active" data-my-tab="counter"><i class="fas fa-users-viewfinder mr-1.5"></i>Compteur d'accueil</button>
            <button class="admin-tab" data-my-tab="entities"><i class="fas fa-church mr-1.5"></i>Mes fiches &amp; Créneaux</button>
            <button class="admin-tab" data-my-tab="events"><i class="fas fa-calendar-plus mr-1.5"></i>Événements</button>
            <button class="admin-tab" data-my-tab="activity"><i class="fas fa-ticket mr-1.5"></i>Billets &amp; Demandes</button>
          </div>

          {/* Panneau dynamique */}
          <div id="my-panel"></div>
        </div>

        {/* Non connecté */}
        <div id="account-guest" class="detail-card max-w-md mx-auto hidden">
          <div class="flex gap-2 mb-6">
            <button id="tab-login" class="admin-tab active flex-1">Connexion</button>
            <button id="tab-register" class="admin-tab flex-1">Créer un compte</button>
          </div>

          <form id="form-login" class="space-y-4">
            <div>
              <label class="filter-label" for="login-email">Email</label>
              <input id="login-email" type="email" class="filter-input" required autocomplete="email" placeholder="vous@exemple.com" />
            </div>
            <div>
              <label class="filter-label" for="login-password">Mot de passe</label>
              <input id="login-password" type="password" class="filter-input" required autocomplete="current-password" placeholder="••••••••" />
            </div>
            <p id="login-msg" class="text-sm hidden" role="alert"></p>
            <button type="submit" class="btn-primary-sm w-full"><i class="fas fa-right-to-bracket mr-2"></i>Se connecter</button>
          </form>

          <form id="form-register" class="space-y-4 hidden">
            <div>
              <label class="filter-label" for="register-name">Nom complet</label>
              <input id="register-name" class="filter-input" required minlength={2} maxlength={120} autocomplete="name" placeholder="Nom et prénom" />
            </div>
            <div>
              <label class="filter-label" for="register-email">Email</label>
              <input id="register-email" type="email" class="filter-input" required autocomplete="email" placeholder="vous@exemple.com" />
            </div>
            <div>
              <label class="filter-label" for="register-password">Mot de passe (8 caractères min.)</label>
              <input id="register-password" type="password" class="filter-input" required minlength={8} autocomplete="new-password" placeholder="••••••••" />
            </div>
            <p id="register-msg" class="text-sm hidden" role="alert"></p>
            <button type="submit" class="btn-primary-sm w-full"><i class="fas fa-user-plus mr-2"></i>Créer mon compte</button>
          </form>
        </div>
      </section>

      <script defer src="/static/pages/account.js?v=20261230"></script>
    </>
  )
}
