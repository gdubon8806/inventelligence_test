/* ============================================================
   pages/home.js — Página principal (landing page)
   Secciones pedidas en 4.3 (WordPress / landing): presentación,
   problema, funcionalidades, beneficios, demostración y contacto.
   ============================================================ */
(function (App) {
  const { esc, waLink, fmtDate } = App.utils;
  const I = App.icon;

  const heroMock = () => `
    <div class="mock" aria-label="Ejemplo de recomendación del asistente">
      <div class="mock__bar"><span></span><span></span><span></span><em>Inventelligence</em></div>
      <div class="mock__body">
        <div class="mock__head">
          <div><small class="mono">SKU-014 · Tornillería</small><strong>Tornillo drywall 1in (caja 100)</strong></div>
          <span class="badge badge--alto">Riesgo alto</span>
        </div>
        <div class="mock__stats">
          <div><span>Stock actual</span><strong>40</strong></div>
          <div><span>Demanda en 5 días</span><strong>95</strong></div>
          <div><span>Orden sugerida</span><strong class="accent">120</strong></div>
        </div>
        <div class="mock__ai">
          <div class="mock__ai-head">${I('sparkles', 16)} Explicación del asistente</div>
          <p>Vendes unas 19 cajas al día y el proveedor tarda 5 días. Con 40 cajas te alcanza para 2 días: el producto se agotaría antes de que llegue el pedido.</p>
        </div>
        <div class="mock__actions">
          <span class="btn btn--primary btn--sm">${I('check', 16)} Aprobar</span>
          <span class="btn btn--ghost btn--sm">Ajustar</span>
          <span class="mock__note">Pendiente de tu aprobación</span>
        </div>
      </div>
      <div class="mock__float mock__float--a">${I('alert', 16)} 3 productos por agotarse</div>
      <div class="mock__float mock__float--b">${I('money', 16)} L 40,445 inmovilizados</div>
    </div>`;

  function render(view) {
    const C = App.content;

    view.innerHTML = `
      <section class="hero">
        <div class="container hero__grid">
          <div class="hero__text">
            <span class="eyebrow">Software de inventario para pymes de Honduras</span>
            <h1>Controla mejor tu inventario, <span class="hl">anticipa la demanda</span> y toma decisiones inteligentes con IA.</h1>
            <p class="lead">${esc(C.valueProposition)}</p>
            <div class="hero__ctas">
              <a class="btn btn--primary btn--lg" href="#/contacto">${I('calendar', 18)} Solicitar demostración gratuita</a>
              <a class="btn btn--light btn--lg" href="#/demo">${I('play', 18)} Probar la demo</a>
            </div>
            <ul class="hero__trust">
              <li>${I('check', 16)} Solo necesitas un archivo CSV</li>
              <li>${I('check', 16)} Sin conocimientos de estadística</li>
              <li>${I('check', 16)} La decisión siempre es tuya</li>
            </ul>
          </div>
          <div class="hero__visual">${heroMock()}</div>
        </div>
      </section>

      <section class="section" id="problema">
        <div class="container">
          <div class="section__head reveal">
            <span class="eyebrow eyebrow--dark">El problema</span>
            <h2>Dos problemas opuestos que pasan al mismo tiempo</h2>
            <p>Muchas pymes controlan su inventario con hojas de cálculo, cuadernos o la experiencia del encargado. El resultado: productos agotados y mercancía acumulada en la misma bodega.</p>
          </div>
          <div class="grid grid--2">
            ${C.problems.map(p => `
              <article class="problem problem--${p.tone} reveal">
                <div class="problem__icon">${I(p.icon, 26)}</div>
                <h3>${p.title}</h3>
                <p>${p.text}</p>
              </article>`).join('')}
          </div>
          <blockquote class="quote reveal">
            <p>“Yo sé vender, pero no siempre sé cuánto comprar.”</p>
            <footer>Si te suena familiar, el asistente es para ti.</footer>
          </blockquote>
        </div>
      </section>

      <section class="section section--soft" id="como-funciona">
        <div class="container">
          <div class="section__head reveal">
            <span class="eyebrow eyebrow--dark">Cómo funciona</span>
            <h2>De tu archivo CSV a una orden de compra explicada</h2>
            <p>Usamos información que tu negocio ya tiene: ventas, existencias y tiempos de entrega de tus proveedores.</p>
          </div>
          <ol class="steps">
            ${C.steps.map((s, i) => `
              <li class="step reveal">
                <span class="step__num">${i + 1}</span>
                <div class="step__icon">${I(s.icon, 22)}</div>
                <h3>${s.title}</h3>
                <p>${s.text}</p>
              </li>`).join('')}
          </ol>
        </div>
      </section>

      <section class="section" id="funcionalidades">
        <div class="container">
          <div class="section__head reveal">
            <span class="eyebrow eyebrow--dark">Funcionalidades</span>
            <h2>No solo calcula: también te explica</h2>
            <p>Combinamos un pronóstico de demanda con inteligencia artificial generativa para justificar cada recomendación en lenguaje natural.</p>
          </div>
          <div class="grid grid--3">
            ${C.features.map(f => `
              <article class="feature reveal">
                <div class="feature__icon">${I(f.icon, 22)}</div>
                <h3>${f.title}</h3>
                <p>${f.text}</p>
              </article>`).join('')}
          </div>
        </div>
      </section>

      <section class="section section--dark" id="beneficios">
        <div class="container">
          <div class="section__head reveal">
            <span class="eyebrow">Beneficios</span>
            <h2>¿Por qué elegir Inventelligence?</h2>
          </div>
          <div class="grid grid--4">
            ${C.benefits.map(b => `
              <article class="benefit reveal">
                <div class="benefit__icon">${I(b.icon, 24)}</div>
                <h3>${b.title}</h3>
                <p>${b.text}</p>
              </article>`).join('')}
          </div>
        </div>
      </section>

      <section class="section" id="comparacion">
        <div class="container">
          <div class="section__head reveal">
            <span class="eyebrow eyebrow--dark">Comparación</span>
            <h2>Frente a Excel y a los sistemas ERP</h2>
          </div>
          <div class="table-wrap reveal">
            <table class="compare">
              <thead><tr><th>Aspecto</th>${C.comparison.columns.map((c, i) => `<th class="${i === 2 ? 'is-us' : ''}">${c}</th>`).join('')}</tr></thead>
              <tbody>${C.comparison.rows.map(r => `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td><td class="is-us">${I('check', 16)} ${r[3]}</td></tr>`).join('')}</tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="section section--soft" id="soluciones">
        <div class="container">
          <div class="section__head reveal">
            <span class="eyebrow eyebrow--dark">Soluciones</span>
            <h2>Pensado para el comercio hondureño</h2>
            <p>Empezamos en ${App.config.cities} con cuatro tipos de negocio que manejan muchos productos.</p>
          </div>
          <div class="grid grid--4">
            ${C.segments.map(s => `
              <a class="segment-card reveal" href="#/${s.slug}">
                <div class="segment-card__icon">${I(s.icon, 26)}</div>
                <h3>${s.name}</h3>
                <p>${s.why}</p>
                <span class="link">Ver solución ${I('arrow', 16)}</span>
              </a>`).join('')}
          </div>
        </div>
      </section>

      <section class="section" id="demostracion">
        <div class="container">
          <div class="cta-band reveal">
            <div>
              <h2>Míralo funcionando en menos de un minuto</h2>
              <p>Carga datos de ejemplo de una ferretería, farmacia, distribuidora o minimarket y revisa las órdenes sugeridas con su explicación.</p>
            </div>
            <a class="btn btn--light btn--lg" href="#/demo">${I('play', 18)} Abrir la demostración</a>
          </div>
        </div>
      </section>

      <section class="section section--soft" id="preguntas">
        <div class="container container--narrow">
          <div class="section__head reveal">
            <span class="eyebrow eyebrow--dark">Preguntas frecuentes</span>
            <h2>Lo que nos preguntan los dueños de negocio</h2>
          </div>
          <div class="faq reveal">
            ${C.faq.map((f, i) => `
              <details class="faq__item" ${i === 0 ? 'open' : ''}>
                <summary>${f.q}</summary>
                <p>${f.a}</p>
              </details>`).join('')}
          </div>
        </div>
      </section>

      <section class="section" id="blog">
        <div class="container">
          <div class="section__head section__head--row reveal">
            <div>
              <span class="eyebrow eyebrow--dark">Blog</span>
              <h2>Aprende a manejar mejor tu inventario</h2>
            </div>
            <a class="link" href="#/blog">Ver todos los artículos ${I('arrow', 16)}</a>
          </div>
          <div class="grid grid--3">
            ${C.blog.slice(0, 3).map(p => App.pages.blog.card(p)).join('')}
          </div>
        </div>
      </section>

      ${contactSection()}
    `;

    App.leadForm.bind('leadHome');

    App.seo.setJsonLd('faq', {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: C.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    });

    return {
      title: 'Software de inventario para pymes',
      description: 'Inventelligence: te dice qué comprar, cuánto y cuándo, y te explica por qué con inteligencia artificial. Para ferreterías, farmacias, distribuidoras y minimarkets de Honduras.',
    };
  }

  function contactSection(formId = 'leadHome', segment = '') {
    return `
      <section class="section section--contact" id="contacto">
        <div class="container contact">
          <div class="contact__info reveal">
            <span class="eyebrow">Demostración gratuita</span>
            <h2>Pruébalo con los datos de tu negocio</h2>
            <p>En una llamada corta te mostramos el asistente con tu propio inventario, para que veas los resultados antes de decidir.</p>
            <ol class="contact__steps">
              <li><strong>Llenas el formulario</strong><span>Toma menos de un minuto.</span></li>
              <li><strong>Te escribimos por WhatsApp</strong><span>El mismo día hábil, para agendar.</span></li>
              <li><strong>Ves tu orden sugerida</strong><span>Con tus ventas y existencias reales.</span></li>
            </ol>
            <a class="btn btn--wa" href="${waLink('Hola, quiero agendar una demostración de Inventelligence.')}" target="_blank" rel="noopener">${I('chat', 18)} Prefiero escribir por WhatsApp</a>
          </div>
          <div class="reveal">${App.leadForm.render({ id: formId, segment })}</div>
        </div>
      </section>`;
  }

  function destroy() { App.seo.setJsonLd('faq', null); }

  App.pages = App.pages || {};
  App.pages.home = { render, destroy, contactSection };

  // Página de contacto independiente (#/contacto)
  App.pages.contact = {
    render(view) {
      view.innerHTML = `<div class="page-top"></div>${contactSection('leadContact')}
        <section class="section section--soft"><div class="container container--narrow">
          <div class="faq">${App.content.faq.slice(0, 3).map(f => `<details class="faq__item"><summary>${f.q}</summary><p>${f.a}</p></details>`).join('')}</div>
        </div></section>`;
      App.leadForm.bind('leadContact');
      return { title: 'Solicitar demostración gratuita', description: 'Solicita una demostración gratuita de Inventelligence con los datos de tu negocio. Te contactamos por WhatsApp.' };
    },
  };

  App.pages.notFound = {
    render(view) {
      view.innerHTML = `<section class="section"><div class="container container--narrow empty-page">
        <h1>Página no encontrada</h1><p>La dirección que buscas no existe.</p>
        <a class="btn btn--primary" href="#/">Ir al inicio</a></div></section>`;
      return { title: 'Página no encontrada' };
    },
  };
})(window.App = window.App || {});
