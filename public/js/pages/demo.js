/* ============================================================
   pages/demo.js — Inventelligence
   Flujo completo de la sección 4.1:
   1. Cargar CSV  2. Validar y pronosticar  3. Detectar riesgos
   4. Explicación con IA  5. El usuario aprueba, ajusta o rechaza
   Los datos, decisiones e historial de órdenes se guardan en el navegador.
   ============================================================ */
(function (App) {
  const { $, $$, esc, fmt, money, fmtDateTime, uid, toCsv, download, toast } = App.utils;
  const I = App.icon;

  const RISK = {
    alto: { label: 'Riesgo alto', color: 'var(--alto)' },
    medio: { label: 'Pedir pronto', color: 'var(--medio)' },
    exceso: { label: 'Posible exceso', color: 'var(--exceso)' },
    ok: { label: 'Sin acción', color: 'var(--ok)' },
  };
  const DECISION = { pendiente: 'Pendiente', aprobada: 'Aprobada', ajustada: 'Ajustada', rechazada: 'Rechazada' };

  const S = {
    products: [], results: [], decisions: {}, sourceName: '',
    params: { ...App.forecast.DEFAULT_PARAMS },
    filter: 'todos', query: '', sort: null,
  };
  let typingTimer = null;

  /* ---------------- Persistencia (Firestore, a través de la API) ---------------- */
  // Vista previa = visitante sin cuenta: solo datos de ejemplo y sin guardar nada
  const preview = () => !App.auth.user;
  const api = (...args) => App.auth.api(...args);

  // Resumen que se guarda con cada análisis y se muestra en "Mis análisis"
  function summary() {
    const r = S.results;
    const c = k => r.filter(x => x.risk === k).length;
    return {
      productos: r.length, alto: c('alto'), medio: c('medio'), exceso: c('exceso'), ok: c('ok'),
      aprobadas: S.results.filter(x => ['aprobada', 'ajustada'].includes((S.decisions[x.sku] || {}).decision)).length,
      valorSugerido: r.reduce((s, x) => s + (x.orderValue || 0), 0),
      valorInmovilizado: r.reduce((s, x) => s + (x.excessValue || 0), 0),
    };
  }

  // Los cambios (decisiones, parámetros) se guardan un momento después del último clic
  const pushChanges = App.utils.debounce(() => {
    if (preview() || !S.analysisId) return;
    api('/analisis/' + S.analysisId, { method: 'PATCH', body: { params: S.params, decisions: S.decisions, resumen: summary() } })
      .catch(e => toast('No se pudieron guardar los cambios: ' + e.message, 'info'));
  }, 700);
  function persist() { if (!preview()) pushChanges(); }

  // Cada archivo cargado se guarda como un análisis nuevo en el historial del usuario
  async function createAnalysis(fuente) {
    if (preview()) return;
    try {
      const { id } = await api('/analisis', { method: 'POST', body: {
        archivo: S.sourceName, fuente, params: S.params, products: S.products, decisions: S.decisions, resumen: summary(),
      } });
      S.analysisId = id;
      S.createdAt = new Date().toISOString();
      renderKpis();
      toast('Análisis guardado en “Mis análisis”.');
    } catch (e) {
      toast('No se pudo guardar el análisis: ' + e.message, 'info');
    }
  }

  // Abre un análisis del historial (?analisis=<id>) o el último que el usuario trabajó
  async function restore(query) {
    if (preview()) return false;
    try {
      const { analisis } = query.analisis
        ? await api('/analisis/' + encodeURIComponent(query.analisis))
        : await api('/analisis/ultimo');
      if (!analisis) return false;
      Object.assign(S, {
        analysisId: analisis.id, products: analisis.products, decisions: analisis.decisions || {},
        params: { ...S.params, ...analisis.params }, sourceName: analisis.archivo, createdAt: analisis.createdAt,
      });
      return true;
    } catch (e) {
      toast(e.status === 404 ? 'Ese análisis ya no existe.' : 'No se pudo abrir el análisis: ' + e.message, 'info');
      return false;
    }
  }

  async function loadOrders() {
    if (preview()) return;
    try { S.orders = (await api('/ordenes')).ordenes; } catch (e) { S.orders = []; }
    if ($('#historyBox')) renderHistory();
  }

  const dec = r => S.decisions[r.sku] || { decision: 'pendiente', qty: r.suggestedOrder };
  const approved = () => S.results.filter(r => ['aprobada', 'ajustada'].includes(dec(r).decision) && dec(r).qty > 0);

  /* ---------------- Plantilla de la página ---------------- */
  function template() {
    const samples = Object.entries(App.sampleData).map(([key, d]) =>
      `<button class="sample-btn" data-sample="${key}" type="button">${I(d.icon, 20)}<span>${d.label}</span></button>`).join('');
    return `
      <section class="app-head">
        <div class="container">
          <div class="app-head__row">
            <div>
              <nav class="crumbs"><a href="#/">Inicio</a> / <span>Demostración</span></nav>
              <h1>Inventelligence</h1>
              <p>${App.auth.user ? `Hola, ${esc(App.auth.user.name.split(' ')[0])}. ` : ''}Carga tus datos y descubre qué comprar, cuánto y cuándo. Tú tienes la última palabra.</p>
            </div>
            <div class="app-head__actions">
              ${App.auth.user ? `<a class="btn btn--light btn--sm" href="#/historial">${I('clock', 16)} Mis análisis</a>` : ''}
              <span class="ai-pill" id="aiStatus">${I('sparkles', 16)} Comprobando IA…</span>
            </div>
          </div>
          <ol class="stepper" id="stepper">
            <li data-step="1">Cargar datos</li><li data-step="2">Revisar riesgos</li><li data-step="3">Decidir</li><li data-step="4">Orden de compra</li>
          </ol>
        </div>
      </section>

      <div class="container app">
        <section class="card" id="loadCard">
          <div class="card__head">
            <h2><span class="num">1</span> Carga tus datos</h2>
            <a class="link" href="data/plantilla_inventario.csv" download>${I('download', 16)} Descargar plantilla CSV</a>
          </div>
          ${preview() ? `
          <div class="preview-banner">
            <div class="preview-banner__icon">${I('eye', 22)}</div>
            <div><strong>Estás en la vista previa</strong><p>Explora el asistente con datos de ejemplo. Para cargar tu propio inventario, usar la IA generativa, guardar órdenes y el modo bodega con realidad aumentada, necesitas una cuenta.</p></div>
            <div class="actions"><a class="btn btn--primary btn--sm" href="#/contacto">Solicitar demostración</a><a class="btn btn--ghost btn--sm" href="#/ingresar?next=/demo">Ingresar</a></div>
          </div>` : ''}
          <div class="load-grid">
            <label class="dropzone ${preview() ? 'dropzone--locked' : ''}" id="dropzone">
              ${preview() ? `<span class="lock-badge">${I('shield', 14)} Disponible con tu cuenta</span>` : '<input type="file" id="fileInput" accept=".csv,text/csv" hidden />'}
              <span class="dropzone__icon">${I('upload', 28)}</span>
              <strong>Arrastra tu archivo CSV aquí</strong>
              <span>o haz clic para seleccionarlo</span>
              <small>Columnas: sku, producto, categoria, stock_actual, lead_time_dias, costo_unitario, sem1…sem8</small>
            </label>
            <div class="load-side">
              <h3>¿No tienes un archivo a mano?</h3>
              <p class="muted small">Prueba con datos de ejemplo de un negocio:</p>
              <div class="samples">${samples}</div>
              <details class="params" id="paramsBox">
                <summary>${I('sliders', 16)} Parámetros del cálculo</summary>
                <label>Nivel de servicio
                  <select id="pService">
                    <option value="90">90 % · menos colchón</option>
                    <option value="95">95 % · recomendado</option>
                    <option value="98">98 % · más colchón</option>
                  </select>
                </label>
                <label>Días entre revisiones de inventario
                  <input type="number" id="pReview" min="1" max="60" />
                </label>
                <label>Considerar exceso a partir de (días de cobertura)
                  <input type="number" id="pExcess" min="15" max="365" />
                </label>
                <label>Redondear pedidos a múltiplos de
                  <select id="pPack"><option value="1">1 unidad</option><option value="5">5 unidades</option><option value="10">10 unidades</option><option value="12">12 (docena)</option></select>
                </label>
              </details>
            </div>
          </div>
          <div id="messages" class="messages" aria-live="polite"></div>
        </section>

        <div id="results" hidden>
          <div class="results-bar">
            <p><strong id="srcName"></strong> <span class="muted" id="srcInfo"></span></p>
            <button class="btn btn--ghost btn--sm" id="btnReset" type="button">${I('refresh', 16)} Cargar otros datos</button>
          </div>

          <div class="kpis">
            <div class="kpi"><span class="kpi__label">Productos analizados</span><span class="kpi__value" id="kTotal">0</span></div>
            <div class="kpi kpi--alto"><span class="kpi__label">Riesgo alto de quiebre</span><span class="kpi__value" id="kAlto">0</span><span class="kpi__sub">Se agotan antes de la entrega</span></div>
            <div class="kpi kpi--medio"><span class="kpi__label">Pedir en esta revisión</span><span class="kpi__value" id="kMedio">0</span><span class="kpi__sub">No llegan a la próxima revisión</span></div>
            <div class="kpi kpi--exceso"><span class="kpi__label">Posible exceso</span><span class="kpi__value" id="kExceso">0</span><span class="kpi__sub" id="kExcesoV"></span></div>
            <div class="kpi kpi--primary"><span class="kpi__label">Valor de órdenes sugeridas</span><span class="kpi__value kpi__value--sm" id="kValor">L 0</span><span class="kpi__sub" id="kValorN"></span></div>
          </div>

          <div class="grid grid--charts">
            <section class="card">
              <div class="card__head"><h2>Estado del inventario</h2></div>
              <div id="chartDonut"></div>
            </section>
            <section class="card">
              <div class="card__head">
                <h2>¿Alcanza hasta que llegue el proveedor?</h2>
                <span class="chart-key"><i class="key-bar"></i> días de cobertura <i class="key-line"></i> días de entrega</span>
              </div>
              <div id="chartCoverage"></div>
            </section>
          </div>

          <section class="card">
            <div class="card__head">
              <h2><span class="num">2</span> Recomendaciones por producto</h2>
              <div class="chips" id="filters">
                <button class="chip active" data-filter="todos">Todos <b data-count="todos"></b></button>
                <button class="chip" data-filter="alto">Riesgo alto <b data-count="alto"></b></button>
                <button class="chip" data-filter="medio">Pedir pronto <b data-count="medio"></b></button>
                <button class="chip" data-filter="exceso">Exceso <b data-count="exceso"></b></button>
                <button class="chip" data-filter="ok">Sin acción <b data-count="ok"></b></button>
              </div>
            </div>
            <div class="search-box">${I('search', 18)}<input type="search" id="search" placeholder="Buscar por SKU, producto o categoría…" aria-label="Buscar producto" /></div>
            <div class="table-wrap">
              <table class="table" id="recTable">
                <thead><tr>
                  <th data-sort="sku">SKU</th>
                  <th data-sort="name">Producto</th>
                  <th data-sort="stock" class="num">Stock</th>
                  <th data-sort="leadTime" class="num">Entrega</th>
                  <th data-sort="weeklyForecast" class="num">Venta / sem.</th>
                  <th data-sort="coverageDays" class="num">Cobertura</th>
                  <th data-sort="risk">Estado</th>
                  <th data-sort="suggestedOrder" class="num">Sugerido</th>
                  <th>Decisión</th>
                </tr></thead>
                <tbody id="tbody"></tbody>
              </table>
            </div>
            <p class="hint">${I('bulb', 16)} Haz clic en un producto para ver la explicación del asistente y aprobar, ajustar o rechazar la orden.</p>
          </section>

          <section class="card ar-promo">
            <div class="ar-promo__icon">${I('eye', 26)}</div>
            <div class="ar-promo__text">
              <h2>Modo bodega · Realidad aumentada</h2>
              <p>Imprime una etiqueta QR por producto y pégala en el estante. Al apuntar la cámara del celular verás encima qué pedir y cuánto, sin abrir la computadora.</p>
            </div>
            ${preview() ? `<div class="actions"><span class="lock-badge">${I('shield', 14)} Disponible con tu cuenta</span><a class="btn btn--ghost" href="#/ingresar?next=/demo">Ingresar</a></div>` : `
            <div class="actions">
              <button class="btn btn--ghost" id="btnLabels" type="button">${I('printer', 16)} Etiquetas QR</button>
              <button class="btn btn--primary" id="btnScan" type="button">${I('eye', 16)} Escanear estante</button>
            </div>`}
          </section>

          <div class="grid grid--order">
            <section class="card" id="orderCard">
              <div class="card__head">
                <h2><span class="num">3</span> Orden de compra</h2>
                <div class="actions">
                  <button class="btn btn--ghost btn--sm" id="btnApproveAll" type="button">${I('check', 16)} Aprobar todas las sugeridas</button>
                  <button class="btn btn--ghost btn--sm" id="btnClear" type="button">Limpiar decisiones</button>
                </div>
              </div>
              <div id="orderBox"></div>
            </section>
            <section class="card">
              <div class="card__head"><h2>${I('clock', 18)} Historial de órdenes</h2></div>
              <div id="historyBox"></div>
            </section>
          </div>
        </div>
      </div>

      <div class="drawer-backdrop" id="backdrop" hidden></div>
      <aside class="drawer" id="drawer" aria-hidden="true" aria-label="Detalle del producto">
        <button class="drawer__close" id="drawerClose" aria-label="Cerrar">${I('x', 22)}</button>
        <div id="drawerContent"></div>
      </aside>`;
  }

  /* ---------------- Carga ---------------- */
  function showMessages(errors, warnings, okText) {
    const list = items => `<ul>${items.slice(0, 8).map(e => `<li>${esc(e)}</li>`).join('')}${items.length > 8 ? `<li>…y ${items.length - 8} más.</li>` : ''}</ul>`;
    $('#messages').innerHTML =
      (okText ? `<div class="msg msg--ok">${I('check', 18)} <span>${okText}</span></div>` : '') +
      (errors.length ? `<div class="msg msg--error">${I('alert', 18)} <div><strong>${errors.length} fila(s) con errores no se cargaron:</strong>${list(errors)}</div></div>` : '') +
      (warnings.length ? `<div class="msg msg--warn">${I('bulb', 18)} <div><strong>Avisos:</strong>${list(warnings)}</div></div>` : '');
  }

  function loadText(text, sourceName, fuente = 'archivo') {
    const { products, errors, warnings } = App.csv.parse(text);
    if (!products.length) {
      showMessages(errors.length ? errors : ['No se encontraron productos válidos.'], warnings);
      return;
    }
    S.products = products;
    S.decisions = {};
    S.sourceName = sourceName;
    S.analysisId = null;
    S.createdAt = null;
    S.filter = 'todos';
    showMessages(errors, warnings, `<strong>${esc(sourceName)}</strong>: ${products.length} productos cargados y validados.`);
    analyze({ save: false });
    createAnalysis(fuente);
    $('#results').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function readFile(file) {
    if (!file) return;
    if (preview()) { toast('Para cargar tu propio archivo necesitas una cuenta.', 'info'); return; }
    if (!/\.(csv|txt)$/i.test(file.name)) { showMessages(['El archivo debe ser .csv. En Excel: Archivo → Guardar como → CSV.'], []); return; }
    const reader = new FileReader();
    reader.onload = e => loadText(e.target.result, file.name);
    reader.readAsText(file, 'UTF-8');
  }

  /* ---------------- Análisis y render ---------------- */
  function analyze({ save = true } = {}) {
    S.results = App.forecast.analyzeAll(S.products, S.params);
    if (save) persist();
    $('#results').hidden = false;
    render();
  }

  function setStep() {
    const step = !S.results.length ? 1 : approved().length ? 4 : Object.keys(S.decisions).length ? 3 : 2;
    $$('#stepper li').forEach(li => {
      const n = Number(li.dataset.step);
      li.classList.toggle('done', n < step);
      li.classList.toggle('current', n === step);
    });
  }

  function renderKpis() {
    const r = S.results;
    const count = k => r.filter(x => x.risk === k).length;
    $('#kTotal').textContent = r.length;
    $('#kAlto').textContent = count('alto');
    $('#kMedio').textContent = count('medio');
    $('#kExceso').textContent = count('exceso');
    const excess = r.reduce((s, x) => s + (x.excessValue || 0), 0);
    $('#kExcesoV').textContent = excess ? `${money(excess, 0)} inmovilizados` : 'Sin dinero inmovilizado';
    const toOrder = r.filter(x => x.suggestedOrder > 0);
    $('#kValor').textContent = money(toOrder.reduce((s, x) => s + (x.orderValue || 0), 0), 0);
    $('#kValorN').textContent = `${toOrder.length} productos por reponer`;
    $$('[data-count]').forEach(b => { b.textContent = b.dataset.count === 'todos' ? r.length : count(b.dataset.count); });
    $('#srcName').textContent = S.sourceName;
    $('#srcInfo').textContent = `· nivel de servicio ${S.params.serviceLevel} % · revisión cada ${S.params.reviewDays} días`
      + (S.analysisId ? ` · guardado en tu historial${S.createdAt ? ' el ' + fmtDateTime(S.createdAt) : ''}` : preview() ? ' · vista previa (no se guarda)' : '');
  }

  function renderCharts() {
    const r = S.results;
    $('#chartDonut').innerHTML = App.charts.donut(
      Object.entries(RISK).map(([k, v]) => ({ label: v.label, value: r.filter(x => x.risk === k).length, color: v.color })),
      { centerLabel: 'productos' });

    const risky = r.filter(x => x.risk === 'alto' || x.risk === 'medio').slice(0, 8);
    $('#chartCoverage').innerHTML = risky.length
      ? App.charts.hbars(risky.map(x => ({
        label: x.name, value: Math.min(x.coverageDays, 60), marker: x.leadTime,
        display: `${fmt(x.coverageDays, 1)} d`, color: RISK[x.risk].color,
        title: `${x.name}: alcanza para ${fmt(x.coverageDays, 1)} días; el proveedor tarda ${x.leadTime} días`,
      })))
      : `<div class="empty">${I('check', 22)}<p>Ningún producto en riesgo. ¡Buen trabajo!</p></div>`;
  }

  const coverageText = d => (isFinite(d) ? `${fmt(d, d < 10 ? 1 : 0)} días` : 'Sin ventas');
  const trendIcon = t => (t.label === 'alza' ? '<span class="trend up" title="Ventas al alza">▲</span>' : t.label === 'baja' ? '<span class="trend down" title="Ventas a la baja">▼</span>' : '');

  function decisionCell(r) {
    const d = dec(r);
    if (!r.suggestedOrder && d.decision === 'pendiente') return '<span class="muted">—</span>';
    const qty = d.decision === 'ajustada' ? ` (${fmt(d.qty)})` : '';
    return `<span class="decision decision--${d.decision}">${DECISION[d.decision]}${qty}</span>`;
  }

  function renderTable() {
    const q = S.query.trim().toLowerCase();
    let rows = S.results.filter(r =>
      (S.filter === 'todos' || r.risk === S.filter) &&
      (!q || [r.sku, r.name, r.category].some(v => v.toLowerCase().includes(q))));

    if (S.sort) {
      const { key, dir } = S.sort;
      const order = { alto: 0, medio: 1, exceso: 2, ok: 3 };
      rows = [...rows].sort((a, b) => {
        let va = key === 'risk' ? order[a.risk] : a[key];
        let vb = key === 'risk' ? order[b.risk] : b[key];
        if (typeof va === 'string') return dir * va.localeCompare(vb, 'es');
        if (!isFinite(va)) va = 1e9;
        if (!isFinite(vb)) vb = 1e9;
        return dir * (va - vb);
      });
    }
    $$('#recTable th[data-sort]').forEach(th => {
      th.classList.toggle('sorted', S.sort && S.sort.key === th.dataset.sort);
      th.dataset.dir = S.sort && S.sort.key === th.dataset.sort ? (S.sort.dir > 0 ? 'asc' : 'desc') : '';
    });

    $('#tbody').innerHTML = rows.length ? rows.map(r => `
      <tr data-sku="${esc(r.sku)}" tabindex="0">
        <td class="mono">${esc(r.sku)}</td>
        <td><span class="cell-name">${esc(r.name)}</span><small class="muted">${esc(r.category)}</small></td>
        <td class="num">${fmt(r.stock)}</td>
        <td class="num">${fmt(r.leadTime)} d</td>
        <td class="num">${fmt(r.weeklyForecast)} ${trendIcon(r.trend)}</td>
        <td class="num">${coverageText(r.coverageDays)}</td>
        <td><span class="badge badge--${r.risk}">${RISK[r.risk].label}</span></td>
        <td class="num"><strong>${r.suggestedOrder ? fmt(r.suggestedOrder) : '—'}</strong></td>
        <td>${decisionCell(r)}</td>
      </tr>`).join('')
      : `<tr><td colspan="9"><div class="empty">No hay productos con ese filtro.</div></td></tr>`;
  }

  function renderOrder() {
    const items = approved();
    const total = items.reduce((s, r) => s + (r.unitCost || 0) * dec(r).qty, 0);
    const pending = S.results.filter(r => r.suggestedOrder > 0 && dec(r).decision === 'pendiente').length;
    $('#orderBox').innerHTML = items.length ? `
      <div class="table-wrap">
        <table class="table table--compact">
          <thead><tr><th>SKU</th><th>Producto</th><th class="num">Cantidad</th><th class="num">Costo unit.</th><th class="num">Subtotal</th></tr></thead>
          <tbody>${items.map(r => `<tr>
            <td class="mono">${esc(r.sku)}</td><td>${esc(r.name)} ${dec(r).decision === 'ajustada' ? '<span class="tag tag--sm">ajustada</span>' : ''}</td>
            <td class="num">${fmt(dec(r).qty)}</td><td class="num">${money(r.unitCost)}</td>
            <td class="num">${r.unitCost != null ? money(r.unitCost * dec(r).qty) : '—'}</td></tr>`).join('')}</tbody>
          <tfoot><tr><td colspan="4">Total (${items.length} productos)</td><td class="num">${money(total)}</td></tr></tfoot>
        </table>
      </div>
      ${pending ? `<p class="hint">${I('alert', 16)} Quedan ${pending} sugerencias pendientes de revisar.</p>` : ''}
      <div class="actions actions--end">
        <button class="btn btn--ghost btn--sm" id="btnExport">${I('download', 16)} Exportar CSV</button>
        <button class="btn btn--ghost btn--sm" id="btnPrint">${I('printer', 16)} Imprimir</button>
        ${preview() ? `<span class="lock-badge">${I('shield', 14)} Guardar órdenes requiere cuenta</span>` : `<button class="btn btn--primary btn--sm" id="btnSave">${I('save', 16)} Guardar orden</button>`}
      </div>`
      : `<div class="empty">${I('cart', 26)}<p>Aún no has aprobado ninguna orden.<br><small>El sistema nunca compra de forma automática: revisa cada sugerencia y apruébala.</small></p></div>`;

    if (items.length) {
      $('#btnExport').onclick = () => exportOrder(buildOrder());
      $('#btnPrint').onclick = () => printOrder(buildOrder());
      if ($('#btnSave')) $('#btnSave').onclick = saveOrder;
    }
  }

  function renderHistory() {
    if (preview()) {
      $('#historyBox').innerHTML = `<div class="empty">${I('shield', 24)}<p>Con tu cuenta, las órdenes que guardes quedan en tu historial.</p><a class="btn btn--ghost btn--sm" href="#/ingresar?next=/demo">Ingresar</a></div>`;
      return;
    }
    const orders = (S.orders || []).slice(0, 6);
    $('#historyBox').innerHTML = orders.length ? `<ul class="history">${orders.map(o => `
      <li>
        <div><strong>${fmtDateTime(o.date)}</strong><span class="muted small">${esc(o.source)} · ${o.items.length} productos</span></div>
        <strong class="history__total">${money(o.total, 0)}</strong>
        <div class="history__actions">
          <button class="icon-btn" data-h="csv" data-id="${o.id}" title="Exportar CSV" aria-label="Exportar CSV">${I('download', 16)}</button>
          <button class="icon-btn" data-h="print" data-id="${o.id}" title="Imprimir" aria-label="Imprimir">${I('printer', 16)}</button>
          <button class="icon-btn" data-h="del" data-id="${o.id}" title="Eliminar" aria-label="Eliminar">${I('trash', 16)}</button>
        </div>
      </li>`).join('')}</ul><a class="link history__more" href="#/historial">${I('clock', 16)} Ver todo en Mis análisis</a>`
      : `<div class="empty"><p>Las órdenes que guardes aparecerán aquí.</p><a class="link" href="#/historial">Ver mis análisis</a></div>`;
  }

  function render() {
    renderKpis();
    renderCharts();
    renderTable();
    renderOrder();
    renderHistory();
    setStep();
  }

  /* ---------------- Órdenes ---------------- */
  function buildOrder() {
    const items = approved().map(r => ({
      sku: r.sku, name: r.name, qty: dec(r).qty, unitCost: r.unitCost,
      subtotal: r.unitCost != null ? r.unitCost * dec(r).qty : null, decision: dec(r).decision,
    }));
    return { id: uid(), date: new Date().toISOString(), source: S.sourceName, items, total: items.reduce((s, i) => s + (i.subtotal || 0), 0) };
  }

  async function saveOrder() {
    const btn = $('#btnSave');
    if (btn) btn.disabled = true;
    try {
      const { orden } = await api('/ordenes', { method: 'POST', body: { source: S.sourceName, analisisId: S.analysisId, items: buildOrder().items } });
      S.orders = [orden, ...(S.orders || [])];
      renderHistory();
      toast('Orden guardada en tu historial.');
    } catch (e) {
      toast('No se pudo guardar la orden: ' + e.message, 'info');
    }
    if (btn) btn.disabled = false;
  }

  function exportOrder(o) {
    const rows = [['sku', 'producto', 'cantidad', 'costo_unitario', 'subtotal', 'decision']]
      .concat(o.items.map(i => [i.sku, i.name, i.qty, i.unitCost ?? '', i.subtotal != null ? i.subtotal.toFixed(2) : '', i.decision]));
    download(`orden_compra_${o.date.slice(0, 10)}.csv`, toCsv(rows));
  }

  function printOrder(o) {
    $('#print-area').innerHTML = `
      <div class="print-doc">
        <header><h1>Orden de compra</h1><p>${App.config.brand}</p></header>
        <p><strong>Fecha:</strong> ${fmtDateTime(o.date)} · <strong>Datos:</strong> ${esc(o.source)}</p>
        <table><thead><tr><th>SKU</th><th>Producto</th><th>Cantidad</th><th>Costo unit.</th><th>Subtotal</th></tr></thead>
        <tbody>${o.items.map(i => `<tr><td>${esc(i.sku)}</td><td>${esc(i.name)}</td><td>${fmt(i.qty)}</td><td>${money(i.unitCost)}</td><td>${money(i.subtotal)}</td></tr>`).join('')}</tbody>
        <tfoot><tr><td colspan="4">Total</td><td>${money(o.total)}</td></tr></tfoot></table>
        <p class="print-note">Orden revisada y aprobada por el usuario. Sugerencias generadas por Inventelligence.</p>
        <div class="print-sign"><span>Aprobado por</span><span>Fecha</span></div>
      </div>`;
    document.body.classList.add('printing');
    const done = () => { document.body.classList.remove('printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 1500);
  }

  /* ---------------- Panel de detalle ---------------- */
  function typeParagraphs(container, paragraphs) {
    clearInterval(typingTimer);
    container.innerHTML = '';
    let p = 0;
    let c = 0;
    let el = null;
    typingTimer = setInterval(() => {
      if (p >= paragraphs.length) { clearInterval(typingTimer); return; }
      if (!el) { el = document.createElement('p'); container.appendChild(el); }
      c += 4;
      el.textContent = paragraphs[p].slice(0, c);
      if (c >= paragraphs[p].length) { p++; c = 0; el = null; }
    }, 14);
  }

  async function openDrawer(sku) {
    const r = S.results.find(x => x.sku === sku);
    if (!r) return;
    const d = dec(r);
    const canDecide = r.suggestedOrder > 0 || d.decision !== 'pendiente';

    $('#drawerContent').innerHTML = `
      <p class="mono muted small">${esc(r.sku)} · ${esc(r.category)}</p>
      <h2 class="drawer__title">${esc(r.name)}</h2>
      <span class="badge badge--${r.risk}">${RISK[r.risk].label}</span>

      <div class="mini-stats">
        <div><span>Stock actual</span><strong>${fmt(r.stock)}</strong></div>
        <div><span>Se venderá durante la entrega</span><strong>${fmt(Math.ceil(r.leadDemand))}</strong></div>
        <div><span>Punto de reorden</span><strong>${fmt(Math.ceil(r.reorderPoint))}</strong></div>
        <div><span>Le alcanza para</span><strong>${coverageText(r.coverageDays)}</strong></div>
      </div>

      <h3 class="drawer__sub">Ventas de las últimas ${r.weeklySales.length} semanas</h3>
      ${App.charts.columns(r.weeklySales)}

      <div class="ai-box">
        <div class="ai-box__head"><span class="ai-dot"></span> Explicación del asistente <small id="aiSource"></small></div>
        <p class="ai-summary">${esc(App.explain.summary(r))}</p>
        <div id="aiText" class="ai-text"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton short"></div></div>
        <p class="ai-warning" id="aiWarning" hidden></p>
      </div>

      ${canDecide ? `
      <div class="decision-box">
        <h3>Tu decisión</h3>
        <div class="qty">
          <button class="icon-btn" id="qtyMinus" aria-label="Restar">−</button>
          <input type="number" id="qtyInput" min="0" step="1" value="${d.qty}" aria-label="Cantidad a pedir" />
          <button class="icon-btn" id="qtyPlus" aria-label="Sumar">+</button>
          <span class="muted small">unidades · sugerido: ${fmt(r.suggestedOrder)}</span>
        </div>
        <p class="small" id="qtyCost"></p>
        <div class="decision-actions">
          <button class="btn btn--primary" id="btnApprove">${I('check', 18)} Aprobar</button>
          <button class="btn btn--ghost" id="btnReject">Rechazar</button>
        </div>
        <p class="muted small">Estado actual: <strong>${DECISION[d.decision]}</strong>. Si cambias la cantidad, la orden quedará como “ajustada”.</p>
      </div>` : `<div class="decision-box"><p class="muted">${I('check', 16)} Este producto no necesita compra por ahora.</p></div>`}

      <details class="details">
        <summary>Ver cálculo paso a paso</summary>
        <ul class="calc">
          <li>Venta diaria (promedio ponderado ÷ 7): <strong>${fmt(r.dailyDemand, 2)}</strong></li>
          <li>Demanda durante la entrega (${fmt(r.leadTime)} días): <strong>${fmt(r.leadDemand, 1)}</strong></li>
          <li>Stock de seguridad (z = ${App.forecast.Z[S.params.serviceLevel]}): <strong>${fmt(r.safetyStock, 1)}</strong></li>
          <li>Punto de reorden: <strong>${fmt(r.reorderPoint, 1)}</strong></li>
          <li>Demanda hasta la próxima revisión (${S.params.reviewDays} días): <strong>${fmt(r.reviewDemand, 1)}</strong></li>
          <li>Nivel objetivo: <strong>${fmt(r.targetStock, 1)}</strong> − stock ${fmt(r.stock)} = <strong>${fmt(Math.max(0, r.targetStock - r.stock), 1)}</strong> → redondeado: <strong>${fmt(r.suggestedOrder)}</strong></li>
        </ul>
      </details>`;

    if (canDecide) {
      const input = $('#qtyInput');
      const updateCost = () => {
        const q = Math.max(0, Math.round(Number(input.value) || 0));
        $('#qtyCost').textContent = r.unitCost != null ? `Costo estimado: ${money(q * r.unitCost)}` : '';
      };
      const step = S.params.packSize || 1;
      $('#qtyMinus').onclick = () => { input.value = Math.max(0, (Number(input.value) || 0) - step); updateCost(); };
      $('#qtyPlus').onclick = () => { input.value = (Number(input.value) || 0) + step; updateCost(); };
      input.oninput = updateCost;
      updateCost();
      $('#btnApprove').onclick = () => {
        const qty = Math.max(0, Math.round(Number(input.value) || 0));
        S.decisions[r.sku] = { decision: qty === r.suggestedOrder ? 'aprobada' : 'ajustada', qty };
        persist(); render(); closeDrawer();
        toast(`${r.sku}: orden ${qty === r.suggestedOrder ? 'aprobada' : 'ajustada'} (${fmt(qty)} unidades).`);
      };
      $('#btnReject').onclick = () => {
        S.decisions[r.sku] = { decision: 'rechazada', qty: 0 };
        persist(); render(); closeDrawer();
        toast(`${r.sku}: sugerencia rechazada.`, 'info');
      };
    }

    $('#drawer').classList.add('open');
    $('#drawer').setAttribute('aria-hidden', 'false');
    $('#backdrop').hidden = false;
    document.body.classList.add('no-scroll');
    $('#drawerClose').focus();

    const result = await App.ai.explain(r, S.params);
    if (!$('#aiText')) return;
    $('#aiSource').textContent = result.source === 'ia' ? `· redactada por IA (${App.ai.getStatus().model || 'modelo'})` : '· explicación verificada';
    if (result.warning) { $('#aiWarning').hidden = false; $('#aiWarning').textContent = result.warning; }
    typeParagraphs($('#aiText'), result.paragraphs);
  }

  function closeDrawer() {
    clearInterval(typingTimer);
    const dr = $('#drawer');
    if (!dr) return;
    dr.classList.remove('open');
    dr.setAttribute('aria-hidden', 'true');
    $('#backdrop').hidden = true;
    document.body.classList.remove('no-scroll');
  }

  /* ---------------- Eventos ---------------- */
  function syncParamsUI() {
    $('#pService').value = S.params.serviceLevel;
    $('#pReview').value = S.params.reviewDays;
    $('#pExcess').value = S.params.excessDays;
    $('#pPack').value = S.params.packSize;
  }

  function bind() {
    const dz = $('#dropzone');
    if ($('#fileInput')) $('#fileInput').addEventListener('change', e => { readFile(e.target.files[0]); e.target.value = ''; });
    ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('drag'); }));
    ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('drag'); }));
    dz.addEventListener('drop', e => readFile(e.dataTransfer.files[0]));

    $$('.sample-btn').forEach(b => b.addEventListener('click', () => {
      const d = App.sampleData[b.dataset.sample];
      loadText(d.csv, `Datos de ejemplo: ${d.label}`, 'ejemplo');
    }));

    const onParam = () => {
      S.params = {
        serviceLevel: Number($('#pService').value),
        reviewDays: Math.min(60, Math.max(1, Number($('#pReview').value) || 7)),
        excessDays: Math.min(365, Math.max(15, Number($('#pExcess').value) || 60)),
        packSize: Number($('#pPack').value) || 1,
      };
      if (S.products.length) { analyze(); toast('Recomendaciones recalculadas.', 'info'); } else persist();
    };
    ['#pService', '#pReview', '#pExcess', '#pPack'].forEach(id => $(id).addEventListener('change', onParam));

    $('#btnReset').addEventListener('click', () => {
      $('#loadCard').scrollIntoView({ behavior: 'smooth' });
      $('#dropzone').classList.add('pulse');
      setTimeout(() => $('#dropzone') && $('#dropzone').classList.remove('pulse'), 1600);
    });

    $('#filters').addEventListener('click', e => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      $$('#filters .chip').forEach(c => c.classList.toggle('active', c === chip));
      S.filter = chip.dataset.filter;
      renderTable();
    });
    $('#search').addEventListener('input', App.utils.debounce(e => { S.query = e.target.value; renderTable(); }, 120));

    $$('#recTable th[data-sort]').forEach(th => th.addEventListener('click', () => {
      const key = th.dataset.sort;
      S.sort = S.sort && S.sort.key === key ? (S.sort.dir === 1 ? { key, dir: -1 } : null) : { key, dir: 1 };
      renderTable();
    }));

    $('#tbody').addEventListener('click', e => { const tr = e.target.closest('tr[data-sku]'); if (tr) openDrawer(tr.dataset.sku); });
    $('#tbody').addEventListener('keydown', e => {
      const tr = e.target.closest('tr[data-sku]');
      if (tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openDrawer(tr.dataset.sku); }
    });

    $('#drawerClose').addEventListener('click', closeDrawer);
    $('#backdrop').addEventListener('click', closeDrawer);
    document.addEventListener('keydown', onKey);

    $('#btnApproveAll').addEventListener('click', () => {
      let n = 0;
      S.results.forEach(r => {
        if (r.suggestedOrder > 0 && dec(r).decision === 'pendiente') { S.decisions[r.sku] = { decision: 'aprobada', qty: r.suggestedOrder }; n++; }
      });
      persist(); render();
      toast(n ? `${n} sugerencias aprobadas.` : 'No hay sugerencias pendientes.', n ? 'ok' : 'info');
    });
    if ($('#btnLabels')) $('#btnLabels').addEventListener('click', () => App.ar.openLabels(S.results));
    if ($('#btnScan')) $('#btnScan').addEventListener('click', () => App.ar.openScanner({
      lookup: sku => {
        const r = S.results.find(x => x.sku === sku);
        return r ? { result: r, decision: dec(r).decision, qty: dec(r).qty } : null;
      },
      onSelect: sku => openDrawer(sku),
    }));
    $('#btnClear').addEventListener('click', () => { S.decisions = {}; persist(); render(); toast('Decisiones reiniciadas.', 'info'); });

    $('#historyBox').addEventListener('click', e => {
      const b = e.target.closest('[data-h]');
      if (!b) return;
      const o = (S.orders || []).find(x => x.id === b.dataset.id);
      if (!o) return;
      if (b.dataset.h === 'csv') exportOrder(o);
      if (b.dataset.h === 'print') printOrder(o);
      if (b.dataset.h === 'del') {
        if (!window.confirm('¿Eliminar esta orden del historial?')) return;
        api('/ordenes/' + o.id, { method: 'DELETE' })
          .then(() => { S.orders = S.orders.filter(x => x.id !== o.id); renderHistory(); toast('Orden eliminada.', 'info'); })
          .catch(e => toast(e.message, 'info'));
      }
    });
  }

  function onKey(e) { if (e.key === 'Escape') closeDrawer(); }

  async function updateAiPill() {
    const st = await App.ai.detect();
    const pill = $('#aiStatus');
    if (!pill) return;
    if (preview()) {
      pill.innerHTML = `${I('eye', 16)} Vista previa${st.available ? ' · IA generativa disponible con tu cuenta' : ''}`;
      pill.title = 'En la vista previa se muestra la explicación verificada. Con tu cuenta, la redacta la IA generativa.';
      return;
    }
    if (st.mode === 'ia') {
      pill.classList.add('ai-pill--on');
      pill.innerHTML = `${I('sparkles', 16)} IA generativa conectada`;
      pill.title = `Las explicaciones las redacta ${st.model}, usando solo las cifras calculadas por el sistema.`;
    } else {
      pill.innerHTML = `${I('shield', 16)} Explicación verificada ${st.server ? '(IA sin configurar)' : '(sin servidor de IA)'}`;
      pill.title = st.server
        ? 'El servidor está activo, pero no hay un modelo de IA disponible (revisa Ollama o el archivo .env).'
        : 'Para usar la IA generativa, abre el sitio con el servidor: npm run dev (ver README).';
    }
  }

  /* ---------------- Página ---------------- */
  async function init(query) {
    if (query.datos && App.sampleData[query.datos]) {
      const d = App.sampleData[query.datos];
      loadText(d.csv, `Datos de ejemplo: ${d.label}`, 'ejemplo');
    } else if (preview()) {
      const d = App.sampleData.ferreteria;
      S.products = App.csv.parse(d.csv).products;
      S.sourceName = `Datos de ejemplo: ${d.label}`;
      analyze({ save: false });
      showMessages([], [], 'Cargamos datos de ejemplo de una ferretería. Prueba también con otro tipo de negocio.');
    } else {
      showMessages([], [], 'Buscando tu último análisis…');
      const found = await restore(query);
      if (!$('#results')) return; // el usuario ya cambió de página
      if (found) {
        syncParamsUI();
        analyze({ save: false });
        showMessages([], [], query.analisis
          ? `Abriste <strong>${esc(S.sourceName)}</strong>, analizado el ${fmtDateTime(S.createdAt)}. Los cambios se guardan solos.`
          : `Se recuperó tu último análisis (<strong>${esc(S.sourceName)}</strong>). Puedes cargar otros datos cuando quieras.`);
      } else {
        $('#messages').innerHTML = '';
        setStep();
      }
    }
    loadOrders();
  }

  App.pages.demo = {
    render(view, { query }) {
      Object.assign(S, {
        results: [], products: [], decisions: {}, sourceName: '', analysisId: null, createdAt: null, orders: [],
        filter: 'todos', query: '', sort: null, params: { ...App.forecast.DEFAULT_PARAMS },
      });
      view.innerHTML = template();
      syncParamsUI();
      bind();
      updateAiPill();
      init(query);
      return {
        title: 'Demostración: pronóstico y orden de compra sugerida',
        description: 'Prueba gratis Inventelligence: carga tu CSV y recibe la orden de compra sugerida con su explicación en lenguaje sencillo.',
      };
    },
    destroy() {
      closeDrawer();
      document.removeEventListener('keydown', onKey);
    },
  };
  // La página "Mis análisis" reutiliza la exportación e impresión de órdenes
  App.orderTools = { exportOrder, printOrder };
})(window.App = window.App || {});
