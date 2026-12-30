/* Script client pour les rubriques plaquettes : pasteurs, messages, témoignages, ressources, radio, bible, boutique, discussions, contacts */
(function () {
  'use strict';
  const C = window.Christici;
  const e = (s) => C.escapeHtml(s);
  const tag = document.querySelector('script[data-page]');
  const page = tag ? tag.dataset.page : '';

  if (page === 'pasteurs') {
    const grid = document.getElementById('pastors-grid');
    const form = document.getElementById('pastor-search-form');
    const inp = document.getElementById('pastor-q');
    async function load() {
      grid.innerHTML = C.loading('Recherche des pasteurs…');
      try {
        const q = inp.value.trim();
        const params = q ? { q, limit: 24 } : { has_pastor: '1', limit: 24 };
        const res = await axios.get('/api/churches', { params });
        const items = (res.data.items || []).filter((ch) => q || ch.pastor_name);
        grid.innerHTML = items.length
          ? items.map((ch) => C.churchCard(ch)).join('')
          : C.empty("Aucun pasteur répertorié pour cette recherche pour le moment — ajoutez une fiche vérifiable depuis /collecte.");
      } catch {
        grid.innerHTML = C.error();
      }
    }
    form.addEventListener('submit', (ev) => { ev.preventDefault(); load(); });
    load();
  }

  if (page === 'messages') {
    const grid = document.getElementById('messages-grid');
    async function load(cat) {
      grid.innerHTML = C.loading();
      try {
        const res = await axios.get('/api/media', { params: { category: cat, limit: 24 } });
        const items = res.data.items || [];
        grid.innerHTML = items.length
          ? items.map((m) => C.mediaCard(m)).join('')
          : C.empty('Aucun message dans cette rubrique pour le moment (en attente de contenu réel).');
      } catch {
        grid.innerHTML = C.error();
      }
    }
    document.querySelectorAll('[data-msg-cat]').forEach((b) => {
      b.addEventListener('click', () => {
        document.querySelectorAll('[data-msg-cat]').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        load(b.dataset.msgCat);
      });
    });
    load('sermon');
  }

  if (page === 'temoignages') {
    const list = document.getElementById('testimonies-list');
    const form = document.getElementById('testimony-form');
    const msg = document.getElementById('testimony-msg');
    axios.get('/api/community/testimonies').then((res) => {
      const items = res.data.items || [];
      list.innerHTML = items.length
        ? items.map((t) => `
          <article class="detail-card space-y-2">
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <h3 class="font-bold text-slate-900">${e(t.title)}</h3>
              ${C.statusBadge(t.status)}
            </div>
            <p class="text-slate-600 text-sm leading-relaxed whitespace-pre-line">${e(t.content)}</p>
            <p class="text-xs text-slate-400">Par ${e(t.author_name)}${t.city ? ' · ' + e(t.city) : ''} · ${C.formatDate(t.created_at)}</p>
          </article>`).join('')
        : C.empty('Aucun témoignage publié pour le moment.');
    }).catch(() => { list.innerHTML = C.error(); });

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const body = Object.fromEntries(new FormData(form).entries());
      msg.classList.remove('hidden', 'form-ok', 'form-err');
      try {
        await axios.post('/api/community/testimonies', body);
        msg.textContent = 'Merci ! Votre témoignage a été transmis pour modération avant publication.';
        msg.classList.add('form-ok');
        form.reset();
      } catch (err) {
        msg.textContent = (err.response && err.response.data && err.response.data.error) || 'Envoi impossible.';
        msg.classList.add('form-err');
      }
      msg.style.padding = '0.7rem'; msg.style.borderRadius = '0.75rem';
    });
  }

  if (page === 'ressources') {
    const grid = document.getElementById('resources-grid');
    async function load(cat) {
      grid.innerHTML = C.loading();
      try {
        const res = await axios.get('/api/media', { params: { category: cat, limit: 24 } });
        const items = res.data.items || [];
        grid.innerHTML = items.length
          ? items.map((m) => C.mediaCard(m)).join('')
          : C.empty('Aucune ressource disponible pour le moment.');
      } catch { grid.innerHTML = C.error(); }
    }
    document.querySelectorAll('[data-res-cat]').forEach((b) => {
      b.addEventListener('click', () => {
        document.querySelectorAll('[data-res-cat]').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        load(b.dataset.resCat);
      });
    });
    load('film');
  }

  if (page === 'radio') {
    const grid = document.getElementById('radios-grid');
    const bar = document.getElementById('radio-player-bar');
    const audio = document.getElementById('radio-audio');
    const now = document.getElementById('radio-now-playing');
    axios.get('/api/community/radios').then((res) => {
      const items = res.data.items || [];
      if (!items.length) { grid.innerHTML = C.empty('Aucune radio en ligne répertoriée pour le moment.'); return; }
      grid.innerHTML = items.map((r) => `
        <article class="entry-card">
          <div class="flex items-start gap-3">
            <div class="entry-icon"><i class="fas fa-radio"></i></div>
            <div><h3>${e(r.name)}</h3><p class="text-xs text-slate-500">${e([r.frequency, r.city, r.country].filter(Boolean).join(' · '))}</p></div>
          </div>
          ${r.description ? `<p class="entry-desc">${e(r.description)}</p>` : ''}
          <button type="button" class="btn-primary-sm mt-auto" data-play-radio="${e(r.stream_url)}" data-play-name="${e(r.name)}"><i class="fas fa-play mr-2"></i>Écouter</button>
        </article>`).join('');
      grid.querySelectorAll('[data-play-radio]').forEach((b) => {
        b.addEventListener('click', () => {
          bar.classList.remove('hidden');
          now.textContent = 'En direct : ' + b.dataset.playName;
          audio.src = b.dataset.playRadio;
          audio.play().catch(() => {});
        });
      });
    }).catch(() => { grid.innerHTML = C.error(); });
  }

  if (page === 'bible') {
    const cur = document.getElementById('bible-current');
    const arch = document.getElementById('bible-archive');
    axios.get('/api/community/verses').then((res) => {
      const { current, items } = res.data;
      cur.innerHTML = current
        ? `<div class="bg-blue-50 border border-blue-200 rounded-2xl p-6 space-y-2">
             <span class="tag tag-blue">Verset du jour · ${e(current.display_date)}</span>
             <blockquote class="text-xl font-semibold text-slate-900 leading-relaxed">«&nbsp;${e(current.verse_text)}&nbsp;»</blockquote>
             <p class="font-bold text-blue-800">${e(current.reference)} (${e(current.translation)})</p>
             ${current.reflection ? `<p class="text-sm text-slate-600 pt-2">${e(current.reflection)}</p>` : ''}
           </div>`
        : C.empty('Aucun verset publié pour le moment.');
      arch.innerHTML = (items || []).map((v) => `
        <div class="detail-card py-4">
          <div class="text-xs text-slate-400 mb-1">${e(v.display_date)} · ${e(v.reference)}</div>
          <p class="text-slate-700">«&nbsp;${e(v.verse_text)}&nbsp;»</p>
        </div>`).join('');
    }).catch(() => { cur.innerHTML = C.error(); });
  }

  if (page === 'boutique') {
    const grid = document.getElementById('boutique-grid');
    async function load(type) {
      grid.innerHTML = C.loading();
      try {
        const res = await axios.get('/api/community/boutique', { params: type ? { type } : {} });
        const items = res.data.items || [];
        grid.innerHTML = items.length
          ? items.map((b) => {
              const link = C.safeUrl(b.external_url);
              return `<article class="entry-card">
                <h3>${e(b.title)}</h3>
                <div class="entry-tags">${C.statusBadge(b.status)}${b.price_xof ? `<span class="tag tag-amber">${Number(b.price_xof)} FCFA</span>` : ''}</div>
                ${b.description ? `<p class="entry-desc">${e(b.description)}</p>` : ''}
                ${b.seller_name ? `<p class="text-xs text-slate-500">Proposé par ${e(b.seller_name)}</p>` : ''}
                <div class="entry-actions">
                  ${b.contact_phone ? `<a href="tel:${e(b.contact_phone)}"><i class="fas fa-phone mr-1"></i>Contacter</a>` : ''}
                  ${link ? `<a href="${e(link)}" target="_blank" rel="noopener noreferrer">Voir l'offre</a>` : ''}
                </div>
              </article>`;
            }).join('')
          : C.empty('Aucun article en boutique pour le moment.');
      } catch { grid.innerHTML = C.error(); }
    }
    document.querySelectorAll('[data-boutique-type]').forEach((b) => {
      b.addEventListener('click', () => {
        document.querySelectorAll('[data-boutique-type]').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        load(b.dataset.boutiqueType);
      });
    });
    load('');
  }

  if (page === 'discussions') {
    const qp = new URLSearchParams(location.search);
    if (qp.get('target_type')) document.getElementById('d-target-type').value = qp.get('target_type');
    if (qp.get('target_id')) document.getElementById('d-target-id').value = qp.get('target_id');
    if (qp.get('subject')) document.getElementById('d-subject').value = qp.get('subject');

    const form = document.getElementById('discussion-new-form');
    const msg = document.getElementById('d-msg');
    const list = document.getElementById('discussions-list');
    const thread = document.getElementById('discussion-thread');

    async function loadList() {
      try {
        const res = await axios.get('/api/community/discussions');
        const items = res.data.items || [];
        list.innerHTML = items.length
          ? items.map((cv) => `<button type="button" class="w-full text-left border border-slate-200 rounded-xl p-3 hover:border-blue-400" data-open-conv="${cv.id}"><strong>${e(cv.subject)}</strong><div class="text-xs text-slate-500">${e(cv.visitor_name)} · ${e(cv.status)}</div></button>`).join('')
          : '<p class="text-slate-500">Connectez-vous sur <a href="/compte" class="text-blue-700 underline">Mon compte</a> pour suivre vos échanges en direct.</p>';
        list.querySelectorAll('[data-open-conv]').forEach((b) => {
          b.addEventListener('click', () => openThread(b.dataset.openConv));
        });
      } catch {
        list.innerHTML = '<p class="text-slate-500">Discussions privées disponibles après connexion.</p>';
      }
    }

    async function openThread(id) {
      thread.classList.remove('hidden');
      const res = await axios.get(`/api/community/discussions/${id}/messages`);
      const msgs = res.data.messages || [];
      thread.innerHTML = `
        <div class="space-y-2 max-h-72 overflow-y-auto">${msgs.map((m) => `<div class="p-2.5 rounded-xl ${m.sender_role === 'visitor' ? 'bg-slate-100' : 'bg-blue-50'}"><strong>${e(m.sender_name)}</strong><p class="text-slate-700">${e(m.body)}</p></div>`).join('')}</div>
        <form id="reply-form" class="flex gap-2"><input name="body" class="filter-input flex-1" placeholder="Votre réponse…" required /><button type="submit" class="btn-primary-sm">Envoyer</button></form>`;
      document.getElementById('reply-form').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const body = new FormData(ev.target).get('body');
        await axios.post(`/api/community/discussions/${id}/messages`, { body });
        openThread(id);
      });
    }

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const body = Object.fromEntries(new FormData(form).entries());
      msg.classList.remove('hidden', 'form-ok', 'form-err');
      try {
        await axios.post('/api/community/discussions', body);
        msg.textContent = 'Message envoyé !';
        msg.classList.add('form-ok');
        form.reset();
        loadList();
      } catch (err) {
        msg.textContent = (err.response && err.response.data && err.response.data.error) || 'Erreur';
        msg.classList.add('form-err');
      }
      msg.style.padding = '0.7rem'; msg.style.borderRadius = '0.75rem';
    });
    loadList();
  }

  if (page === 'contacts') {
    const form = document.getElementById('contact-form');
    const msg = document.getElementById('contact-msg');
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const body = Object.fromEntries(new FormData(form).entries());
      msg.classList.remove('hidden', 'form-ok', 'form-err');
      try {
        await axios.post('/api/community/contacts', body);
        msg.textContent = 'Merci ! Votre message a bien été transmis à l\u2019équipe Christici.';
        msg.classList.add('form-ok');
        form.reset();
      } catch (err) {
        msg.textContent = (err.response && err.response.data && err.response.data.error) || 'Envoi impossible.';
        msg.classList.add('form-err');
      }
      msg.style.padding = '0.7rem'; msg.style.borderRadius = '0.75rem';
    });
  }
})();
