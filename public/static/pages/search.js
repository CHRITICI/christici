/* ===== Page Recherche globale (liens directs vers les fiches détaillées + fallback hors ligne) ===== */
(function () {
  const C = window.Christici;
  const form = document.getElementById('search-form');
  const input = document.getElementById('search-input');
  const results = document.getElementById('search-results');

  const SECTIONS = [
    { key: 'churches', title: 'Églises', icon: 'fa-church', link: (r) => `/eglises/${encodeURIComponent(r.slug)}` },
    {
      key: 'directory',
      title: 'Organisations & affaires',
      icon: 'fa-people-group',
      link: (r) => `/${r.kind === 'affaire' ? 'affaires' : 'organisations'}/${encodeURIComponent(r.slug)}`,
    },
    { key: 'profiles', title: 'Profils chrétiens', icon: 'fa-user-check', link: (r) => `/profils/${encodeURIComponent(r.slug)}` },
    { key: 'events', title: 'Événements', icon: 'fa-calendar-days', link: (r) => `/infos/evenements/${encodeURIComponent(r.slug)}` },
    { key: 'news', title: 'Nouvelles', icon: 'fa-newspaper', link: (r) => `/infos/nouvelles/${encodeURIComponent(r.slug)}` },
    { key: 'jobs', title: "Offres d'emploi", icon: 'fa-user-tie', link: (r) => `/infos/emplois/${encodeURIComponent(r.slug)}` },
    { key: 'publications', title: 'Publications', icon: 'fa-book-open', link: (r) => `/infos/publications/${encodeURIComponent(r.slug)}` },
    { key: 'media', title: 'Médias & Messages', icon: 'fa-photo-film', link: (r) => `/medias/${encodeURIComponent(r.slug)}` },
    { key: 'testimonies', title: 'Témoignages', icon: 'fa-hands-praying', link: () => '/temoignages' },
    { key: 'radios', title: 'Radios en ligne', icon: 'fa-radio', link: () => '/radio' },
    { key: 'boutique', title: 'Boutique', icon: 'fa-store', link: () => '/boutique' },
  ];

  function sub(r) {
    return [r.category_name, r.denomination, r.pastor_name ? `Pasteur : ${r.pastor_name}` : null, r.title, r.speaker_name, r.organization, r.author, r.city, r.event_type, r.frequency, r.excerpt]
      .filter(Boolean)
      .map(C.escapeHtml)
      .join(' · ');
  }

  function renderResults(q, data) {
    if (!data.total) {
      results.innerHTML = C.empty(`Aucun résultat pour « ${C.escapeHtml(q)} ». Essayez d\u2019autres mots-clés.`);
      return;
    }
    results.innerHTML = SECTIONS.filter((s) => data.results[s.key] && data.results[s.key].length)
      .map(
        (s) => `
          <section class="mb-8">
            <h2 class="text-lg font-bold text-slate-900 mb-3"><i class="fas ${s.icon} mr-2 text-blue-700"></i>${s.title}</h2>
            <div class="space-y-3">
              ${data.results[s.key]
                .map(
                  (r) => `
                <a href="${s.link(r)}" class="news-row">
                  <div class="min-w-0 flex-1">
                    <h3 class="font-bold text-slate-900">${C.escapeHtml(r.name)}</h3>
                    ${sub(r) ? `<p class="text-sm text-slate-500 mt-1">${sub(r)}</p>` : ''}
                  </div>
                  <i class="fas fa-arrow-right self-center text-slate-400"></i>
                </a>`
                )
                .join('')}
            </div>
          </section>`
      )
      .join('');
  }

  async function runOffline(q) {
    if (!window.ChristiciDB) return null;
    const bundle = await window.ChristiciDB.getBundle();
    if (!bundle) return null;
    const ql = q.toLowerCase();
    const churches = (bundle.churches || [])
      .filter((ch) => [ch.name, ch.pastor_name, ch.city, ch.district, ch.denomination].some((v) => String(v || '').toLowerCase().includes(ql)))
      .slice(0, 12);
    const events = (bundle.events || [])
      .filter((ev) => [ev.title, ev.city, ev.event_type].some((v) => String(v || '').toLowerCase().includes(ql)))
      .map((ev) => Object.assign({ name: ev.title }, ev))
      .slice(0, 8);
    return { results: { churches, events }, total: churches.length + events.length, offline: true };
  }

  async function run(q) {
    results.innerHTML = C.loading('Recherche en cours…');
    try {
      const { data } = await axios.get('/api/search', { params: { q } });
      renderResults(q, data);
    } catch (e) {
      const offlineData = await runOffline(q);
      if (offlineData) {
        renderResults(q, offlineData);
      } else {
        console.error(e);
        results.innerHTML = C.error();
      }
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (q.length >= 2) {
      history.replaceState(null, '', `/recherche?q=${encodeURIComponent(q)}`);
      run(q);
    }
  });

  const params = new URLSearchParams(location.search);
  const q = params.get('q') || '';
  if (q) { input.value = q; run(q); }
})();
