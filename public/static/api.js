/* Client HTTP léger basé sur fetch() — remplace le CDN Axios pour le mode hors ligne PWA */
(function () {
  'use strict';

  function buildUrl(url, params) {
    if (!params || typeof params !== 'object') return url;
    const usp = new URLSearchParams();
    Object.keys(params).forEach((k) => {
      const v = params[k];
      if (v !== undefined && v !== null && v !== '') usp.set(k, String(v));
    });
    const qs = usp.toString();
    if (!qs) return url;
    return url + (url.includes('?') ? '&' : '?') + qs;
  }

  async function request(method, url, body, config) {
    const cfg = config || {};
    const fullUrl = buildUrl(url, cfg.params);
    const headers = Object.assign({}, cfg.headers || {});
    const init = {
      method,
      credentials: 'same-origin',
      headers,
    };

    if (body !== undefined && method !== 'GET' && method !== 'HEAD') {
      if (typeof FormData !== 'undefined' && body instanceof FormData) {
        init.body = body;
      } else {
        if (!headers['Content-Type']) headers['Content-Type'] = 'application/json';
        init.body = typeof body === 'string' ? body : JSON.stringify(body);
      }
    }

    let res;
    try {
      res = await fetch(fullUrl, init);
    } catch (netErr) {
      const err = new Error('Erreur réseau');
      err.isOffline = true;
      err.cause = netErr;
      throw err;
    }

    const ct = res.headers.get('content-type') || '';
    const data = ct.includes('application/json')
      ? await res.json().catch(() => null)
      : await res.text().catch(() => null);

    if (!res.ok) {
      const err = new Error((data && data.error) || 'HTTP ' + res.status);
      err.response = { status: res.status, data };
      throw err;
    }

    return { status: res.status, data };
  }

  window.axios = {
    get: (url, config) => request('GET', url, undefined, config),
    delete: (url, config) => request('DELETE', url, undefined, config),
    post: (url, data, config) => request('POST', url, data, config),
    put: (url, data, config) => request('PUT', url, data, config),
  };
})();
