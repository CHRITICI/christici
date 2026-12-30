/* ===== Page Infos — événements, nouvelles, emplois, publications (avec liens vers fiches détaillées) ===== */
(function () {
  const C = window.Christici;

  async function fill(id, url, render, emptyText) {
    const el = document.getElementById(id);
    if (!el) return;
    try {
      const { data } = await axios.get(url, { params: { limit: 12 } });
      el.innerHTML = data.items.length ? data.items.map(render).join('') : C.empty(emptyText);
    } catch (e) {
      console.error(e);
      el.innerHTML = C.error();
    }
  }

  fill('events-grid', '/api/infos/events', (ev) => `
    <article class="entry-card">
      <div class="entry-tags">
        ${ev.event_type ? `<span class="tag tag-blue">${C.escapeHtml(ev.event_type)}</span>` : ''}
        ${ev.capacity ? `<span class="tag tag-amber"><i class="fas fa-users mr-1"></i>${Number(ev.capacity)} places</span>` : ''}
      </div>
      <h3><a href="/infos/evenements/${encodeURIComponent(ev.slug)}" class="hover:text-blue-700">${C.escapeHtml(ev.title)}</a></h3>
      <div class="entry-meta">
        <span><i class="fas fa-calendar-days"></i>${C.formatDate(ev.start_date)}</span>
        ${ev.location_name ? `<span><i class="fas fa-location-dot"></i>${C.escapeHtml(ev.location_name)}${ev.city ? ', ' + C.escapeHtml(ev.city) : ''}</span>` : ''}
      </div>
      ${ev.description ? `<p class="entry-desc">${C.escapeHtml(ev.description)}</p>` : ''}
      <div class="entry-actions"><a href="/infos/evenements/${encodeURIComponent(ev.slug)}">Détails &amp; réservation →</a></div>
    </article>`, 'Aucun événement à venir pour le moment.');

  fill('news-grid', '/api/infos/news', (n) => C.newsRow(n), 'Aucune nouvelle pour le moment.');
  fill('jobs-list', '/api/infos/jobs', (j) => C.jobRow(j), 'Aucune offre d\u2019emploi pour le moment.');
  fill('publications-grid', '/api/infos/publications', (p) => C.publicationCard(p), 'Aucune publication pour le moment.');
})();
