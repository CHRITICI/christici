// Page "Collecte de données" — outil mobile/PWA simple et hors ligne pour enregistrer églises, organisations, affaires, profils et événements
export function CollectePage() {
  return (
    <>
      <section class="page-hero">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <nav class="breadcrumb" aria-label="Fil d'Ariane">
            <a href="/">Accueil</a> <i class="fas fa-chevron-right"></i> <span>Collecte</span>
          </nav>
          <h1 class="page-title"><i class="fas fa-clipboard-check mr-3"></i>Collecte de données</h1>
          <p class="page-subtitle">
            Enregistrez une fiche réelle sur le terrain ou depuis votre église : GPS 1 clic, capacité d'accueil, horaires et photo — fonctionne même sans internet.
          </p>
        </div>
      </section>

      <section class="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <form id="collecte-form" class="form-card space-y-5" novalidate>
          <div>
            <label for="c-kind" class="filter-label">Type de fiche <span class="text-rose-500">*</span></label>
            <select id="c-kind" name="kind" class="filter-input" required>
              <option value="church">Église</option>
              <option value="organisation">Organisation chrétienne</option>
              <option value="affaire">Affaire chrétienne</option>
              <option value="profil">Profil chrétien (musicien, sociologue…)</option>
              <option value="event">Événement chrétien</option>
            </select>
          </div>

          <div id="c-cat-wrap" class="hidden">
            <label for="c-category-id" class="filter-label">Catégorie</label>
            <select id="c-category-id" name="category_id" class="filter-input">
              <option value="">— Choisir une catégorie —</option>
            </select>
          </div>

          <div>
            <label for="c-name" class="filter-label">Nom exact (église, organisation, personne ou événement) <span class="text-rose-500">*</span></label>
            <input id="c-name" name="name" type="text" class="filter-input" required maxlength="150" placeholder="Nom officiel réel…" />
          </div>

          <div class="grid sm:grid-cols-2 gap-4">
            <div id="c-denom-wrap">
              <label for="c-category" class="filter-label">Confession / sous-type</label>
              <input id="c-category" name="category" type="text" class="filter-input" maxlength="100" placeholder="Ex. Catholique, Pentecôtiste, Concert…" />
            </div>
            <div>
              <label for="c-contact" class="filter-label">Contact référent (tél. ou email) <span class="text-rose-500">*</span></label>
              <input id="c-contact" name="contact" type="text" class="filter-input" required maxlength="150" placeholder="+228 … ou email" />
            </div>
          </div>

          {/* Localisation + GPS 1 clic */}
          <div class="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4">
            <div class="flex items-center justify-between flex-wrap gap-2">
              <h2 class="font-bold text-slate-900 text-sm"><i class="fas fa-location-dot mr-2 text-blue-700"></i>Localisation &amp; GPS</h2>
              <button type="button" id="c-gps-btn" class="btn-near text-sm">
                <i class="fas fa-location-crosshairs mr-2"></i>Capturer ma position GPS
              </button>
            </div>
            <p id="c-gps-status" class="text-xs text-slate-500 hidden"></p>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label for="c-country" class="filter-label">Pays</label>
                <input id="c-country" name="country" class="filter-input" value="Togo" placeholder="Togo" />
              </div>
              <div>
                <label for="c-region" class="filter-label">Région</label>
                <input id="c-region" name="region" class="filter-input" placeholder="Maritime, Kara…" />
              </div>
              <div>
                <label for="c-city" class="filter-label">Ville</label>
                <input id="c-city" name="city" class="filter-input" placeholder="Lomé…" />
              </div>
              <div>
                <label for="c-district" class="filter-label">Quartier</label>
                <input id="c-district" name="district" class="filter-input" placeholder="Djidjolé, Bè…" />
              </div>
            </div>
            <div>
              <label for="c-address" class="filter-label">Adresse / repère</label>
              <input id="c-address" name="address" class="filter-input" placeholder="Rue, avenue, repère physique…" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label for="c-lat" class="filter-label">Latitude</label>
                <input id="c-lat" name="latitude" type="number" step="any" class="filter-input" placeholder="Ex. 6.1319" />
              </div>
              <div>
                <label for="c-lng" class="filter-label">Longitude</label>
                <input id="c-lng" name="longitude" type="number" step="any" class="filter-input" placeholder="Ex. 1.2228" />
              </div>
            </div>
          </div>

          {/* Pasteur, Horaires, Capacité & Liens */}
          <div class="grid sm:grid-cols-2 gap-4">
            <div>
              <label for="c-pastor" class="filter-label">Pasteur / responsable</label>
              <input id="c-pastor" name="pastor_name" class="filter-input" placeholder="Nom du responsable" />
            </div>
            <div>
              <label for="c-capacity" class="filter-label">Capacité d'accueil (places assises)</label>
              <input id="c-capacity" name="capacity" type="number" min="1" max="500000" class="filter-input" placeholder="Laisser vide si non vérifiée" />
            </div>
            <div>
              <label for="c-times" class="filter-label">Horaires des cultes / ouverture</label>
              <input id="c-times" name="service_times" class="filter-input" placeholder="Ex. Dimanche 7h & 9h30" />
            </div>
            <div id="c-event-date-wrap" class="hidden">
              <label for="c-event-date" class="filter-label">Date de l'événement</label>
              <input id="c-event-date" name="start_date" type="date" class="filter-input" />
            </div>
          </div>

          <div class="grid sm:grid-cols-2 gap-4">
            <div>
              <label for="c-website" class="filter-label">Site web officiel</label>
              <input id="c-website" name="website" type="url" class="filter-input" placeholder="https://…" />
            </div>
            <div>
              <label for="c-blog" class="filter-label">Blog / page de l'institution</label>
              <input id="c-blog" name="blog_url" type="url" class="filter-input" placeholder="https://…" />
            </div>
          </div>

          <div>
            <label for="c-photo" class="filter-label">Photo de façade ou affiche (optionnel, 5 Mo max)</label>
            <input id="c-photo" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" class="filter-input" />
            <input type="hidden" id="c-photo-key" name="photo_key" />
            <p id="c-photo-status" class="text-xs text-slate-500 mt-1"></p>
          </div>

          <div>
            <label for="c-message" class="filter-label">Notes / présentation vérifiable</label>
            <textarea id="c-message" name="message" rows={3} class="filter-input" maxlength="2000" placeholder="Informations utiles constatées sur place…"></textarea>
          </div>

          <div id="collecte-status" class="hidden text-sm rounded-xl px-4 py-3" role="status"></div>

          <button type="submit" id="c-submit" class="btn-primary-sm w-full text-base py-3">
            <i class="fas fa-paper-plane mr-2"></i>Enregistrer la fiche
          </button>
          <p class="text-xs text-slate-500 text-center">
            Si vous êtes hors ligne, la fiche est sauvegardée localement sur votre téléphone et synchronisée automatiquement dès le retour de la connexion.
          </p>
        </form>

        {/* File d'attente locale hors ligne */}
        <div id="collecte-outbox" class="detail-card hidden">
          <div class="flex items-center justify-between gap-3 flex-wrap mb-3">
            <h2 class="detail-title mb-0"><i class="fas fa-clock-rotate-left mr-2 text-amber-600"></i>Envois en attente sur cet appareil</h2>
            <button type="button" id="c-sync-btn" class="btn-primary-sm text-sm"><i class="fas fa-rotate mr-1.5"></i>Synchroniser</button>
          </div>
          <div id="collecte-outbox-list" class="space-y-2 text-sm"></div>
        </div>
      </section>

      <script defer src="/static/pages/collecte.js?v=20261230"></script>
    </>
  )
}
