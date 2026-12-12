/* ============================================================
   core/seo.js — SEO on-page (apartado 4.4, acción 2)
   Cada página define un título único con palabra clave + beneficio,
   una descripción y datos estructurados.
   ============================================================ */
(function (App) {
  function setMeta(selector, attr, value) {
    let el = document.head.querySelector(selector);
    if (!el) {
      el = document.createElement('meta');
      const [, key, name] = selector.match(/\[(\w+)="([^"]+)"\]/);
      el.setAttribute(key, name);
      document.head.appendChild(el);
    }
    el.setAttribute(attr, value);
  }

  function set({ title, description }) {
    const full = title ? `${title} | ${App.config.brand}` : App.config.brand;
    document.title = full;
    if (description) {
      setMeta('meta[name="description"]', 'content', description);
      setMeta('meta[property="og:description"]', 'content', description);
    }
    setMeta('meta[property="og:title"]', 'content', full);
  }

  // Datos estructurados (JSON-LD) específicos de cada página
  function setJsonLd(id, data) {
    let el = document.getElementById('ld-' + id);
    if (!data) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('script');
      el.type = 'application/ld+json';
      el.id = 'ld-' + id;
      document.head.appendChild(el);
    }
    el.textContent = JSON.stringify(data);
  }

  App.seo = { set, setJsonLd };
})(window.App = window.App || {});
