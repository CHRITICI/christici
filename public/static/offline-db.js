/* Stockage IndexedDB hors ligne Christici (file d'envoi terrain, annuaire hors ligne, billets RSVP) */
(function () {
  'use strict';

  const DB_NAME = 'christici-pwa';
  const DB_VERSION = 1;
  let dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('IndexedDB indisponible'));
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains('outbox')) {
          db.createObjectStore('outbox', { keyPath: 'client_uuid' });
        }
        if (!db.objectStoreNames.contains('directory_cache')) {
          db.createObjectStore('directory_cache', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('kv')) {
          db.createObjectStore('kv', { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  function withStore(storeName, mode, fn) {
    return openDb().then(
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(storeName, mode);
          const store = tx.objectStore(storeName);
          const req = fn(store);
          tx.oncomplete = () => resolve(req && req.result !== undefined ? req.result : undefined);
          tx.onerror = () => reject(tx.error);
        })
    );
  }

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'chr-' + Date.now() + '-' + Math.random().toString(16).slice(2, 10);
  }

  window.ChristiciDB = {
    uuid,

    async enqueue(item) {
      const record = Object.assign(
        {
          client_uuid: item.client_uuid || uuid(),
          status: 'pending',
          attempts: 0,
          created_at: new Date().toISOString(),
        },
        item
      );
      await withStore('outbox', 'readwrite', (s) => s.put(record));
      return record;
    },

    async listOutbox() {
      try {
        const items = await withStore('outbox', 'readonly', (s) => s.getAll());
        return (items || []).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
      } catch {
        return [];
      }
    },

    async removeOutbox(clientUuid) {
      await withStore('outbox', 'readwrite', (s) => s.delete(clientUuid));
    },

    async updateOutbox(record) {
      await withStore('outbox', 'readwrite', (s) => s.put(record));
    },

    async saveBundle(bundle) {
      await withStore('directory_cache', 'readwrite', (s) => s.put({ key: 'bundle', value: bundle }));
    },

    async getBundle() {
      try {
        const row = await withStore('directory_cache', 'readonly', (s) => s.get('bundle'));
        return row ? row.value : null;
      } catch {
        return null;
      }
    },

    async setKV(key, value) {
      try {
        await withStore('kv', 'readwrite', (s) => s.put({ key, value }));
      } catch {}
    },

    async getKV(key) {
      try {
        const row = await withStore('kv', 'readonly', (s) => s.get(key));
        return row ? row.value : null;
      } catch {
        return null;
      }
    },
  };
})();
