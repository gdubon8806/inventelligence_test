/* ============================================================
   pages/segment.js — Páginas por segmento (SEO por segmento)
   URL corta y descriptiva, p. ej. #/control-inventario-ferreteria
   ============================================================ */
(function (App) {
  const { esc } = App.utils;
  const I = App.icon;

  function make(segment) {
    return {
      render(view) {
        const others = App.content.segments.filter(s => s.id !== segment.id);
        view.innerHTML = `
          <section class="hero hero--small">
            <div class="container">
              <nav class="crumbs" aria-label="Ruta"><a href="#/">Inicio</a> / <a href="#/?s=soluciones">Soluciones</a> / <span>${segment.name}</span></nav>
              <div class="seg-hero">
                <div class="seg-hero__icon">${I(segment.icon, 34)}</div>
                <div>
                  <h1>${esc(segment.title)}</h1>
                  <p class="lead">${esc(segment.intro)}</p>
                  <div class="hero__ctas">
                    <a class="btn btn--primary btn--lg" href="#/demo?datos=${segment.id}">${I('play', 18)} Ver demo con datos de ${segment.name.toLowerCase()}</a>
                    <a class="btn btn--light btn--lg" href="#/${segment.slug}?s=contacto">Solicitar demostración</a>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section class="section">
            <div class="container grid grid--2 seg-body">
              <div class="reveal">
                <h2>¿Te pasa esto en tu ${segment.name.toLowerCase().replace(/s$/, '')}?</h2>
                <ul class="pain-list">${segment.pains.map(p => `<li>${I('alert', 18)}<span>${esc(p)}</span></li>`).join('')}</ul>
                <p class="muted"><strong>Por qué es prioritario:</strong> ${esc(segment.why)}</p>
              </div>
              <div class="reveal">
                <h2>Cómo te ayuda el asistente</h2>
                <ul class="gain-list">
                  <li>${I('check', 18)}<span>Te avisa qué productos se agotarán antes de que llegue el proveedor.</span></li>
                  <li>${I('check', 18)}<span>Calcula cuánto pedir de cada producto según su demanda y tiempo de entrega.</span></li>
                  <li>${I('check', 18)}<span>Marca la mercancía que se está acumulando y cuánto dinero tiene inmovilizado.</span></li>
                  <li>${I('check', 18)}<span>Explica cada recomendación en lenguaje sencillo. Tú apruebas o ajustas.</span></li>
                </ul>
                <div class="chips-static">${segment.examples.map(e => `<span>${esc(e)}</span>`).join('')}</div>
              </div>
            </div>
          </section>

          <section class="section section--soft">
            <div class="container">
              <div class="section__head reveal"><h2>Funciona igual para otros negocios</h2></div>
              <div class="grid grid--3">
                ${others.map(s => `
                  <a class="segment-card reveal" href="#/${s.slug}">
                    <div class="segment-card__icon">${I(s.icon, 24)}</div>
                    <h3>${s.name}</h3><p>${s.why}</p>
                    <span class="link">Ver solución ${I('arrow', 16)}</span>
                  </a>`).join('')}
              </div>
            </div>
          </section>

          ${App.pages.home.contactSection('leadSeg', segment.name)}
        `;
        App.leadForm.bind('leadSeg');
        return {
          title: segment.title,
          description: `${segment.title}: anticipa la demanda, evita productos agotados y mercancía acumulada. ${segment.why} Demostración gratuita.`,
        };
      },
    };
  }

  App.pages.segments = Object.fromEntries(App.content.segments.map(s => [s.slug, make(s)]));
})(window.App = window.App || {});
