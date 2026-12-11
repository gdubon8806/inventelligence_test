/* ============================================================
   core/router.js — Enrutador por hash (#/ruta)
   Funciona al abrir index.html con doble clic, sin servidor.
   ============================================================ */
(function (App) {
  const routes = [];
  let current = { path: null, page: null };

  function add(pattern, page) {
    const keys = [];
    const regex = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
    routes.push({ regex, keys, page });
  }

  function parse() {
    const raw = decodeURIComponent(location.hash.slice(1)) || '/';
    const [path, qs] = raw.split('?');
    return { path: path || '/', query: Object.fromEntries(new URLSearchParams(qs || '')) };
  }

  function scrollToSection(id) {
    const el = id && document.getElementById(id);
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 76;
      window.scrollTo({ top, behavior: 'smooth' });
    } else {
      window.scrollTo(0, 0);
    }
  }

  function setActiveNav(path) {
    const section = path.split('/')[1] || 'inicio';
    App.utils.$$('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === section));
  }

  let seq = 0;
  async function resolve() {
    const { path, query } = parse();
    const mine = ++seq;

    // Mismo path y solo cambia la sección: solo desplazarse
    if (path === current.path && query.s) {
      scrollToSection(query.s);
      return;
    }

    let match = null;
    for (const r of routes) {
      const m = path.match(r.regex);
      if (m) {
        const params = {};
        r.keys.forEach((k, i) => { params[k] = m[i + 1]; });
        match = { page: r.page, params };
        break;
      }
    }
    if (!match) match = { page: App.pages.notFound, params: {} };

    // Sesión (se consulta una sola vez) y control de acceso por página
    await App.auth.check();
    if (mine !== seq) return; // el usuario ya navegó a otra página
    if (match.page.requires && !App.auth.can(match.page.requires)) {
      query.next = path;
      query.motivo = App.auth.user ? 'permiso' : 'sesion';
      match = { page: App.pages.login, params: {} };
    }

    if (current.page && current.page.destroy) current.page.destroy();

    const view = document.getElementById('view');
    const meta = match.page.render(view, { params: match.params, query }) || {};
    App.seo.set(meta);
    current = { path, page: match.page };

    document.body.classList.remove('menu-open');
    setActiveNav(path);
    App.analytics.track(path, query);
    requestAnimationFrame(() => scrollToSection(query.s));
    App.layout && App.layout.revealOnScroll();
  }

  // Vuelve a dibujar la página actual (por ejemplo, al iniciar o cerrar sesión)
  function refresh() { current.path = null; resolve(); }

  function go(path) {
    if (location.hash === '#' + path) resolve();
    else location.hash = path;
  }

  function start() {
    window.addEventListener('hashchange', resolve);
    resolve();
  }

  App.router = { add, start, go, parse, refresh };
})(window.App = window.App || {});
