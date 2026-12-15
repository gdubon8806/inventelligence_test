/* ============================================================
   core/analytics.js — Medición básica del sitio (KPIs 4.6)
   Registra visitas y su origen (Meta, TikTok, orgánico, etc.)
   para calcular la tasa de conversión del formulario. Con servidor
   se guardan en Firestore; sin servidor, en el navegador.
   Los anuncios deben enlazar con ?utm_source=meta o ?utm_source=tiktok
   (por ejemplo: index.html#/?utm_source=meta).
   ============================================================ */
(function (App) {
  const KEY = 'analytics';
  const SESSION_KEY = 'aii:session';
  const MAX_VIEWS = 3000;

  const SOURCE_LABEL = {
    meta: 'Meta Ads (Facebook / Instagram)',
    tiktok: 'TikTok',
    organico: 'Búsqueda orgánica (SEO)',
    google_ads: 'Google Ads',
    whatsapp: 'WhatsApp',
    referido: 'Otros sitios',
    directo: 'Directo',
    ejemplo: 'Datos de ejemplo',
  };

  function detectSource(query) {
    const utm = (query.utm_source || '').toLowerCase();
    const medium = (query.utm_medium || '').toLowerCase();
    if (utm) {
      if (/facebook|instagram|meta|fb|ig/.test(utm)) return 'meta';
      if (/tiktok/.test(utm)) return 'tiktok';
      if (/whatsapp|wa/.test(utm)) return 'whatsapp';
      if (/google/.test(utm)) return /cpc|ads|paid/.test(medium) ? 'google_ads' : 'organico';
      return 'referido';
    }
    if (query.fbclid) return 'meta';
    if (query.ttclid) return 'tiktok';
    const ref = document.referrer || '';
    if (!ref || ref.includes(location.host)) return 'directo';
    if (/google\.|bing\.|yahoo\.|duckduckgo\./.test(ref)) return 'organico';
    if (/facebook\.|instagram\./.test(ref)) return 'meta';
    if (/tiktok\./.test(ref)) return 'tiktok';
    return 'referido';
  }

  function getSession(query) {
    let session = null;
    let isNew = false;
    try { session = JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch (e) { /* nada */ }
    if (!session) {
      isNew = true;
      session = { id: App.utils.uid(), source: detectSource(query), start: Date.now() };
      try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch (e) { /* nada */ }
    }
    return { session, isNew };
  }

  function track(path, query = {}) {
    // El panel interno del equipo no cuenta como visita del público
    if (path.startsWith('/panel')) return;
    const { session, isNew } = getSession(query);

    // Con servidor, la visita se guarda en la base de datos (Firestore)
    if (App.auth && App.auth.online) {
      fetch(App.config.apiBase + '/visitas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        keepalive: true,
        body: JSON.stringify({ path, fuente: session.source, nueva: isNew, mes: App.utils.monthKey() }),
      }).catch(() => { /* la medición nunca debe romper la página */ });
      return;
    }

    // Sin servidor (doble clic): se guarda en este navegador
    App.store.update(KEY, { sessions: [], views: [] }, data => {
      if (isNew) data.sessions.push(session);
      data.views.push({ path, s: session.id, t: Date.now() });
      if (data.sessions.length > MAX_VIEWS) data.sessions = data.sessions.slice(-MAX_VIEWS);
      if (data.views.length > MAX_VIEWS) data.views = data.views.slice(-MAX_VIEWS);
      return data;
    });
  }

  function currentSource() {
    try {
      const s = JSON.parse(sessionStorage.getItem(SESSION_KEY));
      return s ? s.source : 'directo';
    } catch (e) { return 'directo'; }
  }

  // Estadísticas de un mes (AAAA-MM). Con servidor se leen de la base de datos.
  async function stats(month) {
    if (App.auth && App.auth.online) return App.auth.api('/trafico/' + month);
    const data = App.store.get(KEY, { sessions: [], views: [] });
    const inMonth = t => App.utils.monthKey(new Date(t)) === month;
    const sessions = data.sessions.filter(s => inMonth(s.start));
    const views = data.views.filter(v => inMonth(v.t));
    const bySource = {};
    sessions.forEach(s => { bySource[s.source] = (bySource[s.source] || 0) + 1; });
    const byPage = {};
    views.forEach(v => { byPage[v.path] = (byPage[v.path] || 0) + 1; });
    return { sessions: sessions.length, views: views.length, bySource, byPage };
  }

  async function reset(month) {
    if (App.auth && App.auth.online) return App.auth.api('/trafico/' + month, { method: 'DELETE' });
    App.store.remove(KEY);
  }

  App.analytics = { track, currentSource, stats, reset, SOURCE_LABEL };
})(window.App = window.App || {});
