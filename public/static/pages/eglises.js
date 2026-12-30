/* ===== Page Églises — filtres mobiles, proximité GPS, carte Leaflet complète, fallback hors ligne ===== */
(function () {
  const C = window.Christici;
  const grid = document.getElementById('churches-grid');
  const mapEl = document.getElementById('churches-map');
  const countEl = document.getElementById('results-count');
  const paginationEl = document.getElementById('pagination');
  const geoStatus = document.getElementById('geo-status');
  const selCountry = document.getElementById('filter-country');
  const selRegion = document.getElementById('filter-region');
  const selCity = document.getElementById('filter-city');
  const selDistrict = document.getElementById('filter-district');
  const selDenom = document.getElementById('filter-denomination');
  const selStatus = document.getElementById('filter-status');
  const inputPastor = document.getElementById('filter-pastor');
  const inputQ = document.getElementById('filter-q');
  const advFilters = document.getElementById('advanced-filters');
  const btnToggleFilters = document.getElementById('btn-toggle-filters');
  const chipVerified = document.getElementById('chip-verified');
  const chipCapacity = document.getElementById('chip-capacity');
  const btnNearby = document.getElementById('btn-nearby');

  let state = { page: 1, near: null, view: 'list', hasCapacity: false };
  let citiesByRegion = [];
  let districtsByCity = [];
  let lastItems = [];
  let mapItems = null;
  let map = null;
  let markersLayer = null;

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const rad = (d) => (d * Math.PI) / 180;
    const dLat = rad(lat2 - lat1);
    const dLng = rad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.asin(Math.sqrt(a));
  }

  function buildParams(page) {
    const params = { page, limit: 12 };
    if (state.near) {
      params.near = state.near;
      params.radius = 100;
    }
    if (selCountry && selCountry.value) params.country = selCountry.value;
    if (selRegion && selRegion.value) params.region = selRegion.value;
    if (selCity && selCity.value) params.city = selCity.value;
    if (selDistrict && selDistrict.value) params.district = selDistrict.value;
    if (selDenom && selDenom.value) params.denomination = selDenom.value;
    if (selStatus && selStatus.value) params.status = selStatus.value;
    if (inputPastor && inputPastor.value.trim()) params.pastor = inputPastor.value.trim();
    if (state.hasCapacity) params.has_capacity = '1';
    if (inputQ && inputQ.value.trim()) params.q = inputQ.value.trim();
    return params;
  }

  function syncChips() {
    if (chipVerified) chipVerified.classList.toggle('active', selStatus && selStatus.value === 'verifiee');
    if (chipCapacity) chipCapacity.classList.toggle('active', state.hasCapacity);
    if (btnNearby) btnNearby.classList.toggle('active', Boolean(state.near));
  }

  function updateCities() {
    if (!selCity) return;
    const region = selRegion ? selRegion.value : '';
    const current = selCity.value;
    selCity.innerHTML = '<option value="">Toutes les villes</option>';
    const seen = new Set();
    citiesByRegion
      .filter((row) => (!region || row.region === region) && row.city && !seen.has(row.city))
      .forEach((row) => {
        seen.add(row.city);
        selCity.add(new Option(row.city, row.city));
      });
    if ([...selCity.options].some((o) => o.value === current)) selCity.value = current;
    updateDistricts();
  }

  function updateDistricts() {
    if (!selDistrict) return;
    const city = selCity ? selCity.value : '';
    const current = selDistrict.value;
    selDistrict.innerHTML = '<option value="">Tous les quartiers</option>';
    const seen = new Set();
    districtsByCity
      .filter((row) => (!city || row.city === city) && row.district && !seen.has(row.district))
      .forEach((row) => {
        seen.add(row.district);
        selDistrict.add(new Option(row.district, row.district));
      });
    if ([...selDistrict.options].some((o) => o.value === current)) selDistrict.value = current;
  }

  function hydrateFilterSelects(data) {
    if (selCountry && data.countries) {
      data.countries.forEach((c) => {
        if (![...selCountry.options].some((o) => o.value === c)) selCountry.add(new Option(c, c));
      });
    }
    if (selRegion && data.regions) {
      data.regions.forEach((r) => {
        if (![...selRegion.options].some((o) => o.value === r)) selRegion.add(new Option(r, r));
      });
    }
    if (selDenom && data.denominations) {
      data.denominations.forEach((d) => {
        if (![...selDenom.options].some((o) => o.value === d)) selDenom.add(new Option(d, d));
      });
    }
    citiesByRegion = data.cities || [];
    districtsByCity = data.districts || [];
    updateCities();
  }

  async function loadFilters() {
    try {
      const { data } = await axios.get('/api/churches/filters');
      hydrateFilterSelects(data);
    } catch {
      if (window.ChristiciDB) {
        const bundle = await window.ChristiciDB.getBundle();
        if (bundle && bundle.churches) {
          const ch = bundle.churches;
          hydrateFilterSelects({
            countries: [...new Set(ch.map((x) => x.country).filter(Boolean))].sort(),
            regions: [...new Set(ch.map((x) => x.region).filter(Boolean))].sort(),
            cities: ch.filter((x) => x.city).map((x) => ({ region: x.region, city: x.city })),
            districts: ch.filter((x) => x.district).map((x) => ({ city: x.city, district: x.district })),
            denominations: [...new Set(ch.map((x) => x.denomination).filter(Boolean))].sort(),
          });
        }
      }
    }
  }

  async function filterOffline(page) {
    if (!window.ChristiciDB) return null;
    const bundle = await window.ChristiciDB.getBundle();
    if (!bundle || !bundle.churches) return null;
    let items = bundle.churches.slice();
    if (selCountry && selCountry.value) items = items.filter((c) => c.country === selCountry.value);
    if (selRegion && selRegion.value) items = items.filter((c) => c.region === selRegion.value);
    if (selCity && selCity.value) items = items.filter((c) => c.city === selCity.value);
    if (selDistrict && selDistrict.value) items = items.filter((c) => c.district === selDistrict.value);
    if (selDenom && selDenom.value) items = items.filter((c) => c.denomination === selDenom.value);
    if (selStatus && selStatus.value) items = items.filter((c) => c.status === selStatus.value);
    if (state.hasCapacity) items = items.filter((c) => c.capacity != null && Number(c.capacity) > 0);
    if (inputPastor && inputPastor.value.trim()) {
      const p = inputPastor.value.trim().toLowerCase();
      items = items.filter((c) => String(c.pastor_name || '').toLowerCase().includes(p));
    }
    if (inputQ && inputQ.value.trim()) {
      const ql = inputQ.value.trim().toLowerCase();
      items = items.filter((c) =>
        [c.name, c.pastor_name, c.city, c.district, c.address, c.denomination].some((v) => String(v || '').toLowerCase().includes(ql))
      );
    }
    if (state.near) {
      const [lat, lng] = state.near.split(',').map(Number);
      items = items
        .filter((c) => c.latitude != null && c.longitude != null)
        .map((c) => Object.assign({}, c, { distance_km: haversineKm(lat, lng, c.latitude, c.longitude) }))
        .filter((c) => c.distance_km <= 100)
        .sort((a, b) => a.distance_km - b.distance_km);
    }
    const limit = 12;
    const total = items.length;
    const pages = Math.max(1, Math.ceil(total / limit));
    const sliced = items.slice((page - 1) * limit, page * limit);
    return { items: sliced, all: items, total, page, pages, offline: true };
  }

  async function load(page) {
    state.page = page;
    syncChips();
    if (state.view === 'list') grid.innerHTML = C.loading('Recherche des églises…');
    countEl.textContent = '';
    paginationEl.innerHTML = '';

    const params = buildParams(page);
    try {
      const { data } = await axios.get('/api/churches', { params });
      lastItems = data.items || [];
      mapItems = null;
      countEl.textContent = data.total
        ? `${data.total} église${data.total > 1 ? 's' : ''} trouvée${data.total > 1 ? 's' : ''}${state.near ? ' autour de vous' : ''}`
        : '';
      render();
      C.pagination(paginationEl, data.page, data.pages, load);
    } catch {
      const off = await filterOffline(page);
      if (off) {
        lastItems = off.items;
        mapItems = off.all;
        countEl.textContent = `${off.total} église(s) (mode hors ligne)`;
        render();
        C.pagination(paginationEl, off.page, off.pages, load);
      } else {
        grid.innerHTML = C.error();
      }
    }
  }

  async function renderMap() {
    if (typeof L === 'undefined') {
      mapEl.innerHTML = C.error('La carte Leaflet n\u2019est pas disponible.');
      return;
    }
    if (!map) {
      map = L.map('churches-map');
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      markersLayer = L.layerGroup().addTo(map);
    }
    setTimeout(() => map.invalidateSize(), 60);
    markersLayer.clearLayers();

    let pins = mapItems;
    if (!pins) {
      try {
        const params = buildParams(1);
        delete params.page;
        params.limit = 500;
        const res = await axios.get('/api/churches/map', { params });
        pins = res.data.items || lastItems;
      } catch {
        pins = lastItems;
      }
    }

    const withCoords = pins.filter((ch) => ch.latitude != null && ch.longitude != null);
    if (!withCoords.length) {
      map.setView([8.6, 1.0], 7);
      return;
    }
    const bounds = [];
    withCoords.forEach((ch) => {
      const marker = L.marker([ch.latitude, ch.longitude]);
      marker.bindPopup(
        `<strong>${C.escapeHtml(ch.name)}</strong><br>` +
          `${ch.denomination ? C.escapeHtml(ch.denomination) + '<br>' : ''}` +
          `${ch.pastor_name ? 'Pasteur : ' + C.escapeHtml(ch.pastor_name) + '<br>' : ''}` +
          `${ch.capacity ? Number(ch.capacity) + ' places<br>' : ''}` +
          `${[ch.district, ch.city].filter(Boolean).map(C.escapeHtml).join(', ')}<br>` +
          `<a href="/eglises/${encodeURIComponent(ch.slug)}">Voir la fiche →</a>`
      );
      markersLayer.addLayer(marker);
      bounds.push([ch.latitude, ch.longitude]);
    });
    if (state.near) {
      const [lat, lng] = state.near.split(',').map(Number);
      L.circle([lat, lng], { radius: 300, color: '#1d4ed8' }).addTo(markersLayer);
      bounds.push([lat, lng]);
    }
    map.fitBounds(bounds, { padding: [30, 30], maxZoom: 14 });
  }

  function render() {
    if (state.view === 'list') {
      grid.classList.remove('hidden');
      mapEl.classList.add('hidden');
      const emptyMsg = state.near
        ? 'Aucune église répertoriée à moins de 100 km de votre position.'
        : 'Aucune église trouvée pour ces critères.';
      grid.innerHTML = lastItems.length ? lastItems.map((ch) => C.churchCard(ch)).join('') : C.empty(emptyMsg);
    } else {
      grid.classList.add('hidden');
      mapEl.classList.remove('hidden');
      renderMap();
    }
  }

  if (btnToggleFilters && advFilters) {
    btnToggleFilters.addEventListener('click', () => {
      const open = advFilters.classList.toggle('hidden') === false;
      btnToggleFilters.setAttribute('aria-expanded', String(open));
      btnToggleFilters.classList.toggle('active', open);
    });
  }

  if (chipVerified && selStatus) {
    chipVerified.addEventListener('click', () => {
      selStatus.value = selStatus.value === 'verifiee' ? '' : 'verifiee';
      load(1);
    });
  }

  if (chipCapacity) {
    chipCapacity.addEventListener('click', () => {
      state.hasCapacity = !state.hasCapacity;
      load(1);
    });
  }

  const btnList = document.getElementById('view-list');
  const btnMap = document.getElementById('view-map');
  if (btnList && btnMap) {
    btnList.addEventListener('click', () => {
      state.view = 'list';
      btnList.classList.add('active');
      btnMap.classList.remove('active');
      render();
    });
    btnMap.addEventListener('click', () => {
      state.view = 'map';
      btnMap.classList.add('active');
      btnList.classList.remove('active');
      render();
    });
  }

  document.getElementById('btn-filter').addEventListener('click', () => load(1));
  document.getElementById('btn-reset').addEventListener('click', () => {
    if (selCountry) selCountry.value = '';
    if (selRegion) selRegion.value = '';
    if (selDenom) selDenom.value = '';
    if (selStatus) selStatus.value = '';
    if (inputPastor) inputPastor.value = '';
    if (inputQ) inputQ.value = '';
    state.hasCapacity = false;
    state.near = null;
    updateCities();
    geoStatus.classList.add('hidden');
    load(1);
  });

  if (selRegion) selRegion.addEventListener('change', updateCities);
  if (selCity) selCity.addEventListener('change', updateDistricts);
  if (inputQ) inputQ.addEventListener('keydown', (e) => { if (e.key === 'Enter') load(1); });
  if (inputPastor) inputPastor.addEventListener('keydown', (e) => { if (e.key === 'Enter') load(1); });

  btnNearby.addEventListener('click', () => {
    geoStatus.classList.remove('hidden');
    if (!('geolocation' in navigator)) {
      geoStatus.textContent = 'La géolocalisation n\u2019est pas disponible sur cet appareil.';
      return;
    }
    btnNearby.disabled = true;
    geoStatus.textContent = 'Localisation en cours…';
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        btnNearby.disabled = false;
        state.near = `${pos.coords.latitude.toFixed(5)},${pos.coords.longitude.toFixed(5)}`;
        geoStatus.textContent = 'Position trouvée — affichage des églises les plus proches.';
        load(1);
      },
      (err) => {
        btnNearby.disabled = false;
        state.near = null;
        geoStatus.textContent = err.code === 1
          ? 'Géolocalisation refusée : utilisez les filtres par région, ville ou quartier.'
          : 'Position indisponible pour le moment.';
      },
      { timeout: 10000, maximumAge: 300000 }
    );
  });

  const urlParams = new URLSearchParams(location.search);
  if (urlParams.get('q') && inputQ) inputQ.value = urlParams.get('q');
  if (urlParams.get('pastor') && inputPastor) inputPastor.value = urlParams.get('pastor');

  loadFilters().then(() => load(1));
})();
