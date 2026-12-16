/* ============================================================
   pages/history.js — "Mis análisis" (#/historial)
   Historial de predicciones del usuario: qué archivo se analizó,
   cuándo, qué resultó y qué decidió. También sus órdenes de compra.
   Todo se lee de Firestore a través de la API.
   ============================================================ */
(function (App) {
  const { $, $$, esc, fmt, money, fmtDateTime, toCsv, download, toast } = App.utils;
  const I = (...args) => App.icon(...args);
  const api = (...args) => App.auth.api(...args);

  const state = { analyses: [], orders: [], filter: 'todos', query: '' };
  const RISK_LABEL = { alto: 'Riesgo alto', medio: 'Pedir pronto', exceso: 'Posible exceso', ok: 'Sin acción' };
  const DECISION = { pendiente: 'Pendiente', aprobada: 'Aprobada', ajustada: 'Ajustada', rechazada: 'Rechazada' };

  function kpis() {
    const products = state.analyses.reduce((s, a) => s + ((a.resumen && a.resumen.productos) || 0), 0);
    const total = state.orders.reduce((s, o) => s + (o.total || 0), 0);
    const last = state.analyses[0];
    return `
      <div class="kpis kpis--4">
        <div class="kpi"><span class="kpi__label">Análisis realizados</span><span class="kpi__value">${fmt(state.analyses.length)}</span><span class="kpi__sub">${last ? 'Último: ' + fmtDateTime(last.createdAt) : 'Aún no hay análisis'}</span></div>
        <div class="kpi"><span class="kpi__label">Productos analizados</span><span class="kpi__value">${fmt(products)}</span><span class="kpi__sub">sumando todos los análisis</span></div>
        <div class="kpi kpi--primary"><span class="kpi__label">Órdenes guardadas</span><span class="kpi__value">${fmt(state.orders.length)}</span></div>
        <div class="kpi kpi--primary"><span class="kpi__label">Monto en órdenes</span><span class="kpi__value kpi__value--sm">${money(total, 0)}</span></div>
      </div>`;
  }

  function analysesTable() {
    const q = state.query.trim().toLowerCase();
    const list = state.analyses.filter(a =>
      (state.filter === 'todos' || a.fuente === state.filter) && (!q || (a.archivo || '').toLowerCase().includes(q)));
    if (!state.analyses.length) {
      return `<div class="empty">${I('file', 28)}<p>Todavía no has analizado ningún archivo.<br><small>Cada CSV que cargues en el asistente se guarda aquí con su fecha y sus resultados.</small></p><a class="btn btn--primary btn--sm" href="#/demo">Hacer mi primer análisis</a></div>`;
    }
    if (!list.length) return '<div class="empty"><p>No hay análisis con ese filtro.</p></div>';
    return `<div class="table-wrap"><table class="table table--compact">
      <thead><tr>
        <th>Fecha</th><th>Archivo</th><th class="num">Productos</th><th>Resultado</th>
        <th class="num">Valor sugerido</th><th>Decisiones</th><th>Parámetros</th><th></th>
      </tr></thead>
      <tbody>${list.map(a => {
        const r = a.resumen || {};
        const p = a.params || {};
        return `<tr>
          <td class="nowrap"><strong>${fmtDateTime(a.createdAt)}</strong>${a.updatedAt && a.updatedAt !== a.createdAt ? `<small class="muted">editado ${fmtDateTime(a.updatedAt)}</small>` : ''}</td>
          <td><span class="cell-name">${esc(a.archivo)}</span><small>${a.fuente === 'ejemplo' ? '<span class="tag tag--sm">Datos de ejemplo</span>' : '<span class="tag tag--sm">Archivo propio</span>'}</small></td>
          <td class="num">${fmt(r.productos)}</td>
          <td><div class="risk-mini">
            ${r.alto ? `<span class="badge badge--alto">${r.alto} alto</span>` : ''}
            ${r.medio ? `<span class="badge badge--medio">${r.medio} pedir</span>` : ''}
            ${r.exceso ? `<span class="badge badge--exceso">${r.exceso} exceso</span>` : ''}
            ${r.ok ? `<span class="badge badge--ok">${r.ok} ok</span>` : ''}
          </div>${r.valorInmovilizado ? `<small class="muted">${money(r.valorInmovilizado, 0)} inmovilizados</small>` : ''}</td>
          <td class="num">${money(r.valorSugerido, 0)}</td>
          <td>${r.aprobadas ? `<span class="decision decision--aprobada">${fmt(r.aprobadas)} aprobadas</span>` : '<span class="muted small">Sin decisiones</span>'}</td>
          <td><small class="muted">${p.serviceLevel || 95} % servicio<br>revisión ${p.reviewDays || 7} días</small></td>
          <td class="nowrap">
            <a class="btn btn--soft btn--sm" href="#/demo?analisis=${encodeURIComponent(a.id)}">${I('eye', 14)} Abrir</a>
            <button class="icon-btn" data-dl="${esc(a.id)}" title="Descargar resultados (CSV)" aria-label="Descargar resultados">${I('download', 16)}</button>
            <button class="icon-btn" data-del-a="${esc(a.id)}" title="Eliminar" aria-label="Eliminar">${I('trash', 16)}</button>
          </td>
        </tr>`;
      }).join('')}</tbody>
    </table></div>`;
  }

  function ordersTable() {
    if (!state.orders.length) {
      return `<div class="empty">${I('cart', 26)}<p>Aún no has guardado órdenes de compra.<br><small>En el asistente, aprueba las sugerencias y pulsa “Guardar orden”.</small></p></div>`;
    }
    const names = Object.fromEntries(state.analyses.map(a => [a.id, a.archivo]));
    return `<div class="table-wrap"><table class="table table--compact">
      <thead><tr><th>Fecha</th><th>Datos analizados</th><th class="num">Productos</th><th class="num">Total</th><th></th></tr></thead>
      <tbody>${state.orders.map(o => `<tr>
        <td class="nowrap"><strong>${fmtDateTime(o.date)}</strong></td>
        <td>${esc(o.source || names[o.analisisId] || '—')}${o.analisisId && names[o.analisisId] ? `<small><a class="link" href="#/demo?analisis=${encodeURIComponent(o.analisisId)}">Abrir el análisis</a></small>` : ''}</td>
        <td class="num">${fmt(o.items.length)}</td>
        <td class="num"><strong>${money(o.total)}</strong></td>
        <td class="nowrap">
          <button class="icon-btn" data-o="csv" data-id="${esc(o.id)}" title="Exportar CSV" aria-label="Exportar CSV">${I('download', 16)}</button>
          <button class="icon-btn" data-o="print" data-id="${esc(o.id)}" title="Imprimir" aria-label="Imprimir">${I('printer', 16)}</button>
          <button class="icon-btn" data-o="del" data-id="${esc(o.id)}" title="Eliminar" aria-label="Eliminar">${I('trash', 16)}</button>
        </td>
      </tr>`).join('')}</tbody>
    </table></div>`;
  }

  function paint() {
    $('#histKpis').innerHTML = kpis();
    $('#histAnalyses').innerHTML = analysesTable();
    $('#histOrders').innerHTML = ordersTable();
    $('#histCount').textContent = state.analyses.length ? `${state.analyses.length} en total` : '';
  }

  // Recalcula un análisis guardado y descarga sus resultados producto por producto
  async function downloadResults(id) {
    try {
      const { analisis: a } = await api('/analisis/' + encodeURIComponent(id));
      const results = App.forecast.analyzeAll(a.products, a.params);
      const d = a.decisions || {};
      const rows = [['sku', 'producto', 'categoria', 'stock_actual', 'lead_time_dias', 'venta_semanal', 'cobertura_dias', 'estado', 'orden_sugerida', 'decision', 'cantidad_final']]
        .concat(results.map(r => {
          const dd = d[r.sku] || { decision: 'pendiente', qty: r.suggestedOrder };
          return [r.sku, r.name, r.category, r.stock, r.leadTime, Math.round(r.weeklyForecast),
            isFinite(r.coverageDays) ? r.coverageDays.toFixed(1) : '', RISK_LABEL[r.risk], r.suggestedOrder,
            DECISION[dd.decision] || dd.decision, dd.decision === 'rechazada' ? 0 : dd.qty];
        }));
      const name = (a.archivo || 'analisis').replace(/\.[^.]+$/, '').replace(/[^\w\-]+/g, '_');
      download(`resultados_${name}_${a.createdAt.slice(0, 10)}.csv`, toCsv(rows));
    } catch (e) {
      toast('No se pudo descargar: ' + e.message, 'info');
    }
  }

  function bind() {
    $('#histSearch').addEventListener('input', App.utils.debounce(e => { state.query = e.target.value; $('#histAnalyses').innerHTML = analysesTable(); }, 120));
    $('#histFilter').addEventListener('change', e => { state.filter = e.target.value; $('#histAnalyses').innerHTML = analysesTable(); });

    $('#histAnalyses').addEventListener('click', async e => {
      const dl = e.target.closest('[data-dl]');
      if (dl) return downloadResults(dl.dataset.dl);
      const del = e.target.closest('[data-del-a]');
      if (del) {
        const a = state.analyses.find(x => x.id === del.dataset.delA);
        if (!a || !window.confirm(`¿Eliminar el análisis “${a.archivo}” del ${fmtDateTime(a.createdAt)}? Sus órdenes guardadas se conservan.`)) return;
        try {
          await api('/analisis/' + encodeURIComponent(a.id), { method: 'DELETE' });
          state.analyses = state.analyses.filter(x => x.id !== a.id);
          paint();
          toast('Análisis eliminado.', 'info');
        } catch (err) { toast(err.message, 'info'); }
      }
    });

    $('#histOrders').addEventListener('click', async e => {
      const b = e.target.closest('[data-o]');
      if (!b) return;
      const o = state.orders.find(x => x.id === b.dataset.id);
      if (!o) return;
      if (b.dataset.o === 'csv') App.orderTools.exportOrder(o);
      if (b.dataset.o === 'print') App.orderTools.printOrder(o);
      if (b.dataset.o === 'del') {
        if (!window.confirm('¿Eliminar esta orden del historial?')) return;
        try {
          await api('/ordenes/' + encodeURIComponent(o.id), { method: 'DELETE' });
          state.orders = state.orders.filter(x => x.id !== o.id);
          paint();
          toast('Orden eliminada.', 'info');
        } catch (err) { toast(err.message, 'info'); }
      }
    });
  }

  async function load() {
    try {
      const [a, o] = await Promise.all([api('/analisis'), api('/ordenes')]);
      state.analyses = a.analisis;
      state.orders = o.ordenes;
      if ($('#histKpis')) paint();
    } catch (e) {
      if ($('#histAnalyses')) $('#histAnalyses').innerHTML = `<div class="msg msg--error">${I('alert', 18)} <span>${esc(e.message)}</span></div>`;
    }
  }

  App.pages.history = {
    requires: 'cliente',
    render(view) {
      Object.assign(state, { analyses: [], orders: [], filter: 'todos', query: '' });
      view.innerHTML = `
        <section class="app-head">
          <div class="container">
            <div class="app-head__row">
              <div>
                <nav class="crumbs"><a href="#/">Inicio</a> / <a href="#/demo">Asistente</a> / <span>Mis análisis</span></nav>
                <h1>Mis análisis</h1>
                <p>Cada predicción que haces queda guardada: qué archivo usaste, cuándo, qué resultó y qué decidiste.</p>
              </div>
              <a class="btn btn--primary" href="#/demo">${I('upload', 16)} Nuevo análisis</a>
            </div>
          </div>
        </section>
        <div class="container app">
          <div id="histKpis"><div class="empty"><span class="spinner spinner--dark"></span><p>Cargando tu historial…</p></div></div>
          <section class="card">
            <div class="card__head">
              <h2>${I('chart', 18)} Predicciones <small class="muted" id="histCount"></small></h2>
              <div class="actions">
                <select id="histFilter" aria-label="Filtrar por tipo">
                  <option value="todos">Todos</option><option value="archivo">Archivos propios</option><option value="ejemplo">Datos de ejemplo</option>
                </select>
              </div>
            </div>
            <div class="search-box">${I('search', 18)}<input type="search" id="histSearch" placeholder="Buscar por nombre de archivo…" aria-label="Buscar análisis" /></div>
            <div id="histAnalyses"></div>
          </section>
          <section class="card">
            <div class="card__head"><h2>${I('cart', 18)} Órdenes de compra guardadas</h2></div>
            <div id="histOrders"></div>
          </section>
        </div>`;
      bind();
      load();
      return { title: 'Mis análisis', description: 'Historial de predicciones y órdenes de compra.' };
    },
  };
})(window.App = window.App || {});
