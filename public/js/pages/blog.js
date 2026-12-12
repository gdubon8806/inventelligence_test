/* ============================================================
   pages/blog.js — Blog (marketing de contenidos y SEO informativo)
   Cada artículo responde una búsqueda de la Tabla 3 y enlaza a la
   demostración (enlaces internos, acción 2 de SEO).
   ============================================================ */
(function (App) {
  const { esc, fmtDate } = App.utils;
  const I = App.icon;

  const card = p => `
    <a class="post-card reveal" href="#/blog/${p.slug}">
      <span class="tag">${esc(p.pillar)}</span>
      <h3>${esc(p.title)}</h3>
      <p>${esc(p.description)}</p>
      <span class="post-card__meta">${fmtDate(p.date + 'T12:00:00')} · ${p.readTime} min de lectura</span>
    </a>`;

  const list = {
    render(view) {
      view.innerHTML = `
        <section class="hero hero--small">
          <div class="container">
            <span class="eyebrow">Blog</span>
            <h1>Inventario sin complicaciones</h1>
            <p class="lead">Consejos prácticos para dueños y encargados de compras: cuándo pedir, cuánto comprar y cómo evitar el dinero estancado en bodega.</p>
          </div>
        </section>
        <section class="section">
          <div class="container grid grid--2">${App.content.blog.map(card).join('')}</div>
        </section>`;
      return { title: 'Blog sobre control de inventario', description: 'Artículos prácticos sobre control de inventario para pymes: punto de reorden, cuánto pedir al proveedor, exceso de inventario y plantillas en Excel.' };
    },
  };

  const post = {
    render(view, { params }) {
      const p = App.content.blog.find(b => b.slug === params.slug);
      if (!p) return App.pages.notFound.render(view);
      const more = App.content.blog.filter(b => b.slug !== p.slug).slice(0, 2);
      view.innerHTML = `
        <article class="post">
          <header class="hero hero--small">
            <div class="container container--narrow">
              <nav class="crumbs"><a href="#/">Inicio</a> / <a href="#/blog">Blog</a></nav>
              <span class="tag tag--light">${esc(p.pillar)}</span>
              <h1>${esc(p.title)}</h1>
              <p class="lead">${esc(p.description)}</p>
              <p class="post__meta">${fmtDate(p.date + 'T12:00:00', { day: 'numeric', month: 'long', year: 'numeric' })} · ${p.readTime} min de lectura</p>
            </div>
          </header>
          <div class="section">
            <div class="container container--narrow post__body">
              ${p.body}
              <div class="post__cta">
                <h3>¿Quieres que el asistente haga este cálculo por ti?</h3>
                <p>Prueba la demostración con datos de ejemplo o solicita una demo con tus propios datos.</p>
                <div class="hero__ctas">
                  <a class="btn btn--primary" href="#/demo">${I('play', 18)} Probar la demo</a>
                  <a class="btn btn--ghost" href="#/contacto">Solicitar demostración</a>
                </div>
              </div>
            </div>
          </div>
        </article>
        <section class="section section--soft">
          <div class="container">
            <div class="section__head"><h2>Sigue leyendo</h2></div>
            <div class="grid grid--2">${more.map(card).join('')}</div>
          </div>
        </section>`;

      App.seo.setJsonLd('article', {
        '@context': 'https://schema.org', '@type': 'BlogPosting',
        headline: p.title, description: p.description, datePublished: p.date,
        author: { '@type': 'Organization', name: App.config.brand },
      });
      return { title: p.title, description: p.description };
    },
    destroy() { App.seo.setJsonLd('article', null); },
  };

  App.pages.blog = { list, post, card };
})(window.App = window.App || {});
