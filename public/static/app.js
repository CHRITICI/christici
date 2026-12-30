/* ===== Christici — frontend partagé ===== */

// --- Menu mobile accessible (Escape + fermeture clic extérieur + aria-label dynamique) ---
(function initNav() {
  const navToggle = document.getElementById('nav-toggle');
  const navMenu = document.getElementById('nav-menu');
  if (!navToggle || !navMenu) return;

  function setOpen(open) {
    navMenu.classList.toggle('open', open);
    navMenu.classList.toggle('hidden', !open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    navToggle.innerHTML = open ? '<i class="fas fa-xmark text-lg"></i>' : '<i class="fas fa-bars text-lg"></i>';
  }

  navToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(!navMenu.classList.contains('open'));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navMenu.classList.contains('open')) setOpen(false);
  });
  document.addEventListener('click', (e) => {
    if (navMenu.classList.contains('open') && !navMenu.contains(e.target) && !navToggle.contains(e.target)) {
      setOpen(false);
    }
  });
})();

window.Christici = {
  escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str ?? '';
    return div.innerHTML;
  },

  safeUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return null;
    const low = s.toLowerCase();
    if (low.startsWith('javascript:') || low.startsWith('data:') || low.startsWith('vbscript:')) return null;
    if (/^https?:\/\//i.test(s)) return s;
    if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(s)) return 'https://' + s;
    return null;
  },

  parseJson(raw, fallback) {
    try { return JSON.parse(raw || ''); } catch { return fallback; }
  },

  formatDate(iso) {
    if (!iso) return '';
    try {
      return new Date(String(iso).replace(' ', 'T')).toLocaleDateString('fr-FR', {
        day: 'numeric', month: 'long', year: 'numeric',
      });
    } catch { return iso; }
  },

  dateBadge(iso) {
    if (!iso) return '';
    const d = new Date(String(iso).replace(' ', 'T'));
    if (isNaN(d)) return '';
    const day = d.getDate();
    const month = d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '');
    return `<div class="date-badge"><div class="day">${day}</div><div class="month">${month}</div></div>`;
  },

  loading(text) {
    return `<div class="loading-state"><i class="fas fa-circle-notch fa-spin mr-2"></i>${text || 'Chargement…'}</div>`;
  },

  empty(text) {
    return `<div class="empty-state"><i class="fas fa-folder-open text-3xl mb-3 text-slate-300 block"></i><p>${text}</p></div>`;
  },

  error(text) {
    return `<div class="error-state"><i class="fas fa-triangle-exclamation text-2xl mb-2 block"></i><p>${text || 'Une erreur est survenue. Réessayez dans un instant.'}</p></div>`;
  },

  statusBadge(status) {
    const map = {
      verifiee: '<span class="tag tag-green"><i class="fas fa-circle-check mr-1"></i>Vérifiée</span>',
      a_verifier: '<span class="tag tag-slate"><i class="fas fa-hourglass-half mr-1"></i>À vérifier</span>',
      signalee: '<span class="tag tag-red"><i class="fas fa-flag mr-1"></i>Signalée</span>',
    };
    return map[status] || map.a_verifier;
  },

  churchCard(ch) {
    const e = this.escapeHtml;
    const location = [ch.district, ch.city, ch.region].filter(Boolean).map(e).join(' · ');
    const distance = typeof ch.distance_km === 'number'
      ? `<span class="tag tag-green"><i class="fas fa-location-dot mr-1"></i>${ch.distance_km.toFixed(1)} km</span>`
      : '';
    const capTag = ch.capacity != null && Number(ch.capacity) > 0
      ? `<span class="tag tag-amber"><i class="fas fa-users mr-1"></i>${Number(ch.capacity)} places</span>`
      : '';
    const site = this.safeUrl(ch.website);
    const blog = this.safeUrl(ch.blog_url);
    return `
      <article class="entry-card">
        <div class="flex items-start gap-3">
          <div class="entry-icon"><i class="fas fa-church"></i></div>
          <div class="min-w-0 flex-1">
            <h3><a href="/eglises/${encodeURIComponent(ch.slug)}" class="hover:text-blue-700">${e(ch.name)}</a></h3>
            <div class="entry-tags mt-1.5">
              ${this.statusBadge(ch.status)}
              ${ch.denomination ? `<span class="tag tag-blue">${e(ch.denomination)}</span>` : ''}
              ${capTag}
              ${ch.featured ? '<span class="tag tag-amber"><i class="fas fa-star mr-1"></i>À la une</span>' : ''}
              ${distance}
            </div>
          </div>
        </div>
        ${ch.description ? `<p class="entry-desc">${e(ch.description)}</p>` : ''}
        <div class="entry-meta">
          ${ch.pastor_name ? `<span><i class="fas fa-user-tie"></i>${e(ch.pastor_name)}</span>` : ''}
          ${location ? `<span><i class="fas fa-location-dot"></i>${location}</span>` : ''}
          ${ch.service_times ? `<span><i class="fas fa-clock"></i>${e(ch.service_times)}</span>` : ''}
        </div>
        <div class="entry-actions">
          <a href="/eglises/${encodeURIComponent(ch.slug)}"><i class="fas fa-circle-info mr-1"></i>Voir la fiche</a>
          ${site ? `<a href="${e(site)}" target="_blank" rel="noopener noreferrer"><i class="fas fa-arrow-up-right-from-square mr-1"></i>Site web</a>` : ''}
          ${blog ? `<a href="${e(blog)}" target="_blank" rel="noopener noreferrer"><i class="fas fa-blog mr-1"></i>Blog</a>` : ''}
        </div>
      </article>`;
  },

  entryCard(en) {
    const e = this.escapeHtml;
    const grpPath = en.category_grp === 'affaire' ? 'affaires' : 'organisations';
    const location = [en.city, en.region].filter(Boolean).map(e).join(' · ');
    const site = this.safeUrl(en.website);
    const blog = this.safeUrl(en.blog_url);
    return `
      <article class="entry-card">
        <div class="flex items-start gap-3">
          <div class="entry-icon"><i class="fas fa-building"></i></div>
          <div class="min-w-0 flex-1">
            <h3><a href="/${grpPath}/${encodeURIComponent(en.slug)}" class="hover:text-blue-700">${e(en.name)}</a></h3>
            <div class="entry-tags mt-1.5">
              ${this.statusBadge(en.status)}
              ${en.category_name ? `<span class="tag tag-blue">${e(en.category_name)}</span>` : ''}
              ${en.capacity ? `<span class="tag tag-amber"><i class="fas fa-users mr-1"></i>${Number(en.capacity)} places</span>` : ''}
              ${en.featured ? '<span class="tag tag-amber"><i class="fas fa-star mr-1"></i>À la une</span>' : ''}
            </div>
          </div>
        </div>
        ${en.description ? `<p class="entry-desc">${e(en.description)}</p>` : ''}
        <div class="entry-meta">
          ${location ? `<span><i class="fas fa-location-dot"></i>${location}</span>` : ''}
          ${en.opening_hours ? `<span><i class="fas fa-clock"></i>${e(en.opening_hours)}</span>` : ''}
        </div>
        <div class="entry-actions">
          <a href="/${grpPath}/${encodeURIComponent(en.slug)}"><i class="fas fa-circle-info mr-1"></i>Voir la fiche</a>
          ${site ? `<a href="${e(site)}" target="_blank" rel="noopener noreferrer"><i class="fas fa-arrow-up-right-from-square mr-1"></i>Site web</a>` : ''}
          ${blog ? `<a href="${e(blog)}" target="_blank" rel="noopener noreferrer"><i class="fas fa-blog mr-1"></i>Blog</a>` : ''}
        </div>
      </article>`;
  },

  profileCard(p) {
    const e = this.escapeHtml;
    const skills = this.parseJson(p.skills, []);
    const site = this.safeUrl(p.website);
    return `
      <article class="entry-card">
        <div class="flex items-start gap-3">
          <div class="entry-icon"><i class="fas fa-user-check"></i></div>
          <div class="min-w-0 flex-1">
            <h3><a href="/profils/${encodeURIComponent(p.slug)}" class="hover:text-blue-700">${e(p.full_name)}</a></h3>
            ${p.title ? `<p class="text-sm text-slate-500 mt-0.5">${e(p.title)}</p>` : ''}
            <div class="entry-tags mt-1.5">
              ${this.statusBadge(p.status)}
              ${p.category_name ? `<span class="tag tag-blue">${e(p.category_name)}</span>` : ''}
              ${p.available ? '<span class="tag tag-green">Disponible</span>' : ''}
            </div>
          </div>
        </div>
        ${p.bio ? `<p class="entry-desc">${e(p.bio)}</p>` : ''}
        ${skills.length ? `<div class="entry-tags">${skills.slice(0, 4).map((s) => `<span class="tag">${e(s)}</span>`).join('')}</div>` : ''}
        <div class="entry-meta">${p.city ? `<span><i class="fas fa-location-dot"></i>${e(p.city)}</span>` : ''}</div>
        <div class="entry-actions">
          <a href="/profils/${encodeURIComponent(p.slug)}"><i class="fas fa-circle-info mr-1"></i>Voir le profil</a>
          ${site ? `<a href="${e(site)}" target="_blank" rel="noopener noreferrer"><i class="fas fa-arrow-up-right-from-square mr-1"></i>Site / Blog</a>` : ''}
        </div>
      </article>`;
  },

  eventRow(ev) {
    const e = this.escapeHtml;
    return `
      <article class="event-row">
        ${this.dateBadge(ev.start_date)}
        <div class="min-w-0 flex-1">
          <h3 class="font-bold text-slate-900 leading-snug"><a href="/infos/evenements/${encodeURIComponent(ev.slug)}" class="hover:text-blue-700">${e(ev.title)}</a></h3>
          <div class="entry-meta mt-1.5">
            ${ev.event_type ? `<span><i class="fas fa-tag"></i>${e(ev.event_type)}</span>` : ''}
            ${ev.location_name ? `<span><i class="fas fa-location-dot"></i>${e(ev.location_name)}${ev.city ? ', ' + e(ev.city) : ''}</span>` : ''}
            ${ev.capacity ? `<span><i class="fas fa-users"></i>${Number(ev.capacity)} places</span>` : ''}
          </div>
          ${ev.description ? `<p class="entry-desc mt-2">${e(ev.description)}</p>` : ''}
        </div>
      </article>`;
  },

  newsRow(n) {
    const e = this.escapeHtml;
    return `
      <article class="news-row">
        <div class="entry-icon flex-shrink-0"><i class="fas fa-newspaper"></i></div>
        <div class="min-w-0 flex-1">
          <h3 class="font-bold text-slate-900 leading-snug"><a href="/infos/nouvelles/${encodeURIComponent(n.slug)}" class="hover:text-blue-700">${e(n.title)}</a></h3>
          ${n.excerpt ? `<p class="entry-desc mt-1.5">${e(n.excerpt)}</p>` : ''}
          <div class="entry-meta mt-1.5"><span><i class="fas fa-calendar"></i>${this.formatDate(n.created_at)}</span></div>
        </div>
      </article>`;
  },

  jobRow(j) {
    const e = this.escapeHtml;
    const applyUrl = this.safeUrl(j.apply_url);
    return `
      <article class="job-row">
        <div class="entry-icon flex-shrink-0"><i class="fas fa-user-tie"></i></div>
        <div class="min-w-0 flex-1">
          <h3 class="font-bold text-slate-900 leading-snug"><a href="/infos/emplois/${encodeURIComponent(j.slug)}" class="hover:text-blue-700">${e(j.title)}</a></h3>
          <div class="entry-meta mt-1.5">
            ${j.organization ? `<span><i class="fas fa-building"></i>${e(j.organization)}</span>` : ''}
            ${j.city ? `<span><i class="fas fa-location-dot"></i>${e(j.city)}</span>` : ''}
            ${j.contract_type ? `<span><i class="fas fa-file-contract"></i>${e(j.contract_type)}</span>` : ''}
            ${j.deadline ? `<span><i class="fas fa-hourglass-end"></i>Avant le ${this.formatDate(j.deadline)}</span>` : ''}
          </div>
          ${j.description ? `<p class="entry-desc mt-2">${e(j.description)}</p>` : ''}
          <div class="entry-actions mt-2">
            <a href="/infos/emplois/${encodeURIComponent(j.slug)}">Détails</a>
            ${j.apply_email ? `<a href="mailto:${e(j.apply_email)}"><i class="fas fa-envelope mr-1"></i>Postuler</a>` : ''}
            ${applyUrl ? `<a href="${e(applyUrl)}" target="_blank" rel="noopener noreferrer"><i class="fas fa-arrow-up-right-from-square mr-1"></i>Lien offre</a>` : ''}
          </div>
        </div>
      </article>`;
  },

  publicationCard(p) {
    const e = this.escapeHtml;
    const link = this.safeUrl(p.link);
    return `
      <article class="entry-card">
        <div class="flex items-start gap-3">
          <div class="entry-icon"><i class="fas fa-book-open"></i></div>
          <div class="min-w-0">
            <h3><a href="/infos/publications/${encodeURIComponent(p.slug)}" class="hover:text-blue-700">${e(p.title)}</a></h3>
            ${p.author ? `<p class="text-sm text-slate-500 mt-0.5"><i class="fas fa-feather mr-1"></i>${e(p.author)}</p>` : ''}
          </div>
        </div>
        ${p.description ? `<p class="entry-desc">${e(p.description)}</p>` : ''}
        <div class="entry-meta">${p.published_date ? `<span><i class="fas fa-calendar"></i>${this.formatDate(p.published_date)}</span>` : ''}</div>
        <div class="entry-actions">
          <a href="/infos/publications/${encodeURIComponent(p.slug)}">Voir la fiche</a>
          ${link ? `<a href="${e(link)}" target="_blank" rel="noopener noreferrer"><i class="fas fa-arrow-up-right-from-square mr-1"></i>Consulter l'ouvrage</a>` : ''}
        </div>
      </article>`;
  },

  mediaCard(item) {
    const e = this.escapeHtml;
    const meta = this.parseJson(item.metadata, {});
    const labels = { video: 'Vidéo', music: 'Musique', image: 'Image', article: 'Article' };
    const icons = { video: 'fa-video', music: 'fa-music', image: 'fa-image', article: 'fa-pen-nib' };
    const thumb = this.safeUrl(item.thumbnail_url) || '/static/images/media-placeholder.svg';
    const bits = [];
    if (item.speaker_name) bits.push(`<span><i class="fas fa-user mr-1"></i>${e(item.speaker_name)}</span>`);
    if (item.scripture_ref) bits.push(`<span><i class="fas fa-bible mr-1"></i>${e(item.scripture_ref)}</span>`);
    if (item.duration_label || meta.duration) bits.push(`<span><i class="fas fa-clock mr-1"></i>${e(item.duration_label || meta.duration)}</span>`);
    return `
      <article class="media-card" data-type="${e(item.type)}">
        <a href="/medias/${encodeURIComponent(item.slug)}" class="block">
          <div class="thumb">
            <img src="${e(thumb)}" alt="${e(item.title)}" loading="lazy" />
            <span class="type-badge"><i class="fas ${icons[item.type] || 'fa-file'} mr-1"></i>${labels[item.type] || item.type}</span>
          </div>
          <div class="card-body">
            <h3 class="card-title hover:text-blue-700">${e(item.title)}</h3>
            ${item.description ? `<p class="card-desc">${e(item.description)}</p>` : ''}
            ${bits.length ? `<div class="card-meta">${bits.join('')}</div>` : ''}
          </div>
        </a>
      </article>`;
  },

  pagination(container, page, pages, onGo) {
    if (!container) return;
    if (pages <= 1) { container.innerHTML = ''; return; }
    let html = `<button class="page-btn" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="Page précédente"><i class="fas fa-chevron-left"></i></button>`;
    for (let p = 1; p <= pages; p++) {
      if (pages > 7 && Math.abs(p - page) > 2 && p !== 1 && p !== pages) {
        if (!html.endsWith('…')) html += '<span class="self-center text-slate-400">…</span>';
        continue;
      }
      html += `<button class="page-btn ${p === page ? 'active' : ''}" data-page="${p}">${p}</button>`;
    }
    html += `<button class="page-btn" data-page="${page + 1}" ${page >= pages ? 'disabled' : ''} aria-label="Page suivante"><i class="fas fa-chevron-right"></i></button>`;
    container.innerHTML = html;
    container.querySelectorAll('.page-btn[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => onGo(Number(btn.dataset.page)));
    });
  },
};

// --- Page d'accueil : charge l'agrégat /api/home ---
(async function loadHome() {
  if (!document.getElementById('home-churches-grid')) return;
  const C = window.Christici;
  let data = null;
  try {
    const res = await axios.get('/api/home');
    data = res.data;
  } catch (err) {
    console.error(err);
    ['home-churches-grid', 'home-organisations-grid', 'home-profils-grid', 'home-media-grid'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = C.error();
    });
    ['home-events-list', 'home-news-list'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = C.error();
    });
    return;
  }

  const statValues = [
    data.stats.churches,
    data.stats.organisations,
    data.stats.affaires,
    data.stats.profils,
    data.stats.events,
    data.stats.medias,
  ];
  document.querySelectorAll('#stats-grid .stat-card').forEach((card, i) => {
    const num = card.querySelector('.stat-num');
    if (num) num.textContent = statValues[i] ?? 0;
  });

  // Verset du jour
  const verseWrap = document.getElementById('home-daily-verse');
  if (verseWrap) {
    if (data.daily_verse) {
      verseWrap.innerHTML = `
        <div class="bg-blue-50 border border-blue-200 rounded-2xl p-6">
          <div class="flex items-center justify-between gap-2 mb-2 flex-wrap">
            <span class="tag tag-blue"><i class="fas fa-book-bible mr-1"></i>Verset du jour</span>
            <span class="text-xs text-slate-500">${C.escapeHtml(data.daily_verse.translation || 'Louis Segond 1910')}</span>
          </div>
          <blockquote class="text-lg font-semibold text-slate-900 leading-relaxed">«&nbsp;${C.escapeHtml(data.daily_verse.verse_text)}&nbsp;»</blockquote>
          <p class="text-sm font-bold text-blue-800 mt-2">${C.escapeHtml(data.daily_verse.reference)}</p>
        </div>`;
    } else {
      verseWrap.innerHTML = `
        <div class="bg-white border border-slate-200 rounded-2xl p-6 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <span class="tag tag-blue mb-2 inline-block"><i class="fas fa-book-bible mr-1"></i>Verset du jour</span>
            <p class="text-sm text-slate-500">En attente de publication par l’équipe éditoriale.</p>
          </div>
          <a href="/bible" class="btn-ghost-sm text-sm">Voir la rubrique Bible</a>
        </div>`;
    }
  }

  document.getElementById('home-churches-grid').innerHTML = data.churches.length
    ? data.churches.map((ch) => C.churchCard(ch)).join('')
    : C.empty("Aucune église répertoriée pour le moment — vous pouvez en collecter une depuis /collecte.");

  document.getElementById('home-organisations-grid').innerHTML = data.organisations.length
    ? data.organisations.map((o) => C.entryCard(o)).join('')
    : C.empty('Aucune organisation répertoriée pour le moment (en attente de contenu réel).');

  document.getElementById('home-events-list').innerHTML = data.events.length
    ? data.events.map((ev) => C.eventRow(ev)).join('')
    : C.empty('Aucun événement à venir pour le moment.');

  document.getElementById('home-news-list').innerHTML = data.news.length
    ? data.news.map((n) => C.newsRow(n)).join('')
    : C.empty('Aucune nouvelle pour le moment.');

  const jobsEl = document.getElementById('home-jobs-list');
  if (jobsEl) {
    jobsEl.innerHTML = (data.jobs && data.jobs.length)
      ? data.jobs.map((j) => C.jobRow(j)).join('')
      : C.empty("Aucune offre d'emploi pour le moment.");
  }

  const pubsEl = document.getElementById('home-pubs-list');
  if (pubsEl) {
    pubsEl.innerHTML = (data.publications && data.publications.length)
      ? data.publications.map((p) => C.publicationCard(p)).join('')
      : C.empty('Aucune publication en ligne pour le moment.');
  }

  document.getElementById('home-profils-grid').innerHTML = data.profils.length
    ? data.profils.map((p) => C.profileCard(p)).join('')
    : C.empty('Aucun profil répertorié pour le moment.');

  const mediaGrid = document.getElementById('home-media-grid');
  function renderMediaTab(type) {
    const items = (data.media && data.media[type]) || [];
    mediaGrid.innerHTML = items.length
      ? items.map((m) => C.mediaCard(m)).join('')
      : C.empty('Aucun contenu dans cette catégorie pour le moment.');
  }
  document.querySelectorAll('.media-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.media-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      renderMediaTab(tab.dataset.tab);
    });
  });
  renderMediaTab('video');
})();
