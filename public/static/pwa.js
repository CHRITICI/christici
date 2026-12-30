/* Christici PWA — enregistrement Service Worker, installation Android, synchronisation hors ligne */
(function () {
  'use strict';

  const DB = window.ChristiciDB;
  let deferredPrompt = null;
  let syncing = false;

  function ensureStatusBar() {
    let bar = document.getElementById('pwa-status-bar');
    if (bar) return bar;
    bar = document.createElement('div');
    bar.id = 'pwa-status-bar';
    bar.className = 'hidden bg-amber-50 border-b border-amber-200 text-amber-900 text-xs px-4 py-2 flex items-center justify-center gap-3 flex-wrap';
    const header = document.getElementById('site-header');
    if (header && header.parentNode) {
      header.parentNode.insertBefore(bar, header.nextSibling);
    } else {
      document.body.prepend(bar);
    }
    return bar;
  }

  async function refreshBar() {
    if (!DB) return;
    const outbox = await DB.listOutbox();
    const bar = ensureStatusBar();
    const offline = !navigator.onLine;
    if (!offline && outbox.length === 0) {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    if (offline) {
      bar.innerHTML = `<i class="fas fa-wifi"></i><span>Mode hors ligne — les fiches déjà chargées restent consultables${outbox.length ? ` · <strong>${outbox.length}</strong> envoi(s) en attente` : ''}.</span>`;
    } else {
      bar.innerHTML = `<i class="fas fa-cloud-arrow-up text-blue-700"></i><span><strong>${outbox.length}</strong> donnée(s) collectée(s) hors ligne prête(s) à être envoyée(s).</span>` +
        `<button type="button" id="pwa-sync-now" class="px-3 py-1 rounded-full bg-blue-700 text-white font-semibold hover:bg-blue-800">Synchroniser maintenant</button>`;
      const btn = document.getElementById('pwa-sync-now');
      if (btn) btn.addEventListener('click', () => flushOutbox());
    }
  }

  async function flushOutbox() {
    if (!DB || syncing || !navigator.onLine) return { synced: 0 };
    syncing = true;
    let synced = 0;
    try {
      const items = await DB.listOutbox();
      for (const item of items) {
        try {
          const payload = Object.assign({}, item.payload, { client_uuid: item.client_uuid });
          await window.axios.post(item.url, payload);
          await DB.removeOutbox(item.client_uuid);
          synced++;
        } catch (err) {
          if (err && err.isOffline) break;
          // Erreur 4xx (validation) : conserver l'erreur pour affichage utilisateur sans boucler
          if (err && err.response && err.response.status >= 400 && err.response.status < 500) {
            item.status = 'failed';
            item.last_error = (err.response.data && err.response.data.error) || 'Validation refusée';
            await DB.updateOutbox(item);
          } else {
            item.attempts = (item.attempts || 0) + 1;
            await DB.updateOutbox(item);
          }
        }
      }
    } finally {
      syncing = false;
      await refreshBar();
      if (synced > 0) {
        window.dispatchEvent(new CustomEvent('christici:outbox-synced', { detail: { synced } }));
      }
    }
    return { synced };
  }

  async function syncOfflineBundleIfNeeded() {
    if (!DB || !navigator.onLine) return;
    try {
      const existing = await DB.getBundle();
      const stale = !existing || !existing.synced_at || (Date.now() - new Date(existing.synced_at).getTime() > 12 * 3600 * 1000);
      if (!stale) return;
      const res = await window.axios.get('/api/offline/bundle');
      if (res && res.data) await DB.saveBundle(res.data);
    } catch {}
  }

  function showInstallBanner() {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    if (isStandalone || !deferredPrompt) return;
    try {
      const dismissed = Number(localStorage.getItem('christici_install_dismissed') || 0);
      if (dismissed && Date.now() - dismissed < 7 * 86400 * 1000) return;
    } catch {}

    let banner = document.getElementById('pwa-install-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'pwa-install-banner';
      banner.className = 'fixed bottom-20 lg:bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-sm z-50 bg-slate-900 text-white rounded-2xl shadow-2xl p-4 flex items-center gap-3 border border-slate-700';
      banner.innerHTML = `
        <img src="/static/images/icon-192.png" alt="" class="w-11 h-11 rounded-xl flex-shrink-0" />
        <div class="min-w-0 flex-1">
          <p class="font-bold text-sm">Installer Christici</p>
          <p class="text-xs text-slate-300">Accès rapide sur Android, même sans connexion.</p>
        </div>
        <button id="pwa-install-accept" class="px-3.5 py-2 rounded-xl bg-amber-400 text-blue-950 font-bold text-xs flex-shrink-0">Installer</button>
        <button id="pwa-install-close" class="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-white" aria-label="Fermer"><i class="fas fa-xmark"></i></button>
      `;
      document.body.appendChild(banner);
    }

    document.getElementById('pwa-install-accept').onclick = async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice.catch(() => {});
      deferredPrompt = null;
      banner.remove();
    };
    document.getElementById('pwa-install-close').onclick = () => {
      try { localStorage.setItem('christici_install_dismissed', String(Date.now())); } catch {}
      banner.remove();
    };
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    showInstallBanner();
  });

  window.addEventListener('online', () => {
    refreshBar();
    flushOutbox();
    syncOfflineBundleIfNeeded();
  });
  window.addEventListener('offline', refreshBar);

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    navigator.serviceWorker.addEventListener('message', (ev) => {
      if (ev.data && ev.data.type === 'SYNC_OUTBOX') flushOutbox();
    });
  }

  window.ChristiciPWA = {
    flushOutbox,
    refreshBar,
    syncOfflineBundleIfNeeded,
    async requestSync() {
      await refreshBar();
      if ('serviceWorker' in navigator && 'SyncManager' in window) {
        try {
          const reg = await navigator.serviceWorker.ready;
          await reg.sync.register('christici-outbox-sync');
        } catch {}
      }
      if (navigator.onLine) return flushOutbox();
      return { synced: 0 };
    },
  };

  document.addEventListener('DOMContentLoaded', () => {
    refreshBar();
    flushOutbox();
    syncOfflineBundleIfNeeded();
  });
})();
