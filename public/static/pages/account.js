/* Page Mon compte / Mon espace — auth + gestion capacité & compteur tactile + créneaux + fiches revendiquées */
(function () {
  'use strict';
  const C = window.Christici;
  const DB = window.ChristiciDB;
  const $ = (id) => document.getElementById(id);
  const e = (s) => C.escapeHtml(s);

  const elLoading = $('account-loading');
  const elLogged = $('account-logged');
  const elGuest = $('account-guest');
  if (!elLoading || !elLogged || !elGuest) return;

  const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  let dash = null;
  let activeTab = 'counter';
  let currentUser = null;

  function showMsg(el, text, ok) {
    el.textContent = text;
    el.classList.remove('hidden', 'form-ok', 'form-err');
    el.classList.add(ok ? 'form-ok' : 'form-err');
    el.style.padding = '0.6rem 0.8rem';
    el.style.borderRadius = '0.7rem';
  }

  function renderLogged(user) {
    currentUser = user;
    elLoading.classList.add('hidden');
    elGuest.classList.add('hidden');
    elLogged.classList.remove('hidden');
    $('account-name').textContent = user.name;
    $('account-email').textContent = user.email;
    const roleEl = $('account-role');
    roleEl.textContent = user.role === 'admin' ? 'Administrateur' : 'Membre / Responsable';
    roleEl.className = 'tag mt-1 inline-block ' + (user.role === 'admin' ? 'tag-amber' : 'tag-blue');
    if (user.role === 'admin') $('account-admin-link').classList.remove('hidden');
    loadDashboard();
  }

  function renderGuest() {
    elLoading.classList.add('hidden');
    elLogged.classList.add('hidden');
    elGuest.classList.remove('hidden');
  }

  async function loadDashboard() {
    const panel = $('my-panel');
    panel.innerHTML = C.loading('Chargement de votre espace…');
    try {
      const res = await axios.get('/api/my/dashboard');
      dash = res.data;
      renderTab();
    } catch {
      panel.innerHTML = C.error('Impossible de charger vos fiches pour le moment.');
    }
  }

  function buildTargets() {
    if (!dash) return [];
    const list = [];
    (dash.slots || []).forEach((s) => {
      const ch = (dash.churches || []).find((x) => x.id === s.church_id);
      list.push({
        type: 'service_slot',
        id: s.id,
        label: `${ch ? ch.name + ' — ' : ''}${s.label} (${DAYS[s.day_of_week]} ${s.start_time})`,
        capacity: s.capacity ?? ch?.capacity ?? null,
      });
    });
    (dash.churches || []).forEach((ch) => {
      list.push({ type: 'church', id: ch.id, label: `${ch.name} (capacité générale)`, capacity: ch.capacity });
    });
    (dash.events || []).forEach((ev) => {
      list.push({ type: 'event', id: ev.id, label: `Événement : ${ev.title}`, capacity: ev.capacity, date: String(ev.start_date).slice(0, 10) });
    });
    return list;
  }

  function renderTab() {
    if (!dash) return;
    document.querySelectorAll('#my-tabs .admin-tab').forEach((b) => b.classList.toggle('active', b.dataset.myTab === activeTab));
    if (activeTab === 'counter') return renderCounter();
    if (activeTab === 'entities') return renderEntities();
    if (activeTab === 'events') return renderEvents();
    if (activeTab === 'activity') return renderActivity();
  }

  async function renderCounter() {
    const panel = $('my-panel');
    const targets = buildTargets();
    if (!targets.length) {
      panel.innerHTML = `
        <div class="detail-card text-center space-y-4">
          <i class="fas fa-church text-4xl text-blue-200"></i>
          <h3 class="font-bold text-lg text-slate-900">Aucune fiche revendiquée pour le moment</h3>
          <p class="text-sm text-slate-500 max-w-md mx-auto">
            Pour utiliser le compteur d'accueil en direct et gérer les places assises d'une église, revendiquez sa fiche dans l'annuaire ou créez-en une.
          </p>
          <div class="flex flex-wrap justify-center gap-3">
            <a href="/eglises" class="btn-primary-sm"><i class="fas fa-church mr-2"></i>Trouver mon église</a>
            <a href="/collecte" class="btn-ghost-sm"><i class="fas fa-plus mr-2"></i>Collecter une fiche</a>
          </div>
        </div>`;
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    panel.innerHTML = `
      <div class="detail-card space-y-5">
        <div class="grid sm:grid-cols-3 gap-3">
          <div class="sm:col-span-2">
            <label class="filter-label" for="cnt-target">Culte / Église / Événement</label>
            <select id="cnt-target" class="filter-input">
              ${targets.map((t, idx) => `<option value="${idx}">${e(t.label)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="filter-label" for="cnt-date">Date</label>
            <input id="cnt-date" type="date" class="filter-input" value="${today}" />
          </div>
        </div>

        <div id="cnt-live" class="bg-slate-50 border border-slate-200 rounded-2xl p-5"></div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button type="button" data-delta="1" class="counter-tap-btn bg-blue-700 text-white hover:bg-blue-800">+1 personne</button>
          <button type="button" data-delta="5" class="counter-tap-btn bg-teal-600 text-white hover:bg-teal-700">+5 personnes</button>
          <button type="button" data-delta="-1" class="counter-tap-btn bg-white border border-slate-300 text-slate-700 hover:bg-slate-100">-1 correction</button>
          <div class="flex gap-1.5">
            <input id="cnt-exact" type="number" min="0" max="500000" class="filter-input" placeholder="Exact" />
            <button type="button" id="cnt-set-btn" class="btn-primary-sm flex-shrink-0">OK</button>
          </div>
        </div>

        <div id="cnt-rsvp-wrap" class="border-t border-slate-200 pt-5 space-y-3 hidden">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <h3 class="font-bold text-slate-900"><i class="fas fa-ticket mr-2 text-blue-700"></i>Inscrits / Contrôle d'entrée</h3>
            <input id="cnt-rsvp-search" type="search" class="filter-input sm:w-64" placeholder="Nom ou code CHR-…" />
          </div>
          <div id="cnt-rsvp-list" class="space-y-2"></div>
        </div>
      </div>`;

    const selTarget = $('cnt-target');
    const inpDate = $('cnt-date');
    let localHeadcount = 0;

    async function refreshStatus() {
      const t = targets[Number(selTarget.value)];
      if (!t) return;
      const date = inpDate.value || today;
      const liveEl = $('cnt-live');
      try {
        const res = await axios.get('/api/capacity/status', {
          params: { target_type: t.type, target_id: t.id, date },
        });
        const s = res.data;
        localHeadcount = s.headcount;
        const pct = s.occupancy_pct;
        const barColor = pct != null && pct >= 95 ? 'bg-red-500' : pct != null && pct >= 75 ? 'bg-amber-500' : 'bg-emerald-500';
        liveEl.innerHTML = `
          <div class="grid grid-cols-3 gap-3 text-center mb-4">
            <div class="bg-white rounded-xl p-3 border border-slate-200">
              <div class="text-2xl sm:text-3xl font-extrabold text-blue-700">${s.headcount}</div>
              <div class="text-xs text-slate-500">Présents</div>
            </div>
            <div class="bg-white rounded-xl p-3 border border-slate-200">
              <div class="text-2xl sm:text-3xl font-extrabold text-amber-600">${s.reserved_seats}</div>
              <div class="text-xs text-slate-500">Réservés</div>
            </div>
            <div class="bg-white rounded-xl p-3 border border-slate-200">
              <div class="text-2xl sm:text-3xl font-extrabold text-slate-900">${s.remaining != null ? s.remaining : '—'}</div>
              <div class="text-xs text-slate-500">${s.capacity != null ? 'Restants / ' + s.capacity : 'Sans plafond'}</div>
            </div>
          </div>
          ${pct != null ? `<div class="w-full h-3 bg-slate-200 rounded-full overflow-hidden"><div class="h-full ${barColor}" style="width:${pct}%"></div></div>` : ''}`;
      } catch {
        liveEl.innerHTML = `<div class="text-center"><div class="text-3xl font-extrabold text-blue-700">${localHeadcount}</div><p class="text-xs text-slate-500">Mode hors ligne — les appuis sont enregistrés localement</p></div>`;
      }

      if (t.type === 'service_slot' || t.type === 'event') {
        $('cnt-rsvp-wrap').classList.remove('hidden');
        loadRsvps(t, date);
      } else {
        $('cnt-rsvp-wrap').classList.add('hidden');
      }
    }

    async function loadRsvps(t, date) {
      const listEl = $('cnt-rsvp-list');
      try {
        const res = await axios.get('/api/my/capacity/reservations', {
          params: { target_type: t.type, target_id: t.id, date },
        });
        const all = res.data.items || [];
        const draw = () => {
          const q = ($('cnt-rsvp-search').value || '').trim().toLowerCase();
          const rows = q
            ? all.filter((r) => r.booking_code.toLowerCase().includes(q) || r.attendee_name.toLowerCase().includes(q))
            : all;
          if (!rows.length) {
            listEl.innerHTML = '<p class="text-sm text-slate-400">Aucune réservation pour cette date.</p>';
            return;
          }
          listEl.innerHTML = rows
            .map(
              (r) => `
            <div class="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2 flex-wrap">
              <div>
                <p class="font-bold text-slate-900">${e(r.attendee_name)} <span class="tag tag-blue ml-1">${e(r.booking_code)}</span></p>
                <p class="text-xs text-slate-500">${r.seats} place(s) · ${e(r.attendee_contact)} · Statut : ${e(r.status)}</p>
              </div>
              ${
                r.status === 'confirmed'
                  ? `<button type="button" class="btn-near text-sm" data-checkin-code="${e(r.booking_code)}"><i class="fas fa-check mr-1"></i>Valider arrivée</button>`
                  : `<span class="tag ${r.status === 'checked_in' ? 'tag-green' : 'tag-red'}">${r.status === 'checked_in' ? 'Arrivé' : 'Annulé'}</span>`
              }
            </div>`
            )
            .join('');
          listEl.querySelectorAll('[data-checkin-code]').forEach((b) => {
            b.addEventListener('click', async () => {
              await axios.post(`/api/capacity/reservations/${encodeURIComponent(b.dataset.checkinCode)}/checkin`);
              refreshStatus();
            });
          });
        };
        $('cnt-rsvp-search').oninput = draw;
        draw();
      } catch {
        listEl.innerHTML = '<p class="text-xs text-slate-400">Liste des inscrits indisponible hors ligne.</p>';
      }
    }

    async function sendCount(mode, value) {
      const t = targets[Number(selTarget.value)];
      if (!t) return;
      const date = inpDate.value || today;
      const clientUuid = DB ? DB.uuid() : 'cnt-' + Date.now();
      const payload = { target_type: t.type, target_id: t.id, occurrence_date: date, mode, value, client_uuid: clientUuid };
      try {
        await axios.post('/api/capacity/checkin', payload);
        refreshStatus();
      } catch (err) {
        if ((err.isOffline || !navigator.onLine) && DB) {
          localHeadcount = mode === 'set' ? Math.max(0, value) : Math.max(0, localHeadcount + value);
          await DB.enqueue({ client_uuid: clientUuid, type: 'checkin', url: '/api/capacity/checkin', payload, label: `Comptage ${t.label}` });
          if (window.ChristiciPWA) await window.ChristiciPWA.requestSync();
          refreshStatus();
        } else {
          alert((err.response && err.response.data && err.response.data.error) || 'Erreur de comptage');
        }
      }
    }

    selTarget.addEventListener('change', () => {
      const t = targets[Number(selTarget.value)];
      if (t && t.date) inpDate.value = t.date;
      refreshStatus();
    });
    inpDate.addEventListener('change', refreshStatus);
    panel.querySelectorAll('[data-delta]').forEach((b) => b.addEventListener('click', () => sendCount('delta', Number(b.dataset.delta))));
    $('cnt-set-btn').addEventListener('click', () => {
      const v = Number($('cnt-exact').value);
      if (Number.isInteger(v) && v >= 0) sendCount('set', v);
    });

    if (targets[0] && targets[0].date) inpDate.value = targets[0].date;
    refreshStatus();
  }

  function renderEntities() {
    const panel = $('my-panel');
    const churches = dash.churches || [];
    const slots = dash.slots || [];
    const dirs = dash.directory || [];
    const profs = dash.profiles || [];

    if (!churches.length && !dirs.length && !profs.length) {
      panel.innerHTML = C.empty('Vous ne gérez encore aucune fiche. Revendiquez votre église/organisation depuis sa page détaillée.');
      return;
    }

    panel.innerHTML = churches
      .map((ch) => {
        const chSlots = slots.filter((s) => s.church_id === ch.id);
        return `
        <div class="detail-card mb-6 space-y-5">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <h3 class="font-bold text-lg text-slate-900"><i class="fas fa-church mr-2 text-blue-700"></i>${e(ch.name)}</h3>
            <a href="/eglises/${e(ch.slug)}" class="link-more text-sm">Voir la fiche publique →</a>
          </div>
          <form class="my-church-form grid sm:grid-cols-2 gap-3" data-church-id="${ch.id}">
            <div><label class="filter-label">Pasteur</label><input name="pastor_name" class="filter-input" value="${e(ch.pastor_name || '')}" /></div>
            <div><label class="filter-label">Téléphone</label><input name="phone" class="filter-input" value="${e(ch.phone || '')}" /></div>
            <div><label class="filter-label">Site web</label><input name="website" class="filter-input" value="${e(ch.website || '')}" /></div>
            <div><label class="filter-label">Blog</label><input name="blog_url" class="filter-input" value="${e(ch.blog_url || '')}" /></div>
            <div><label class="filter-label">Capacité d'accueil (places)</label><input name="capacity" type="number" min="1" class="filter-input" value="${ch.capacity ?? ''}" /></div>
            <div><label class="filter-label">Horaires résumés</label><input name="service_times" class="filter-input" value="${e(ch.service_times || '')}" /></div>
            <div class="sm:col-span-2 flex items-center gap-3">
              <button type="submit" class="btn-primary-sm"><i class="fas fa-save mr-2"></i>Enregistrer les modifications</button>
              <span class="my-save-msg text-sm"></span>
            </div>
          </form>

          <div class="border-t border-slate-100 pt-4">
            <h4 class="font-bold text-sm text-slate-900 mb-3">Créneaux de culte &amp; Réservations</h4>
            <div class="space-y-2 mb-4">
              ${
                chSlots.length
                  ? chSlots
                      .map(
                        (s) => `
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2">
                  <span class="text-sm"><strong>${e(s.label)}</strong> — ${DAYS[s.day_of_week]} à ${e(s.start_time)}${s.capacity ? ` (${s.capacity} places)` : ''}${s.rsvp_enabled ? ' · RSVP actif' : ''}</span>
                  <button type="button" class="page-btn text-red-500" data-del-slot="${s.id}" title="Supprimer"><i class="fas fa-trash"></i></button>
                </div>`
                      )
                      .join('')
                  : '<p class="text-xs text-slate-400">Aucun créneau configuré.</p>'
              }
            </div>
            <form class="my-slot-form grid sm:grid-cols-5 gap-2 items-end" data-church-id="${ch.id}">
              <div><label class="filter-label">Nom du culte</label><input name="label" class="filter-input" required placeholder="1er Culte" /></div>
              <div><label class="filter-label">Jour</label><select name="day_of_week" class="filter-input">${DAYS.map((d, i) => `<option value="${i}">${d}</option>`).join('')}</select></div>
              <div><label class="filter-label">Heure</label><input name="start_time" class="filter-input" required placeholder="08:00" /></div>
              <div><label class="filter-label">Places</label><input name="capacity" type="number" min="1" class="filter-input" placeholder="300" /></div>
              <div class="flex gap-2 items-center">
                <label class="text-xs flex items-center gap-1"><input type="checkbox" name="rsvp_enabled" checked /> RSVP</label>
                <button type="submit" class="btn-near text-sm flex-1">Ajouter</button>
              </div>
            </form>
          </div>
        </div>`;
      })
      .join('') +
      dirs
        .map(
          (d) => `<div class="detail-card mb-4 flex items-center justify-between"><div><strong>${e(d.name)}</strong><p class="text-xs text-slate-500">${e(d.category_name || '')} · ${e(d.city || '')}</p></div><a href="/${d.category_grp === 'affaire' ? 'affaires' : 'organisations'}/${e(d.slug)}" class="link-more text-sm">Voir →</a></div>`
        )
        .join('') +
      profs
        .map(
          (p) => `<div class="detail-card mb-4 flex items-center justify-between"><div><strong>${e(p.full_name)}</strong><p class="text-xs text-slate-500">${e(p.category_name || '')} · ${e(p.city || '')}</p></div><a href="/profils/${e(p.slug)}" class="link-more text-sm">Voir →</a></div>`
        )
        .join('');

    panel.querySelectorAll('.my-church-form').forEach((f) => {
      f.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const fd = new FormData(f);
        const body = Object.fromEntries(fd.entries());
        const msg = f.querySelector('.my-save-msg');
        try {
          await axios.put(`/api/my/churches/${f.dataset.churchId}`, body);
          msg.textContent = 'Enregistré !';
          msg.className = 'my-save-msg text-sm text-emerald-700 font-semibold';
          loadDashboard();
        } catch (err) {
          msg.textContent = (err.response && err.response.data && err.response.data.error) || 'Erreur';
          msg.className = 'my-save-msg text-sm text-red-600';
        }
      });
    });

    panel.querySelectorAll('.my-slot-form').forEach((f) => {
      f.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const fd = new FormData(f);
        try {
          await axios.post(`/api/my/churches/${f.dataset.churchId}/slots`, {
            label: fd.get('label'),
            day_of_week: Number(fd.get('day_of_week')),
            start_time: fd.get('start_time'),
            capacity: fd.get('capacity') || null,
            rsvp_enabled: fd.get('rsvp_enabled') ? 1 : 0,
          });
          loadDashboard();
        } catch (err) {
          alert((err.response && err.response.data && err.response.data.error) || 'Erreur créneau');
        }
      });
    });

    panel.querySelectorAll('[data-del-slot]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!confirm('Supprimer ce créneau ?')) return;
        await axios.delete(`/api/my/slots/${b.dataset.delSlot}`);
        loadDashboard();
      });
    });
  }

  function renderEvents() {
    const panel = $('my-panel');
    const churches = dash.churches || [];
    const events = dash.events || [];
    const canCreate = currentUser.role === 'admin' || churches.length > 0 || (dash.directory || []).length > 0;

    panel.innerHTML = `
      <div class="space-y-6">
        ${
          canCreate
            ? `<form id="my-event-form" class="detail-card grid sm:grid-cols-2 gap-3">
                <h3 class="sm:col-span-2 font-bold text-slate-900">Publier un événement avec capacité</h3>
                <div><label class="filter-label">Titre *</label><input name="title" class="filter-input" required /></div>
                <div><label class="filter-label">Date de début *</label><input name="start_date" type="date" class="filter-input" required /></div>
                <div><label class="filter-label">Lieu</label><input name="location_name" class="filter-input" placeholder="Nom du lieu" /></div>
                <div><label class="filter-label">Ville</label><input name="city" class="filter-input" placeholder="Lomé…" /></div>
                <div><label class="filter-label">Capacité (places)</label><input name="capacity" type="number" min="1" class="filter-input" placeholder="Optionnel" /></div>
                ${
                  churches.length
                    ? `<div><label class="filter-label">Église liée</label><select name="church_id" class="filter-input"><option value="">—</option>${churches.map((c) => `<option value="${c.id}">${e(c.name)}</option>`).join('')}</select></div>`
                    : ''
                }
                <div class="sm:col-span-2"><label class="filter-label">Description</label><textarea name="description" rows="2" class="filter-input"></textarea></div>
                <div class="sm:col-span-2"><button type="submit" class="btn-primary-sm"><i class="fas fa-calendar-plus mr-2"></i>Publier l'événement</button></div>
              </form>`
            : '<div class="detail-card text-sm text-slate-500">Revendiquez d\u2019abord une église/organisation pour publier directement, ou proposez un événement depuis <a href="/collecte" class="text-blue-700 underline">/collecte</a>.</div>'
        }
        <div class="space-y-3">
          ${events.length ? events.map((ev) => C.eventRow(ev)).join('') : C.empty('Aucun événement créé.')}
        </div>
      </div>`;

    const evForm = $('my-event-form');
    if (evForm) {
      evForm.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const body = Object.fromEntries(new FormData(evForm).entries());
        try {
          await axios.post('/api/my/events', body);
          loadDashboard();
        } catch (err) {
          alert((err.response && err.response.data && err.response.data.error) || 'Erreur création événement');
        }
      });
    }
  }

  async function renderActivity() {
    const panel = $('my-panel');
    const localBookings = DB ? (await DB.getKV('local_bookings')) || [] : [];
    const mergedBookings = [...(dash.reservations || [])];
    localBookings.forEach((lb) => {
      if (!mergedBookings.some((b) => b.booking_code === lb.booking_code)) mergedBookings.push(lb);
    });

    panel.innerHTML = `
      <div class="space-y-6">
        <div class="detail-card">
          <h3 class="detail-title">Mes réservations de places</h3>
          ${
            mergedBookings.length
              ? `<div class="space-y-2">${mergedBookings
                  .map(
                    (b) => `<div class="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <p class="font-bold text-slate-900">${e(b.title || b.target_type)} <span class="tag tag-blue ml-1">${e(b.booking_code)}</span></p>
                        <p class="text-xs text-slate-500">${e(b.occurrence_date)} · ${b.seats} place(s) · Statut : ${e(b.status)}</p>
                      </div>
                    </div>`
                  )
                  .join('')}</div>`
              : '<p class="text-sm text-slate-500">Aucune réservation enregistrée.</p>'
          }
        </div>
        <div class="detail-card">
          <h3 class="detail-title">Mes revendications &amp; collectes</h3>
          ${
            (dash.claims || []).length || (dash.submissions || []).length
              ? `<div class="space-y-2">${(dash.claims || [])
                  .map((cl) => `<div class="border border-slate-200 rounded-xl p-3 text-sm">Revendication : <strong>${e(cl.entity_name || cl.entity_type)}</strong> — <span class="tag">${e(cl.status)}</span></div>`)
                  .join('')}${(dash.submissions || [])
                  .map((s) => `<div class="border border-slate-200 rounded-xl p-3 text-sm">Collecte : <strong>${e(s.name)}</strong> (${e(s.kind)}) — <span class="tag">${e(s.status)}</span></div>`)
                  .join('')}</div>`
              : '<p class="text-sm text-slate-500">Aucune demande en cours.</p>'
          }
        </div>
      </div>`;
  }

  document.querySelectorAll('#my-tabs .admin-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.myTab;
      renderTab();
    });
  });

  axios
    .get('/api/auth/me')
    .then((res) => {
      if (res.data && res.data.user) renderLogged(res.data.user);
      else renderGuest();
    })
    .catch(() => renderGuest());

  const tabLogin = $('tab-login');
  const tabRegister = $('tab-register');
  const formLogin = $('form-login');
  const formRegister = $('form-register');

  tabLogin.addEventListener('click', () => {
    tabLogin.classList.add('active'); tabRegister.classList.remove('active');
    formLogin.classList.remove('hidden'); formRegister.classList.add('hidden');
  });
  tabRegister.addEventListener('click', () => {
    tabRegister.classList.add('active'); tabLogin.classList.remove('active');
    formRegister.classList.remove('hidden'); formLogin.classList.add('hidden');
  });

  formLogin.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const msg = $('login-msg');
    try {
      const res = await axios.post('/api/auth/login', {
        email: $('login-email').value.trim(),
        password: $('login-password').value,
      });
      showMsg(msg, 'Connexion réussie, bienvenue !', true);
      renderLogged(res.data.user);
    } catch (err) {
      showMsg(msg, (err.response && err.response.data && err.response.data.error) || 'Connexion impossible.', false);
    }
  });

  formRegister.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const msg = $('register-msg');
    try {
      const res = await axios.post('/api/auth/register', {
        name: $('register-name').value.trim(),
        email: $('register-email').value.trim(),
        password: $('register-password').value,
      });
      showMsg(msg, 'Compte créé, vous êtes connecté !', true);
      renderLogged(res.data.user);
    } catch (err) {
      showMsg(msg, (err.response && err.response.data && err.response.data.error) || 'Inscription impossible.', false);
    }
  });

  $('btn-logout').addEventListener('click', async () => {
    try { await axios.post('/api/auth/logout'); } catch {}
    renderGuest();
  });
})();
