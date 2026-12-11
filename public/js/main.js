/* ============================================================
   main.js — Punto de entrada: registra las rutas e inicia la app
   ============================================================ */
(function (App) {
  const r = App.router;

  r.add('/', App.pages.home);
  r.add('/contacto', App.pages.contact);
  r.add('/demo', App.pages.demo);
  r.add('/blog', App.pages.blog.list);
  r.add('/blog/:slug', App.pages.blog.post);
  r.add('/panel', App.pages.admin);
  r.add('/ingresar', App.pages.login);
  r.add('/activar', App.pages.activate);
  r.add('/cuenta', App.pages.account);
  r.add('/historial', App.pages.history);
  Object.entries(App.pages.segments).forEach(([slug, page]) => r.add('/' + slug, page));

  // Al iniciar o cerrar sesión, la IA se vuelve a comprobar
  App.auth.onChange(() => App.ai.reset());

  document.addEventListener('DOMContentLoaded', () => {
    App.layout.init();
    r.start();
  });
})(window.App = window.App || {});
