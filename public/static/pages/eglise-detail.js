/* Fiche détaillée — carte locale Leaflet, réservation de place, signalement / revendication (avec file hors ligne) */
(function () {
  'use strict';
  const C = window.Christici;
  const DB = window.ChristiciDB;

  // Carte Leaflet locale (remplace l'iframe OSM qui casse hors ligne)
  const mapEl = document.getElementById('church-detail-map');
  if (mapEl && typeof L !== 'undefined') {
    const lat = Number(mapEl.dataset.lat);
    const lng = Number(mapEl.dataset.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      const m = L.map('church-detail-map', { scrollWheelZoom: false }).setView([lat, lng], 15);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap',
      }).addTo(m);
      L.marker([lat, lng]).addTo(m).bindPopup(C.escapeHtml(mapEl.dataset.name || 'Église')).openPopup();
    }
  } else if (mapEl) {
    mapEl.innerHTML = '<div class="p-6 text-sm text-slate-500 text-center">Carte hors ligne — utilisez le bouton Itinéraire GPS ci-dessus.</div>';
  }

  function openModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.remove('hidden');
  }
  function closeModals() {
    document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
  }

  document.querySelectorAll('[data-report-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('report-entity-type').value = btn.dataset.entityType || 'church';
      document.getElementById('report-entity-id').value = btn.dataset.entityId || '';
      document.getElementById('report-entity-label').textContent = 'Fiche concernée : ' + (btn.dataset.entityName || '');
      openModal('modal-report');
    });
  });

  document.querySelectorAll('[data-claim-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('claim-entity-type').value = btn.dataset.entityType || 'church';
      document.getElementById('claim-entity-id').value = btn.dataset.entityId || '';
      const label = document.getElementById('claim-entity-label');
      if (label) label.textContent = btn.dataset.entityName || 'cette fiche';
      openModal('modal-claim');
    });
  });

  document.querySelectorAll('[data-reserve-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('reserve-target-type').value = btn.dataset.targetType || 'service_slot';
      document.getElementById('reserve-target-id').value = btn.dataset.targetId || '';
      document.getElementById('reserve-date').value = btn.dataset.occurrenceDate || new Date().toISOString().slice(0, 10);
      document.getElementById('reserve-target-label').textContent = btn.dataset.targetLabel || '';
      openModal('modal-reserve');
    });
  });

  document.querySelectorAll('[data-modal-close]').forEach((btn) => btn.addEventListener('click', closeModals));
  document.querySelectorAll('.modal').forEach((m) => {
    m.addEventListener('click', (ev) => { if (ev.target === m) closeModals(); });
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') closeModals(); });

  function showMsg(el, text, ok) {
    el.innerHTML = text;
    el.classList.remove('hidden', 'form-ok', 'form-err');
    el.classList.add(ok ? 'form-ok' : 'form-err');
    el.style.padding = '0.7rem 0.9rem';
    el.style.borderRadius = '0.75rem';
  }

  async function submitWithOfflineFallback(url, payload, type) {
    const clientUuid = DB ? DB.uuid() : undefined;
    const full = Object.assign({}, payload, clientUuid ? { client_uuid: clientUuid } : {});
    try {
      return await axios.post(url, full);
    } catch (err) {
      if ((err.isOffline || !navigator.onLine) && DB) {
        await DB.enqueue({ client_uuid: clientUuid, type, url, payload: full, label: payload.reason || payload.contact_name || type });
        if (window.ChristiciPWA) await window.ChristiciPWA.requestSync();
        return { queuedOffline: true };
      }
      throw err;
    }
  }

  // Réservation de place (culte ou événement)
  const formReserve = document.getElementById('form-reserve');
  if (formReserve) {
    formReserve.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const msg = document.getElementById('reserve-msg');
      const payload = {
        target_type: document.getElementById('reserve-target-type').value,
        target_id: Number(document.getElementById('reserve-target-id').value),
        occurrence_date: document.getElementById('reserve-date').value,
        attendee_name: document.getElementById('reserve-name').value.trim(),
        attendee_contact: document.getElementById('reserve-contact').value.trim(),
        seats: Number(document.getElementById('reserve-seats').value) || 1,
        client_uuid: DB ? DB.uuid() : undefined,
      };
      try {
        const res = await axios.post('/api/capacity/reserve', payload);
        const r = res.data.reservation;
        if (DB && r) {
          const list = (await DB.getKV('local_bookings')) || [];
          list.unshift(r);
          await DB.setKV('local_bookings', list.slice(0, 20));
        }
        showMsg(
          msg,
          `Place réservée ! Votre code d'entrée : <strong class="text-lg tracking-wider">${C.escapeHtml(r.booking_code)}</strong> (${r.seats} place(s), le ${C.escapeHtml(r.occurrence_date)}).`,
          true
        );
        formReserve.reset();
      } catch (err) {
        showMsg(msg, C.escapeHtml((err.response && err.response.data && err.response.data.error) || 'Réservation impossible.'), false);
      }
    });
  }

  const formReport = document.getElementById('form-report');
  if (formReport) {
    formReport.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const msg = document.getElementById('report-msg');
      const payload = {
        entity_type: document.getElementById('report-entity-type').value,
        entity_id: Number(document.getElementById('report-entity-id').value) || null,
        reason: document.getElementById('report-reason').value,
        details: document.getElementById('report-details').value,
        reporter_email: document.getElementById('report-email').value,
      };
      try {
        const res = await submitWithOfflineFallback('/api/reports', payload, 'report');
        showMsg(
          msg,
          res.queuedOffline
            ? 'Signalement enregistré hors ligne — il sera envoyé dès le retour du réseau.'
            : 'Merci ! Votre signalement a été transmis à notre équipe.',
          true
        );
        formReport.reset();
        setTimeout(closeModals, 1800);
      } catch (err) {
        showMsg(msg, C.escapeHtml((err.response && err.response.data && err.response.data.error) || 'Erreur lors de l\u2019envoi.'), false);
      }
    });
  }

  const formClaim = document.getElementById('form-claim');
  if (formClaim) {
    formClaim.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const msg = document.getElementById('claim-msg');
      const payload = {
        entity_type: document.getElementById('claim-entity-type').value,
        entity_id: Number(document.getElementById('claim-entity-id').value) || null,
        contact_name: document.getElementById('claim-name').value,
        contact_email: document.getElementById('claim-email').value,
        contact_phone: document.getElementById('claim-phone').value,
        role_in_entity: document.getElementById('claim-role').value,
        message: document.getElementById('claim-message').value,
      };
      try {
        const res = await submitWithOfflineFallback('/api/claims', payload, 'claim');
        showMsg(
          msg,
          res.queuedOffline
            ? 'Demande enregistrée hors ligne — elle sera envoyée dès le retour du réseau.'
            : 'Demande envoyée ! Notre équipe vous contactera pour valider votre identité.',
          true
        );
        formClaim.reset();
        setTimeout(closeModals, 2000);
      } catch (err) {
        showMsg(msg, C.escapeHtml((err.response && err.response.data && err.response.data.error) || 'Erreur lors de l\u2019envoi.'), false);
      }
    });
  }
})();
