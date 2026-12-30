// Pages issues des plaquettes de présentation Christici :
// Trouver un Pasteur, Messages/Enseignements, Témoignages, Ressources (Films/Ebooks), Radio, Bible, Boutique, Discussions, Contacts

export function PasteursPage() {
  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb"><a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <span>Trouver un Pasteur</span></nav>
          <h1 class="page-title"><i class="fas fa-user-tie mr-3"></i>Trouver un Pasteur</h1>
          <p class="page-subtitle">
            Saisissez le nom d'un pasteur ou responsable pour retrouver son église, son adresse complète, son programme hebdomadaire et sa localisation.
          </p>
        </div>
      </section>
      <section class="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <form id="pastor-search-form" class="filter-panel flex gap-3 flex-wrap">
          <input id="pastor-q" type="search" class="filter-input flex-1 min-w-[220px]" placeholder="Nom du pasteur, ville ou église…" />
          <button type="submit" class="btn-primary-sm"><i class="fas fa-search mr-2"></i>Rechercher</button>
        </form>
        <div id="pastors-grid" class="grid-cards"></div>
      </section>
      <script defer src="/static/pages/flyer-pages.js?v=20261230" data-page="pasteurs"></script>
    </>
  )
}

export function MessagesPage() {
  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb"><a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <span>Messages &amp; Enseignements</span></nav>
          <h1 class="page-title"><i class="fas fa-microphone-lines mr-3"></i>Messages &amp; Enseignements</h1>
          <p class="page-subtitle">Prédications et exhortations en vidéo, audio et texte par orateur.</p>
        </div>
      </section>
      <section class="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div class="flex gap-2 flex-wrap">
          <button class="media-tab active" data-msg-cat="sermon">Prédications</button>
          <button class="media-tab" data-msg-cat="teaching">Enseignements</button>
          <button class="media-tab" data-msg-cat="gospel_clip">Clip du jour / Gospel</button>
        </div>
        <div id="messages-grid" class="grid-cards"></div>
      </section>
      <script defer src="/static/pages/flyer-pages.js?v=20261230" data-page="messages"></script>
    </>
  )
}

export function TemoignagesPage() {
  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb"><a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <span>Témoignages</span></nav>
          <h1 class="page-title"><i class="fas fa-hands-praying mr-3"></i>Témoignages</h1>
          <p class="page-subtitle">Témoignages réels partagés et modérés par l'équipe Christici.</p>
        </div>
      </section>
      <section class="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        <div id="testimonies-list" class="space-y-4"></div>
        <form id="testimony-form" class="form-card space-y-4">
          <h2 class="detail-title mb-1">Partager un témoignage</h2>
          <div class="grid sm:grid-cols-2 gap-3">
            <div><label class="filter-label">Votre nom *</label><input name="author_name" class="filter-input" required /></div>
            <div><label class="filter-label">Ville</label><input name="city" class="filter-input" placeholder="Lomé…" /></div>
          </div>
          <div><label class="filter-label">Titre *</label><input name="title" class="filter-input" required /></div>
          <div><label class="filter-label">Votre témoignage *</label><textarea name="content" rows={4} class="filter-input" required></textarea></div>
          <p id="testimony-msg" class="text-sm hidden" role="status"></p>
          <button type="submit" class="btn-primary-sm"><i class="fas fa-paper-plane mr-2"></i>Soumettre pour publication</button>
        </form>
      </section>
      <script defer src="/static/pages/flyer-pages.js?v=20261230" data-page="temoignages"></script>
    </>
  )
}

export function RessourcesPage() {
  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb"><a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <span>Ressources</span></nav>
          <h1 class="page-title"><i class="fas fa-film mr-3"></i>Ressources — Films &amp; Ebooks</h1>
          <p class="page-subtitle">Films chrétiens, ouvrages numériques et publications vérifiées.</p>
        </div>
      </section>
      <section class="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div class="flex gap-2 flex-wrap">
          <button class="media-tab active" data-res-cat="film">Films</button>
          <button class="media-tab" data-res-cat="ebook">Ebooks</button>
        </div>
        <div id="resources-grid" class="grid-cards"></div>
      </section>
      <script defer src="/static/pages/flyer-pages.js?v=20261230" data-page="ressources"></script>
    </>
  )
}

export function RadioPage() {
  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb"><a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <span>Radio en ligne</span></nav>
          <h1 class="page-title"><i class="fas fa-radio mr-3"></i>Radio en ligne</h1>
          <p class="page-subtitle">Stations chrétiennes vérifiées avec écoute directe.</p>
        </div>
      </section>
      <section class="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div id="radio-player-bar" class="detail-card hidden space-y-2">
          <p class="font-bold text-slate-900" id="radio-now-playing"></p>
          <audio id="radio-audio" controls class="w-full"></audio>
        </div>
        <div id="radios-grid" class="grid-cards"></div>
      </section>
      <script defer src="/static/pages/flyer-pages.js?v=20261230" data-page="radio"></script>
    </>
  )
}

export function BiblePage() {
  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb"><a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <span>Bible &amp; Verset du jour</span></nav>
          <h1 class="page-title"><i class="fas fa-book-bible mr-3"></i>Bible &amp; Verset du jour</h1>
          <p class="page-subtitle">Méditations quotidiennes (traductions publiques vérifiées).</p>
        </div>
      </section>
      <section class="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div id="bible-current"></div>
        <div id="bible-archive" class="space-y-3"></div>
      </section>
      <script defer src="/static/pages/flyer-pages.js?v=20261230" data-page="bible"></script>
    </>
  )
}

export function BoutiquePage() {
  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb"><a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <span>Business &amp; Boutique</span></nav>
          <h1 class="page-title"><i class="fas fa-store mr-3"></i>Business &amp; Boutique</h1>
          <p class="page-subtitle">Produits, ouvrages, musique et services proposés par les affaires chrétiennes répertoriées.</p>
        </div>
      </section>
      <section class="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div class="flex gap-2 flex-wrap">
          <button class="media-tab active" data-boutique-type="">Tout</button>
          <button class="media-tab" data-boutique-type="product">Produits</button>
          <button class="media-tab" data-boutique-type="service">Services</button>
          <button class="media-tab" data-boutique-type="book">Livres</button>
          <button class="media-tab" data-boutique-type="music">Musique</button>
        </div>
        <div id="boutique-grid" class="grid-cards"></div>
      </section>
      <script defer src="/static/pages/flyer-pages.js?v=20261230" data-page="boutique"></script>
    </>
  )
}

export function DiscussionsPage() {
  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb"><a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <span>Discussion instantanée</span></nav>
          <h1 class="page-title"><i class="fas fa-comments mr-3"></i>Discussion instantanée</h1>
          <p class="page-subtitle">Échangez directement avec une église, une organisation ou l'équipe Christici.</p>
        </div>
      </section>
      <section class="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 grid lg:grid-cols-2 gap-7">
        <form id="discussion-new-form" class="form-card space-y-4 self-start">
          <h2 class="detail-title mb-1">Démarrer une discussion</h2>
          <input type="hidden" id="d-target-type" name="target_type" value="platform" />
          <input type="hidden" id="d-target-id" name="target_id" value="" />
          <div><label class="filter-label">Votre nom *</label><input id="d-name" name="visitor_name" class="filter-input" required /></div>
          <div><label class="filter-label">Téléphone ou email *</label><input id="d-contact" name="visitor_contact" class="filter-input" required /></div>
          <div><label class="filter-label">Objet *</label><input id="d-subject" name="subject" class="filter-input" required /></div>
          <div><label class="filter-label">Message *</label><textarea id="d-message" name="message" rows={4} class="filter-input" required></textarea></div>
          <p id="d-msg" class="text-sm hidden" role="status"></p>
          <button type="submit" class="btn-primary-sm w-full"><i class="fas fa-paper-plane mr-2"></i>Envoyer le message</button>
        </form>
        <div class="detail-card space-y-4">
          <h2 class="detail-title mb-1">Mes échanges</h2>
          <div id="discussions-list" class="space-y-3 text-sm"></div>
          <div id="discussion-thread" class="hidden border-t border-slate-200 pt-4 space-y-3"></div>
        </div>
      </section>
      <script defer src="/static/pages/flyer-pages.js?v=20261230" data-page="discussions"></script>
    </>
  )
}

export function ContactsPage() {
  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb"><a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <span>Contacts</span></nav>
          <h1 class="page-title"><i class="fas fa-envelope mr-3"></i>Nous contacter</h1>
          <p class="page-subtitle">Posez vos questions, proposez des partenariats ou signalez des informations à vérifier.</p>
        </div>
      </section>
      <section class="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 grid lg:grid-cols-2 gap-7">
        <div class="detail-card space-y-4 self-start">
          <h2 class="detail-title">Coordonnées officielles Christici</h2>
          <dl class="detail-list">
            <dt>Adresse</dt><dd>769, Rue de Pya, Djidjolé, Lomé-Togo</dd>
            <dt>Tél.</dt><dd><a href="tel:+22823204173" class="text-blue-700">(+228) 23 20 41 73</a></dd>
            <dt>Cel.</dt><dd><a href="tel:+22891072562" class="text-blue-700">(+228) 91 07 25 62</a></dd>
            <dt>Email</dt><dd><a href="mailto:christici2016@gmail.com" class="text-blue-700">christici2016@gmail.com</a></dd>
            <dt>Réseaux</dt><dd>Facebook : Christici · X : @Christicii</dd>
          </dl>
        </div>
        <form id="contact-form" class="form-card space-y-4">
          <h2 class="detail-title mb-1">Écrire un message</h2>
          <div><label class="filter-label">Votre nom *</label><input name="name" class="filter-input" required /></div>
          <div class="grid sm:grid-cols-2 gap-3">
            <div><label class="filter-label">Email</label><input name="email" type="email" class="filter-input" /></div>
            <div><label class="filter-label">Téléphone</label><input name="phone" type="tel" class="filter-input" /></div>
          </div>
          <div><label class="filter-label">Objet *</label><input name="subject" class="filter-input" required /></div>
          <div><label class="filter-label">Message *</label><textarea name="message" rows={4} class="filter-input" required></textarea></div>
          <p id="contact-msg" class="text-sm hidden" role="status"></p>
          <button type="submit" class="btn-primary-sm w-full"><i class="fas fa-paper-plane mr-2"></i>Envoyer</button>
        </form>
      </section>
      <script defer src="/static/pages/flyer-pages.js?v=20261230" data-page="contacts"></script>
    </>
  )
}
