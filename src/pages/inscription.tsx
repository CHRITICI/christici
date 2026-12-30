// Page "Inscription" — formulaire simplifié (avec lien vers la collecte GPS/capacité complète)
export function InscriptionPage() {
  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb" aria-label="Fil d'Ariane">
            <a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <span>Inscription</span>
          </nav>
          <h1 class="page-title"><i class="fas fa-user-plus mr-3"></i>Comment s'inscrire</h1>
          <p class="page-subtitle">
            Église, organisation, profil ou affaire chrétienne : demandez votre inscription à l'annuaire Christici.
          </p>
        </div>
      </section>

      <section class="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div class="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-center justify-between gap-3 flex-wrap">
          <p class="text-sm text-blue-900">
            <i class="fas fa-location-crosshairs mr-1.5"></i>Besoin d'ajouter la position GPS, la capacité d'accueil ou une photo ?
          </p>
          <a href="/collecte" class="btn-primary-sm text-sm">Ouvrir la collecte complète</a>
        </div>

        <form id="inscription-form" class="form-card" novalidate>
          <div class="mb-5">
            <label for="f-kind" class="filter-label">Type d'inscription <span class="text-rose-500">*</span></label>
            <select id="f-kind" name="kind" class="filter-input" required>
              <option value="">— Choisissez —</option>
              <option value="church">Une église</option>
              <option value="organisation">Une organisation chrétienne</option>
              <option value="profil">Un profil chrétien (musicien, sociologue, groupe…)</option>
              <option value="affaire">Une affaire chrétienne (microfinance, hôpital, restaurant, studio…)</option>
              <option value="autre">Autre demande</option>
            </select>
          </div>
          <div class="mb-5">
            <label for="f-name" class="filter-label">Nom de la structure ou personne <span class="text-rose-500">*</span></label>
            <input id="f-name" name="name" type="text" class="filter-input" required maxlength="150" placeholder="Ex. Église…, Association…" />
          </div>
          <div class="grid sm:grid-cols-2 gap-4 mb-5">
            <div>
              <label for="f-category" class="filter-label">Catégorie / confession</label>
              <input id="f-category" name="category" type="text" class="filter-input" maxlength="100" placeholder="Ex. Pentecôtiste, Institut…" />
            </div>
            <div>
              <label for="f-city" class="filter-label">Ville</label>
              <input id="f-city" name="city" type="text" class="filter-input" maxlength="100" placeholder="Ex. Lomé" />
            </div>
          </div>
          <div class="grid sm:grid-cols-2 gap-4 mb-5">
            <div>
              <label for="f-contact" class="filter-label">Téléphone ou email <span class="text-rose-500">*</span></label>
              <input id="f-contact" name="contact" type="text" class="filter-input" required maxlength="150" placeholder="+228 … ou email" />
            </div>
            <div>
              <label for="f-website" class="filter-label">Site web / blog (facultatif)</label>
              <input id="f-website" name="website" type="url" class="filter-input" placeholder="https://…" />
            </div>
          </div>
          <div class="mb-6">
            <label for="f-message" class="filter-label">Message (facultatif)</label>
            <textarea id="f-message" name="message" rows={4} class="filter-input" maxlength="2000" placeholder="Présentez brièvement votre structure ou votre activité…"></textarea>
          </div>
          <div id="form-status" class="hidden mb-5 text-sm rounded-xl px-4 py-3" role="status"></div>
          <button type="submit" id="form-submit" class="btn-primary-sm w-full justify-center text-base py-3">
            <i class="fas fa-paper-plane mr-2"></i>Envoyer ma demande
          </button>
        </form>
      </section>

      <script defer src="/static/pages/inscription.js?v=20261230"></script>
    </>
  )
}
