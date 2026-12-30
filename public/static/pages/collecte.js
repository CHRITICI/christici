/* ===== Page Collecte — enregistrement guidé mobile + GPS + photo R2 + file hors ligne ===== */
(function () {
  'use strict';
  const C = window.Christici;
  const DB = window.ChristiciDB;

  const form = document.getElementById('collecte-form');
  if (!form) return;

  const selKind = document.getElementById('c-kind');
  const catWrap = document.getElementById('c-cat-wrap');
  const selCat = document.getElementById('c-category-id');
  const evDateWrap = document.getElementById('c-event-date-wrap');
  const gpsBtn = document.getElementById('c-gps-btn');
  const gpsStatus = document.getElementById('c-gps-status');
  const photoInput = document.getElementById('c-photo');
  const photoKeyInput = document.getElementById('c-photo-key');
  const photoStatus = document.getElementById('c-photo-status');
  const statusEl = document.getElementById('collecte-status');
  const submitBtn = document.getElementById('c-submit');
  const outboxBox = document.getElementById('collecte-outbox');
  const outboxList = document.getElementById('collecte-outbox-list');

  let allCategories = [];
  let gpsAccuracy = null;

  function showStatus(ok, text) {
    statusEl.classList.remove('hidden', 'form-ok', 'form-err');
    statusEl.classList.add(ok ? 'form-ok' : 'form-err');
    statusEl.innerHTML = `<i class="fas ${ok ? 'fa-circle-check' : 'fa-circle-exclamation'} mr-2"></i>${C.escapeHtml(text)}`;
    statusEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function loadCategories() {
    try {
      const res = await axios.get('/api/directory/categories');
      allCategories = res.data.items || [];
    } catch {
      if (DB) {
        const bundle = await DB.getBundle();
        if (bundle && bundle.categories) allCategories = bundle.categories;
      }
    }
    syncKindUI();
  }

  function syncKindUI() {
    const kind = selKind.value;
    const isDir = ['organisation', 'affaire', 'profil'].includes(kind);
    catWrap.classList.toggle('hidden', !isDir);
    evDateWrap.classList.toggle('hidden', kind !== 'event');
    if (isDir) {
      selCat.innerHTML = '<option value="">— Choisir une catégorie —</option>';
      allCategories
        .filter((cat) => cat.grp === kind)
        .forEach((cat) => selCat.add(new Option(cat.name, String(cat.id))));
    }
  }

  async function restoreDefaults() {
    if (!DB) return;
    const def = await DB.getKV('collector_defaults');
    if (!def) return;
    if (def.country) document.getElementById('c-country').value = def.country;
    if (def.region) document.getElementById('c-region').value = def.region;
    if (def.city) document.getElementById('c-city').value = def.city;
  }

  async function renderOutbox() {
    if (!DB) return;
    const items = await DB.listOutbox();
    if (!items.length) {
      outboxBox.classList.add('hidden');
      return;
    }
    outboxBox.classList.remove('hidden');
    outboxList.innerHTML = items
      .map(
        (it) => `
      <div class="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <p class="font-semibold text-slate-900 truncate">${C.escapeHtml(it.label || it.type)}</p>
          <p class="text-xs text-slate-500">${it.status === 'failed' ? 'Erreur : ' + C.escapeHtml(it.last_error || '') : 'En attente de synchronisation'}</p>
        </div>
        <button type="button" class="page-btn text-red-500" data-del-outbox="${C.escapeHtml(it.client_uuid)}" title="Supprimer"><i class="fas fa-trash"></i></button>
      </div>`
      )
      .join('');
    outboxList.querySelectorAll('[data-del-outbox]').forEach((b) => {
      b.addEventListener('click', async () => {
        await DB.removeOutbox(b.dataset.delOutbox);
        renderOutbox();
        if (window.ChristiciPWA) window.ChristiciPWA.refreshBar();
      });
    });
  }

  selKind.addEventListener('change', syncKindUI);

  gpsBtn.addEventListener('click', () => {
    gpsStatus.classList.remove('hidden');
    if (!('geolocation' in navigator)) {
      gpsStatus.textContent = 'Géolocalisation non disponible sur cet appareil.';
      return;
    }
    gpsBtn.disabled = true;
    gpsStatus.textContent = 'Acquisition GPS en cours…';
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        gpsBtn.disabled = false;
        document.getElementById('c-lat').value = pos.coords.latitude.toFixed(6);
        document.getElementById('c-lng').value = pos.coords.longitude.toFixed(6);
        gpsAccuracy = Math.round(pos.coords.accuracy || 0);
        gpsStatus.textContent = `Position capturée (précision ±${gpsAccuracy} m).`;
      },
      () => {
        gpsBtn.disabled = false;
        gpsStatus.textContent = 'Impossible d\u2019obtenir le GPS. Vous pouvez saisir la ville et le quartier.';
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  });

  if (photoInput) {
    photoInput.addEventListener('change', async () => {
      const file = photoInput.files && photoInput.files[0];
      if (!file) return;
      if (!navigator.onLine) {
        photoStatus.textContent = 'Hors ligne : l\u2019envoi photo nécessite une connexion (la fiche reste enregistrable sans photo).';
        return;
      }
      photoStatus.textContent = 'Envoi de la photo…';
      try {
        const fd = new FormData();
        fd.append('file', file);
        const res = await axios.post('/api/uploads', fd);
        photoKeyInput.value = res.data.key;
        photoStatus.textContent = 'Photo enregistrée.';
      } catch (err) {
        photoKeyInput.value = '';
        photoStatus.textContent = (err.response && err.response.data && err.response.data.error) || 'Upload impossible.';
      }
    });
  }

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const kind = selKind.value;
    const name = document.getElementById('c-name').value.trim();
    const contact = document.getElementById('c-contact').value.trim();
    if (name.length < 2) return showStatus(false, 'Indiquez un nom valide (2 caractères min.).');
    if (contact.length < 5) return showStatus(false, 'Indiquez un téléphone ou email valide.');

    const capRaw = document.getElementById('c-capacity').value;
    const latRaw = document.getElementById('c-lat').value;
    const lngRaw = document.getElementById('c-lng').value;
    const clientUuid = DB ? DB.uuid() : undefined;

    const payload = {
      kind,
      name,
      category_id: selCat.value ? Number(selCat.value) : null,
      category: document.getElementById('c-category').value.trim(),
      contact,
      country: document.getElementById('c-country').value.trim() || 'Togo',
      region: document.getElementById('c-region').value.trim(),
      city: document.getElementById('c-city').value.trim(),
      district: document.getElementById('c-district').value.trim(),
      address: document.getElementById('c-address').value.trim(),
      latitude: latRaw !== '' ? Number(latRaw) : null,
      longitude: lngRaw !== '' ? Number(lngRaw) : null,
      gps_accuracy: gpsAccuracy,
      pastor_name: document.getElementById('c-pastor').value.trim(),
      service_times: document.getElementById('c-times').value.trim(),
      capacity: capRaw !== '' ? Number(capRaw) : null,
      website: document.getElementById('c-website').value.trim(),
      blog_url: document.getElementById('c-blog').value.trim(),
      photo_key: photoKeyInput.value || null,
      message: document.getElementById('c-message').value.trim(),
      payload_json: kind === 'event' ? { start_date: document.getElementById('c-event-date').value } : {},
      client_uuid: clientUuid,
    };

    if (DB) {
      await DB.setKV('collector_defaults', {
        country: payload.country,
        region: payload.region,
        city: payload.city,
      });
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin mr-2"></i>Enregistrement…';
    try {
      await axios.post('/api/submissions', payload);
      form.reset();
      photoKeyInput.value = '';
      photoStatus.textContent = '';
      await restoreDefaults();
      showStatus(true, 'Fiche enregistrée ! Elle est transmise à l\u2019équipe de modération pour validation.');
    } catch (err) {
      if ((err.isOffline || !navigator.onLine) && DB) {
        await DB.enqueue({
          client_uuid: clientUuid,
          type: 'submission',
          url: '/api/submissions',
          payload,
          label: `${name} (${kind})`,
        });
        form.reset();
        await restoreDefaults();
        if (window.ChristiciPWA) await window.ChristiciPWA.requestSync();
        await renderOutbox();
        showStatus(true, 'Hors ligne : fiche sauvegardée sur votre appareil — envoi automatique dès le retour du réseau.');
      } else {
        showStatus(false, (err.response && err.response.data && err.response.data.error) || 'Erreur lors de l\u2019enregistrement.');
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fas fa-paper-plane mr-2"></i>Enregistrer la fiche';
    }
  });

  const syncBtn = document.getElementById('c-sync-btn');
  if (syncBtn) {
    syncBtn.addEventListener('click', async () => {
      if (window.ChristiciPWA) await window.ChristiciPWA.flushOutbox();
      await renderOutbox();
    });
  }
  window.addEventListener('christici:outbox-synced', renderOutbox);

  loadCategories();
  restoreDefaults();
  renderOutbox();
})();
