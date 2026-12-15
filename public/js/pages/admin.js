/* ============================================================
   pages/admin.js — Panel de marketing (uso interno del equipo)
   · KPIs (4.6): registro mensual, metas, diagnóstico y ajustes
   · Leads: solicitudes del formulario y su seguimiento
   · Tráfico: visitas del sitio por origen
   · Propuesta publicitaria (4.5): anuncios de Facebook/Instagram,
     historia, TikTok y banner
   · Plan (4.3 y 4.4): herramientas, canales, fases, pilares,
     calendario editorial y palabras clave
   ============================================================ */
(function (App) {
  const { $, $$, esc, fmt, usd, pct, fmtDate, fmtDateTime, monthKey, monthLabel, toCsv, download, toast, waLink, uid } = App.utils;
  const I = App.icon;
  const T = () => App.content.kpiTargets;

  const TABS = [
    { id: 'kpis', label: 'KPIs', icon: 'chart' },
    { id: 'leads', label: 'Leads', icon: 'user' },
    { id: 'accesos', label: 'Accesos', icon: 'shield' },
    { id: 'trafico', label: 'Tráfico del sitio', icon: 'eye' },
    { id: 'anuncios', label: 'Propuesta publicitaria', icon: 'target' },
    { id: 'plan', label: 'Plan de contenidos', icon: 'calendar' },
  ];
  const LEAD_STATES = { nuevo: 'Nuevo', contactado: 'Contactado', demo: 'Demo agendada', cliente: 'Cliente', descartado: 'Descartado' };

  let state = { tab: 'kpis', month: monthKey(), leadFilter: 'todos' };

  // Datos que viven en el servidor (Firestore): leads, usuarios, invitaciones, KPIs y tráfico
  const srv = { leads: [], users: [], invites: [], kpis: {}, traffic: null };
  async function loadServer() {
    const [l, a, k, t] = await Promise.all([
      App.auth.api('/leads'), App.auth.api('/accesos'), App.auth.api('/kpis'),
      App.analytics.stats(state.month),
    ]);
    srv.leads = l.leads;
    srv.users = a.users;
    srv.invites = a.invites;
    srv.kpis = k.meses || {};
    srv.traffic = t;
  }
  const api = App.auth.api;
  async function act(promise, okMsg) {
    try { await promise; if (okMsg) toast(okMsg); } catch (e) { toast(e.message, 'info'); }
    await renderTab();
  }

  /* =========================================================
     KPIs
     ========================================================= */
  const emptyMonth = () => ({
    meta: { inv: 0, impr: 0, reach: 0, clicks: 0, leads: 0 },
    tiktok: { inv: 0, impr: 0, reach: 0, clicks: 0, leads: 0 },
    organic: { visits: 0, leads: 0 },
  });
  const getMonth = m => JSON.parse(JSON.stringify({ ...emptyMonth(), ...(srv.kpis[m] || {}) }));
  // Se guarda en Firestore; mientras se escribe, se espera un momento para no guardar en cada tecla
  const pushMonth = App.utils.debounce(m => {
    App.auth.api('/kpis/' + m, { method: 'PUT', body: srv.kpis[m] }).catch(e => toast('No se pudo guardar: ' + e.message, 'info'));
  }, 600);
  const saveMonth = (m, data) => { srv.kpis[m] = data; pushMonth(m); };
  // Guarda de inmediato (antes de volver a leer los datos del servidor)
  async function saveMonthNow(m, data) {
    srv.kpis[m] = data;
    try { await App.auth.api('/kpis/' + m, { method: 'PUT', body: data }); } catch (e) { toast('No se pudo guardar: ' + e.message, 'info'); }
  }

  function compute(d) {
    const ch = c => ({
      ...c,
      ctr: c.impr ? (c.clicks / c.impr) * 100 : NaN,
      cpc: c.clicks ? c.inv / c.clicks : NaN,
      cpa: c.leads ? c.inv / c.leads : NaN,
      freq: c.reach ? c.impr / c.reach : NaN,
    });
    const meta = ch(d.meta);
    const tiktok = ch(d.tiktok);
    const inv = meta.inv + tiktok.inv;
    const impr = meta.impr + tiktok.impr;
    const reach = meta.reach + tiktok.reach;
    const clicks = meta.clicks + tiktok.clicks;
    const paidLeads = meta.leads + tiktok.leads;
    const leads = paidLeads + d.organic.leads;
    const visits = clicks + d.organic.visits;
    return {
      meta, tiktok, inv, impr, reach, clicks, leads, paidLeads, visits,
      organic: d.organic.visits,
      freq: reach ? impr / reach : NaN,
      ctr: impr ? (clicks / impr) * 100 : NaN,
      cpc: clicks ? inv / clicks : NaN,
      conversion: visits ? (leads / visits) * 100 : NaN,
      cpa: paidLeads ? inv / paidLeads : NaN,
    };
  }

  function kpiCards(k) {
    const t = T();
    const status = ok => (ok === null ? '<span class="status status--na">Sin datos</span>'
      : ok ? `<span class="status status--ok">${I('check', 14)} Cumple</span>` : `<span class="status status--bad">${I('alert', 14)} Por mejorar</span>`);
    const has = v => isFinite(v) && v !== 0;
    const card = (title, value, target, ok, bar, sub = '') => `
      <article class="kpi-card">
        <header><h3>${title}</h3>${status(ok)}</header>
        <div class="kpi-card__value">${value}</div>
        ${bar}
        <p class="kpi-card__target">Meta: ${target}</p>
        ${sub ? `<p class="kpi-card__sub">${sub}</p>` : ''}
      </article>`;
    return `
      <div class="kpi-grid">
        ${card('Alcance', fmt(k.reach), '40,000 personas', has(k.reach) ? k.reach >= t.reach : null, App.charts.progress(k.reach, t.reach),
          `${fmt(k.impr)} impresiones (meta 100,000) · frecuencia <strong>${fmt(k.freq, 2)}</strong> (meta 2 a 3)`)}
        ${card('Tasa de clics (CTR)', pct(k.ctr, 2), '≥ 1 %', has(k.impr) ? k.ctr >= t.ctr : null, App.charts.progress(k.ctr, t.ctr), `${fmt(k.clicks)} clics`)}
        ${card('Costo por clic (CPC)', usd(k.cpc), '≤ US$0.40', has(k.clicks) ? k.cpc <= t.cpc : null, App.charts.progress(k.cpc, t.cpc, { inverse: true }), `Inversión: ${usd(k.inv)}`)}
        ${card('Visitas orgánicas (SEO)', fmt(k.organic), '150 en el mes 1, creciendo', has(k.organic) ? k.organic >= t.organic : null, App.charts.progress(k.organic, t.organic))}
        ${card('Leads', fmt(k.leads), '≥ 40 por mes', has(k.leads) ? k.leads >= t.leads : null, App.charts.progress(k.leads, t.leads), `${fmt(k.paidLeads)} de pauta · ${fmt(k.leads - k.paidLeads)} orgánicos`)}
        ${card('Tasa de conversión', pct(k.conversion), '≥ 4 %', has(k.visits) ? k.conversion >= t.conversion : null, App.charts.progress(k.conversion, t.conversion), `${fmt(k.leads)} leads ÷ ${fmt(k.visits)} visitas`)}
        ${card('Costo por adquisición (CPA)', usd(k.cpa), '≤ US$10 por lead', has(k.paidLeads) ? k.cpa <= t.cpa : null, App.charts.progress(k.cpa, t.cpa, { inverse: true }))}
      </div>`;
  }

  function diagnostics(k) {
    const t = T();
    const rules = Object.fromEntries(App.content.adjustments.map(a => [a.id, a]));
    const hits = [];
    if (!k.impr && !k.organic) return '<div class="empty"><p>Registra los datos del mes para ver el diagnóstico.</p></div>';
    if (k.reach >= t.reach * 0.75 && k.ctr < t.ctr) hits.push({ ...rules.ctrBajo });
    if (k.ctr >= t.ctr && k.conversion < t.conversion) hits.push({ ...rules.convBaja });
    ['meta', 'tiktok'].forEach(c => {
      if (k[c].clicks && k[c].cpc > t.cpc) hits.push({ ...rules.cpcAlto, signal: `CPC alto en ${c === 'meta' ? 'Meta Ads' : 'TikTok Ads'} (${usd(k[c].cpc)})` });
    });
    if (k.freq > t.freqMax) hits.push({ ...rules.frecAlta, signal: `Frecuencia mayor a 3 (${fmt(k.freq, 2)})` });
    if (k.organic < t.organic) hits.push({ ...rules.seoBajo });
    if (k.paidLeads && k.cpa > t.cpa) hits.push({ ...rules.cpaAlto, signal: `CPA mayor a US$10 (${usd(k.cpa)})` });

    if (!hits.length) return `<div class="msg msg--ok">${I('check', 18)} <span>Todos los indicadores están dentro de la meta. Mantén la estrategia y revisa la próxima semana.</span></div>`;
    return `<div class="table-wrap"><table class="table table--compact">
      <thead><tr><th>Señal en los datos</th><th>Diagnóstico</th><th>Ajuste recomendado</th></tr></thead>
      <tbody>${hits.map(h => `<tr><td><strong>${esc(h.signal)}</strong></td><td>${esc(h.diagnosis)}</td><td>${esc(h.action)}</td></tr>`).join('')}</tbody>
    </table></div>`;
  }

  function channelTable(k) {
    const row = (name, c) => `<tr><th scope="row">${name}</th><td class="num">${usd(c.inv)}</td><td class="num">${fmt(c.impr)}</td><td class="num">${pct(c.ctr, 2)}</td><td class="num">${usd(c.cpc)}</td><td class="num">${fmt(c.leads)}</td><td class="num">${usd(c.cpa)}</td></tr>`;
    let rec = '';
    if (isFinite(k.meta.cpa) && isFinite(k.tiktok.cpa)) {
      const wMeta = 1 / k.meta.cpa;
      const wTik = 1 / k.tiktok.cpa;
      const budget = App.config.adBudget;
      const metaB = Math.round((budget * wMeta) / (wMeta + wTik) / 10) * 10;
      const best = k.meta.cpa <= k.tiktok.cpa ? 'Meta Ads' : 'TikTok Ads';
      rec = `<div class="msg msg--info">${I('bulb', 18)} <span>El canal con menor costo por lead es <strong>${best}</strong>. Según el plan, para el próximo mes conviene repartir los US$${budget} así: <strong>Meta Ads ${usd(metaB, 0)}</strong> y <strong>TikTok Ads ${usd(budget - metaB, 0)}</strong>.</span></div>`;
    }
    return `<div class="table-wrap"><table class="table table--compact">
      <thead><tr><th>Canal</th><th class="num">Inversión</th><th class="num">Impresiones</th><th class="num">CTR</th><th class="num">CPC</th><th class="num">Leads</th><th class="num">CPA</th></tr></thead>
      <tbody>${row('Meta Ads', k.meta)}${row('TikTok Ads', k.tiktok)}</tbody>
    </table></div>${rec}`;
  }

  function historyChart() {
    const all = srv.kpis;
    const months = Object.keys(all).sort().slice(-6);
    if (months.length < 1) return '<div class="empty"><p>Aún no hay meses guardados.</p></div>';
    const leads = months.map(m => compute(getMonth(m)).leads);
    return App.charts.columns(leads, { labels: months.map(m => monthLabel(m).slice(0, 3)), highlightLast: 1 });
  }

  function numField(group, key, label, value, step = 1) {
    return `<label>${label}<input type="number" min="0" step="${step}" data-g="${group}" data-k="${key}" value="${value || ''}" placeholder="0" /></label>`;
  }

  function kpisTab() {
    const d = getMonth(state.month);
    const k = compute(d);
    return `
      <div class="kpi-layout">
        <section class="card kpi-form">
          <div class="card__head"><h2>${I('calendar', 18)} Datos del mes</h2></div>
          <label>Mes<input type="month" id="kMonth" value="${state.month}" /></label>
          <fieldset><legend>Meta Ads (Facebook e Instagram)</legend>
            ${numField('meta', 'inv', 'Inversión (US$)', d.meta.inv, 0.01)}${numField('meta', 'reach', 'Alcance', d.meta.reach)}
            ${numField('meta', 'impr', 'Impresiones', d.meta.impr)}${numField('meta', 'clicks', 'Clics', d.meta.clicks)}
            ${numField('meta', 'leads', 'Leads', d.meta.leads)}
          </fieldset>
          <fieldset><legend>TikTok Ads</legend>
            ${numField('tiktok', 'inv', 'Inversión (US$)', d.tiktok.inv, 0.01)}${numField('tiktok', 'reach', 'Alcance', d.tiktok.reach)}
            ${numField('tiktok', 'impr', 'Impresiones', d.tiktok.impr)}${numField('tiktok', 'clicks', 'Clics', d.tiktok.clicks)}
            ${numField('tiktok', 'leads', 'Leads', d.tiktok.leads)}
          </fieldset>
          <fieldset><legend>SEO (orgánico)</legend>
            ${numField('organic', 'visits', 'Visitas orgánicas', d.organic.visits)}${numField('organic', 'leads', 'Leads orgánicos', d.organic.leads)}
          </fieldset>
          <div class="actions">
            <button class="btn btn--ghost btn--sm" id="kImport" type="button">${I('download', 16)} Importar leads y visitas del sitio</button>
            <button class="btn btn--ghost btn--sm" id="kExample" type="button">Cargar datos de ejemplo</button>
          </div>
          <p class="muted small">Los datos de pauta se copian de Meta Ads Manager y TikTok Ads Manager. Los cambios se guardan automáticamente.</p>
        </section>

        <div class="kpi-results">
          <div id="kpiCards">${kpiCards(k)}</div>
          <section class="card">
            <div class="card__head"><h2>Diagnóstico y ajustes</h2><span class="muted small">Reglas de “Seguimiento y ajustes” (4.6)</span></div>
            <div id="kpiDiag">${diagnostics(k)}</div>
          </section>
          <section class="card">
            <div class="card__head"><h2>Comparación de canales pagados</h2></div>
            <div id="kpiChannels">${channelTable(k)}</div>
          </section>
          <section class="card">
            <div class="card__head"><h2>Leads por mes</h2></div>
            <div id="kpiHistory">${historyChart()}</div>
          </section>
          <details class="card details">
            <summary>Qué mide cada indicador</summary>
            <div class="table-wrap"><table class="table table--compact">
              <thead><tr><th>KPI</th><th>Qué mide</th><th>Fórmula</th><th>Fuente</th><th>Meta (mes 1)</th></tr></thead>
              <tbody>${App.content.kpis.map(x => `<tr><td><strong>${x.name}</strong></td><td>${x.what}</td><td>${x.formula}</td><td>${x.source}</td><td>${x.target}</td></tr>`).join('')}</tbody>
            </table></div>
            <p class="muted small">El ROAS no se incluye porque la venta no ocurre dentro de las plataformas publicitarias; se agregará cuando se defina el precio.</p>
          </details>
        </div>
      </div>`;
  }

  function refreshKpis() {
    const k = compute(getMonth(state.month));
    $('#kpiCards').innerHTML = kpiCards(k);
    $('#kpiDiag').innerHTML = diagnostics(k);
    $('#kpiChannels').innerHTML = channelTable(k);
    $('#kpiHistory').innerHTML = historyChart();
  }

  function bindKpis() {
    $('#kMonth').addEventListener('change', async e => {
      if (srv.kpis[state.month]) await saveMonthNow(state.month, srv.kpis[state.month]);
      state.month = e.target.value || monthKey();
      renderTab();
    });
    $$('.kpi-form input[data-g]').forEach(inp => inp.addEventListener('input', () => {
      const d = getMonth(state.month);
      d[inp.dataset.g][inp.dataset.k] = Math.max(0, Number(inp.value) || 0);
      saveMonth(state.month, d);
      refreshKpis();
    }));
    $('#kImport').addEventListener('click', async () => {
      const leads = srv.leads.filter(l => monthKey(new Date(l.fecha)) === state.month);
      const by = src => leads.filter(l => l.origen === src).length;
      const traffic = srv.traffic || { bySource: {} };
      const d = getMonth(state.month);
      d.meta.leads = by('meta');
      d.tiktok.leads = by('tiktok');
      d.organic.leads = by('organico');
      d.organic.visits = (traffic.bySource && traffic.bySource.organico) || 0;
      await saveMonthNow(state.month, d);
      await renderTab();
      toast(`Importados ${leads.length} leads del mes (Meta ${d.meta.leads}, TikTok ${d.tiktok.leads}, orgánicos ${d.organic.leads}).`, 'info');
    });
    $('#kExample').addEventListener('click', async () => {
      await saveMonthNow(state.month, {
        meta: { inv: 250, reach: 24500, impr: 61000, clicks: 640, leads: 27 },
        tiktok: { inv: 150, reach: 19000, impr: 52000, clicks: 300, leads: 11 },
        organic: { visits: 118, leads: 6 },
      });
      await renderTab();
      toast('Datos de ejemplo cargados para este mes.', 'info');
    });
  }

  /* =========================================================
     LEADS
     ========================================================= */
  function leadsTab() {
    const leads = srv.leads;
    const count = s => leads.filter(l => l.estado === s).length;
    const accessFor = l => {
      const inv = srv.invites.find(i => i.leadId === l.id && !i.revoked);
      if (!inv) return '';
      return inv.usedAt ? `<span class="tag tag--ok">${I('check', 12)} Con cuenta</span>` : `<span class="tag tag--sm">Invitado · ${esc(inv.code)}</span>`;
    };
    const list = state.leadFilter === 'todos' ? leads : leads.filter(l => l.estado === state.leadFilter);
    const src = App.analytics.SOURCE_LABEL;
    return `
      <div class="funnel">
        ${Object.entries(LEAD_STATES).filter(([k]) => k !== 'descartado').map(([k, v]) => `
          <div class="funnel__step"><span>${v}</span><strong>${count(k)}</strong></div>`).join('')}
      </div>
      <section class="card">
        <div class="card__head">
          <h2>Solicitudes de demostración</h2>
          <div class="actions">
            <select id="leadFilter" aria-label="Filtrar por estado">
              <option value="todos">Todos (${leads.length})</option>
              ${Object.entries(LEAD_STATES).map(([k, v]) => `<option value="${k}" ${state.leadFilter === k ? 'selected' : ''}>${v} (${count(k)})</option>`).join('')}
            </select>
            <button class="btn btn--ghost btn--sm" id="leadExport" ${leads.length ? '' : 'disabled'}>${I('download', 16)} Exportar CSV</button>
            <button class="btn btn--ghost btn--sm" id="leadSample">Agregar leads de ejemplo</button>
          </div>
        </div>
        ${list.length ? `<div class="table-wrap"><table class="table table--compact">
          <thead><tr><th>Fecha</th><th>Contacto</th><th>Negocio</th><th>Ciudad</th><th>Origen</th><th>Estado</th><th></th></tr></thead>
          <tbody>${list.map(l => `
            <tr>
              <td class="nowrap">${fmtDateTime(l.fecha)}</td>
              <td><strong>${esc(l.nombre)}</strong><small class="muted">${esc(l.telefono)}${l.correo ? ' · ' + esc(l.correo) : ''}</small></td>
              <td>${esc(l.negocio)}<small class="muted">${esc(l.tipo)}${l.productos ? ' · ' + esc(l.productos) + ' productos' : ''}</small>${l.mensaje ? `<small class="lead-msg">“${esc(l.mensaje)}”</small>` : ''}</td>
              <td>${esc(l.ciudad || '')}</td>
              <td><span class="tag tag--sm">${esc(src[l.origen] || l.origen)}</span></td>
              <td><select class="lead-state" data-id="${l.id}" aria-label="Estado">${Object.entries(LEAD_STATES).map(([k, v]) => `<option value="${k}" ${l.estado === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
              <td class="nowrap">
                <a class="icon-btn" href="https://wa.me/504${l.telefono.replace(/\D/g, '').slice(-8)}?text=${encodeURIComponent(`Hola ${l.nombre.split(' ')[0]}, te escribimos de Inventelligence para agendar tu demostración gratuita.`)}" target="_blank" rel="noopener" title="Escribir por WhatsApp" aria-label="Escribir por WhatsApp">${I('chat', 16)}</a>
                <button class="btn btn--soft btn--sm" data-invite="${l.id}" title="Crear código de acceso">${I('shield', 14)} Dar acceso</button>
                <button class="icon-btn" data-del="${l.id}" title="Eliminar" aria-label="Eliminar">${I('trash', 16)}</button>
                <div class="access-state">${accessFor(l)}</div>
              </td>
            </tr>`).join('')}</tbody></table></div>`
        : `<div class="empty">${I('user', 26)}<p>Aún no hay leads${state.leadFilter !== 'todos' ? ' con este estado' : ''}. Llena el formulario del sitio para probar.</p><a class="btn btn--primary btn--sm" href="#/contacto">Ir al formulario</a></div>`}
      </section>`;
  }

  function bindLeads() {
    $('#leadFilter').addEventListener('change', e => { state.leadFilter = e.target.value; renderTab(); });
    $$('.lead-state').forEach(s => s.addEventListener('change', () =>
      act(api('/leads/' + s.dataset.id, { method: 'PATCH', body: { estado: s.value } }))));
    $$('[data-del]').forEach(b => b.addEventListener('click', () => {
      if (confirmDelete()) act(api('/leads/' + b.dataset.del, { method: 'DELETE' }), 'Lead eliminado.');
    }));
    $$('[data-invite]').forEach(b => b.addEventListener('click', () => {
      const l = srv.leads.find(x => x.id === b.dataset.invite);
      inviteModal({ leadId: l.id, nombre: l.nombre, email: l.correo, negocio: l.negocio, telefono: l.telefono });
    }));
    const exp = $('#leadExport');
    if (exp) exp.addEventListener('click', () => {
      const leads = srv.leads;
      const cols = ['fecha', 'nombre', 'negocio', 'tipo', 'ciudad', 'telefono', 'correo', 'productos', 'mensaje', 'origen', 'pagina', 'estado'];
      download(`leads_${monthKey()}.csv`, toCsv([cols, ...leads.map(l => cols.map(c => l[c]))]));
    });
    $('#leadSample').addEventListener('click', async () => {
      const now = Date.now();
      const sample = [
        ['Negocio de ejemplo A', 'Ferretería', 'San Pedro Sula', 'meta', 'demo'],
        ['Negocio de ejemplo B', 'Farmacia', 'Tegucigalpa', 'tiktok', 'contactado'],
        ['Negocio de ejemplo C', 'Distribuidora', 'San Pedro Sula', 'organico', 'nuevo'],
        ['Negocio de ejemplo D', 'Minimarket / tienda de conveniencia', 'Tegucigalpa', 'meta', 'nuevo'],
      ].map(([negocio, tipo, ciudad, origen, estado], i) => ({
        nombre: `Contacto de ejemplo ${i + 1}`, negocio, tipo, ciudad, telefono: '9000-000' + i, correo: '',
        mensaje: '', origen, pagina: '/', estado,
      }));
      for (const lead of sample) { try { await api('/leads', { method: 'POST', body: lead }); } catch (e) { toast(e.message, 'info'); break; } }
      await renderTab();
      toast('Se agregaron 4 leads de ejemplo.', 'info');
    });
  }

  /* =========================================================
     ACCESOS (usuarios e invitaciones)
     ========================================================= */
  const confirmDelete = () => window.confirm('¿Seguro que quieres eliminarlo?');

  function inviteStatus(i) {
    if (i.usedAt) return '<span class="tag tag--ok">Usada</span>';
    if (i.revoked) return '<span class="tag tag--sm">Anulada</span>';
    if (i.expired) return '<span class="tag tag--warn">Vencida</span>';
    return '<span class="tag">Pendiente</span>';
  }

  const activationLink = i => `${location.origin}${location.pathname}#/activar?codigo=${encodeURIComponent(i.code)}&correo=${encodeURIComponent(i.email)}`;
  const inviteMessage = i => `Hola ${(i.name || '').split(' ')[0] || ''}, ya tienes acceso a Inventelligence. Entra aquí y crea tu contraseña: ${activationLink(i)}\nTu código de invitación es ${i.code} (vence en 14 días).`;
  const inviteWa = i => i.phone && i.phone.replace(/\D/g, '').length >= 8
    ? `https://wa.me/504${i.phone.replace(/\D/g, '').slice(-8)}?text=${encodeURIComponent(inviteMessage(i))}`
    : `https://wa.me/?text=${encodeURIComponent(inviteMessage(i))}`;

  function accesosTab() {
    const clients = srv.users.filter(u => u.role === 'cliente');
    const pending = srv.invites.filter(i => !i.usedAt && !i.revoked && !i.expired).length;
    return `
      <div class="kpis kpis--3">
        <div class="kpi"><span class="kpi__label">Clientes con cuenta</span><span class="kpi__value">${clients.filter(u => u.active).length}</span></div>
        <div class="kpi kpi--medio"><span class="kpi__label">Invitaciones pendientes</span><span class="kpi__value">${pending}</span></div>
        <div class="kpi kpi--primary"><span class="kpi__label">Leads que activaron su cuenta</span><span class="kpi__value">${srv.invites.filter(i => i.usedAt && i.leadId).length}</span><span class="kpi__sub">de ${srv.leads.length} leads</span></div>
      </div>
      <section class="card">
        <div class="card__head">
          <h2>${I('shield', 18)} Invitaciones</h2>
          <button class="btn btn--primary btn--sm" id="newInvite">${I('user', 16)} Nueva invitación</button>
        </div>
        ${srv.invites.length ? `<div class="table-wrap"><table class="table table--compact">
          <thead><tr><th>Código</th><th>Para</th><th>Creada</th><th>Vence</th><th>Estado</th><th></th></tr></thead>
          <tbody>${srv.invites.map(i => `<tr>
            <td class="mono"><strong>${esc(i.code)}</strong></td>
            <td><strong>${esc(i.name || '—')}</strong><small class="muted">${esc(i.email)}${i.business ? ' · ' + esc(i.business) : ''}</small></td>
            <td class="nowrap">${fmtDateTime(i.createdAt)}</td>
            <td class="nowrap">${fmtDateTime(i.expires)}</td>
            <td>${inviteStatus(i)}</td>
            <td class="nowrap">${!i.usedAt && !i.revoked && !i.expired ? `
              <a class="icon-btn" href="${inviteWa(i)}" target="_blank" rel="noopener" title="Enviar por WhatsApp" aria-label="Enviar por WhatsApp">${I('chat', 16)}</a>
              <button class="icon-btn" data-copy="${esc(i.code)}" title="Copiar mensaje" aria-label="Copiar mensaje">${I('file', 16)}</button>
              <button class="icon-btn" data-revoke="${esc(i.code)}" title="Anular" aria-label="Anular">${I('x', 16)}</button>` : ''}</td>
          </tr>`).join('')}</tbody></table></div>`
        : `<div class="empty">${I('shield', 26)}<p>Aún no hay invitaciones. Crea una desde un lead (botón “Dar acceso”) o con “Nueva invitación”.</p></div>`}
      </section>
      <section class="card">
        <div class="card__head"><h2>${I('user', 18)} Usuarios</h2></div>
        <div class="table-wrap"><table class="table table--compact">
          <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Creado</th><th>Último ingreso</th><th>Acceso</th></tr></thead>
          <tbody>${srv.users.map(u => `<tr>
            <td><strong>${esc(u.name)}</strong>${u.business ? `<small class="muted">${esc(u.business)}</small>` : ''}</td>
            <td>${esc(u.email)}</td>
            <td><span class="tag ${u.role === 'admin' ? '' : 'tag--sm'}">${u.role === 'admin' ? 'Equipo' : 'Cliente'}</span></td>
            <td class="nowrap">${u.createdAt ? fmtDateTime(u.createdAt) : '—'}</td>
            <td class="nowrap">${u.lastLogin ? fmtDateTime(u.lastLogin) : '—'}</td>
            <td>${u.id === App.auth.user.id ? '<span class="muted small">Tú</span>' : `<label class="switch"><input type="checkbox" data-user="${u.id}" ${u.active ? 'checked' : ''} /><span></span>${u.active ? 'Activo' : 'Bloqueado'}</label>`}</td>
          </tr>`).join('')}</tbody>
        </table></div>
      </section>`;
  }

  function bindAccesos() {
    $('#newInvite').addEventListener('click', () => inviteModal({}));
    $$('[data-revoke]').forEach(b => b.addEventListener('click', () => act(api('/invitaciones/' + encodeURIComponent(b.dataset.revoke), { method: 'DELETE' }), 'Invitación anulada.')));
    $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
      const i = srv.invites.find(x => x.code === b.dataset.copy);
      try { await navigator.clipboard.writeText(inviteMessage(i)); toast('Mensaje copiado.'); } catch (e) { window.prompt('Copia el mensaje:', inviteMessage(i)); }
    }));
    $$('[data-user]').forEach(c => c.addEventListener('change', () =>
      act(api('/usuarios/' + c.dataset.user, { method: 'PATCH', body: { active: c.checked } }), c.checked ? 'Acceso reactivado.' : 'Acceso bloqueado.')));
  }

  // Ventana para crear una invitación (desde un lead o en blanco)
  function inviteModal(pre) {
    const el = document.createElement('div');
    el.className = 'ar-modal ar-modal--sheet';
    el.id = 'inviteModal';
    el.innerHTML = `
      <div class="ar-sheet modal-sm">
        <header class="ar-sheet__head">
          <div><h2>Dar acceso a Inventelligence</h2><p class="muted small">Se creará un código de un solo uso que vence en 14 días.</p></div>
          <button class="icon-btn" data-close aria-label="Cerrar">${I('x', 20)}</button>
        </header>
        <form class="auth-form modal-body" id="invForm" novalidate>
          <div class="field"><label for="ivEmail">Correo del cliente *</label><input id="ivEmail" type="email" required value="${esc(pre.email || '')}" placeholder="nombre@correo.com" /></div>
          <div class="field-row">
            <div class="field"><label for="ivName">Nombre</label><input id="ivName" value="${esc(pre.nombre || '')}" /></div>
            <div class="field"><label for="ivPhone">WhatsApp</label><input id="ivPhone" value="${esc(pre.telefono || '')}" /></div>
          </div>
          <div class="field"><label for="ivBiz">Negocio</label><input id="ivBiz" value="${esc(pre.negocio || '')}" /></div>
          <div class="msg msg--error" id="ivError" hidden></div>
          <button class="btn btn--primary btn--block" type="submit">${I('shield', 16)} Crear código de acceso</button>
        </form>
      </div>`;
    document.body.appendChild(el);
    document.body.classList.add('no-scroll');
    const closeModal = () => { el.remove(); document.body.classList.remove('no-scroll'); };
    el.querySelector('[data-close]').onclick = closeModal;
    el.addEventListener('click', e => { if (e.target === el) closeModal(); });
    (pre.email ? $('#ivName') : $('#ivEmail')).focus();

    $('#invForm').addEventListener('submit', async e => {
      e.preventDefault();
      const err = $('#ivError');
      try {
        const { invite } = await api('/invitaciones', { method: 'POST', body: {
          email: $('#ivEmail').value.trim(), nombre: $('#ivName').value.trim(), telefono: $('#ivPhone').value.trim(),
          negocio: $('#ivBiz').value.trim(), leadId: pre.leadId || '',
        } });
        el.querySelector('.ar-sheet').innerHTML = `
          <div class="invite-done">
            <div class="lead-success__icon">${I('check', 30)}</div>
            <h2>Código creado</h2>
            <div class="invite-code">${esc(invite.code)}</div>
            <p class="muted small">Para <strong>${esc(invite.email)}</strong>. Vence el ${fmtDate(invite.expires, { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
            <textarea readonly rows="4" class="invite-msg">${esc(inviteMessage(invite))}</textarea>
            <div class="actions actions--center">
              <a class="btn btn--wa" href="${inviteWa(invite)}" target="_blank" rel="noopener">${I('chat', 16)} Enviar por WhatsApp</a>
              <button class="btn btn--ghost" id="ivCopy">${I('file', 16)} Copiar mensaje</button>
              <button class="btn btn--ghost" id="ivClose">Listo</button>
            </div>
          </div>`;
        $('#ivCopy').onclick = async () => { try { await navigator.clipboard.writeText(inviteMessage(invite)); toast('Mensaje copiado.'); } catch (x) { $('.invite-msg').select(); } };
        $('#ivClose').onclick = () => { closeModal(); renderTab(); };
      } catch (x) {
        err.hidden = false;
        err.innerHTML = `${I('alert', 18)} <span>${esc(x.message)}</span>`;
      }
    });
  }

  /* =========================================================
     TRÁFICO
     ========================================================= */
  function traficoTab() {
    const st = srv.traffic || { sessions: 0, views: 0, bySource: {}, byPage: {} };
    const leadsMonth = srv.leads.filter(l => monthKey(new Date(l.fecha)) === state.month).length;
    const src = App.analytics.SOURCE_LABEL;
    const sources = Object.entries(st.bySource).sort((a, b) => b[1] - a[1]);
    const pages = Object.entries(st.byPage).sort((a, b) => b[1] - a[1]).slice(0, 10);
    return `
      <div class="results-bar">
        <label class="inline">Mes <input type="month" id="tMonth" value="${state.month}" /></label>
        <button class="btn btn--ghost btn--sm" id="tReset">${I('trash', 16)} Borrar estadísticas</button>
      </div>
      <div class="kpis kpis--3">
        <div class="kpi"><span class="kpi__label">Visitas (sesiones)</span><span class="kpi__value">${fmt(st.sessions)}</span></div>
        <div class="kpi"><span class="kpi__label">Páginas vistas</span><span class="kpi__value">${fmt(st.views)}</span></div>
        <div class="kpi kpi--primary"><span class="kpi__label">Conversión del sitio</span><span class="kpi__value">${st.sessions ? pct((leadsMonth / st.sessions) * 100) : '—'}</span><span class="kpi__sub">${leadsMonth} leads ÷ ${st.sessions} visitas</span></div>
      </div>
      <div class="grid grid--2">
        <section class="card"><div class="card__head"><h2>Visitas por origen</h2></div>
          ${sources.length ? App.charts.hbars(sources.map(([k, v]) => ({ label: src[k] || k, value: v }))) : '<div class="empty"><p>Sin visitas registradas este mes.</p></div>'}
        </section>
        <section class="card"><div class="card__head"><h2>Páginas más vistas</h2></div>
          ${pages.length ? App.charts.hbars(pages.map(([k, v]) => ({ label: k === '/' ? 'Inicio' : k, value: v, color: 'var(--accent)' }))) : '<div class="empty"><p>Sin datos.</p></div>'}
        </section>
      </div>
      <section class="card">
        <div class="card__head"><h2>${I('bulb', 18)} Cómo medir el origen de cada visita</h2></div>
        <p>Cada anuncio debe enlazar al sitio con un parámetro de origen. El sitio lo detecta y lo guarda junto con el lead:</p>
        <ul class="code-list">
          <li><code>index.html#/?utm_source=meta</code> → anuncios de Facebook e Instagram</li>
          <li><code>index.html#/?utm_source=tiktok</code> → anuncios de TikTok</li>
          <li><code>index.html#/?utm_source=whatsapp</code> → enlaces compartidos por WhatsApp</li>
        </ul>
        <p class="muted small">Las visitas desde Google, Bing u otros buscadores se reconocen automáticamente como orgánicas. Las visitas se guardan en la base de datos del sitio; al publicarlo se complementa con Google Search Console, como indica el plan.</p>
      </section>`;
  }

  function bindTrafico() {
    $('#tMonth').addEventListener('change', e => { state.month = e.target.value || monthKey(); renderTab(); });
    $('#tReset').addEventListener('click', async () => {
      if (!window.confirm('¿Borrar las estadísticas de visitas de este mes?')) return;
      await App.analytics.reset(state.month);
      await renderTab();
      toast('Estadísticas borradas.', 'info');
    });
  }

  /* =========================================================
     PROPUESTA PUBLICITARIA (4.5)
     ========================================================= */
  function anunciosTab() {
    const A = App.content.ads;
    return `
      <p class="intro">Piezas diseñadas para la campaña. Todas comparten el mensaje central, la paleta y el tono cercano definidos en el plan, y llevan un llamado a la acción claro.</p>

      <div class="ads-grid">
        <section class="ad-spec">
          <h2>Anuncio para Facebook e Instagram (feed)</h2>
          <dl><dt>Objetivo</dt><dd>Interés y mensajes (anuncio de clic a WhatsApp)</dd>
              <dt>Público</dt><dd>Propietarios y administradores de pymes en SPS y Tegucigalpa, 25 a 55 años</dd>
              <dt>Formato</dt><dd>Imagen cuadrada 1080 × 1080</dd>
              <dt>CTA</dt><dd>${esc(A.feed.cta)}</dd></dl>
          <div class="fb-ad">
            <div class="fb-ad__head"><span class="avatar">IN</span><div><strong>${App.config.brand}</strong><small>Publicidad</small></div></div>
            <p class="fb-ad__text">${esc(A.feed.primaryText)}</p>
            <div class="fb-ad__creative">
              <div class="creative">
                <span class="creative__tag">¿Cuánto pedir esta semana?</span>
                <div class="creative__card">
                  <div class="creative__row"><span>Cemento gris 42.5 kg</span><span class="badge badge--alto">Se agota en 2 días</span></div>
                  <div class="creative__row"><span>Orden sugerida</span><strong>75 sacos</strong></div>
                  <p>${I('sparkles', 14)} “El proveedor tarda 3 días y vendes 12 sacos al día.”</p>
                </div>
                <strong class="creative__title">Anticipa la demanda.<br>Decide con IA.</strong>
              </div>
            </div>
            <div class="fb-ad__foot"><div><small>DEMOSTRACIÓN GRATUITA</small><strong>${esc(A.feed.headline)}</strong><small>${esc(A.feed.description)}</small></div><span class="btn btn--sm btn--soft">${I('chat', 14)} ${esc(A.feed.cta)}</span></div>
          </div>
        </section>

        <section class="ad-spec">
          <h2>Historia de Instagram con encuesta</h2>
          <dl><dt>Objetivo</dt><dd>Comunidad e interacción (pilar Comunidad)</dd>
              <dt>Formato</dt><dd>Vertical 1080 × 1920</dd>
              <dt>CTA</dt><dd>Escribir por WhatsApp</dd></dl>
          <div class="phone">
            <div class="story">
              <div class="story__bars"><span class="on"></span><span></span><span></span></div>
              <div class="story__user"><span class="avatar avatar--sm">IN</span> inventelligence.hn</div>
              <p class="story__title">${esc(A.story.question)}</p>
              <div class="poll">${A.story.options.map((o, i) => `<span class="${i === 1 ? 'win' : ''}">${esc(o)}<em>${i === 1 ? '68 %' : '32 %'}</em></span>`).join('')}</div>
              <p class="story__hint">Si respondiste “cuando algo se agota”… tenemos algo para ti 👇</p>
              <span class="story__cta">${I('chat', 16)} Escríbenos por WhatsApp</span>
            </div>
          </div>
        </section>

        <section class="ad-spec">
          <h2>Publicación promocional para TikTok</h2>
          <dl><dt>Objetivo</dt><dd>Reconocimiento y atracción</dd>
              <dt>Formato</dt><dd>Video vertical de 30 s, con subtítulos</dd>
              <dt>CTA</dt><dd>Visitar la página web</dd></dl>
          <div class="phone">
            <div class="tiktok">
              <div class="tiktok__video">
                <span class="tiktok__hook">¿Te ha pasado?</span>
                <div class="tiktok__shelf"><span></span><span></span><span class="empty"></span><span></span></div>
                <span class="tiktok__sub">“Un cliente pide cemento… y no hay.”</span>
              </div>
              <div class="tiktok__side">
                <span class="avatar avatar--sm">IN</span>
                <span>${I('heart', 22)}<small>2.1k</small></span>
                <span>${I('chat', 22)}<small>148</small></span>
                <span>${I('share', 22)}<small>96</small></span>
              </div>
              <div class="tiktok__caption"><strong>@inventelligence.hn</strong><p>${esc(A.tiktok.caption)}</p><small>${I('music', 12)} ${esc(A.tiktok.sound)}</small></div>
            </div>
          </div>
          <p class="muted small">Las cifras de interacción del mockup son ilustrativas.</p>
        </section>
      </div>

      <section class="card">
        <div class="card__head"><h2>${I('play', 18)} Guion del video de TikTok (30 s)</h2></div>
        <div class="table-wrap"><table class="table table--compact">
          <thead><tr><th>Tiempo</th><th>Escena</th><th>Texto / voz</th><th>Visual</th></tr></thead>
          <tbody>${A.tiktok.script.map(s => `<tr><td class="nowrap"><strong>${s.t}</strong></td><td>${s.escena}</td><td>${esc(s.texto)}</td><td>${esc(s.visual)}</td></tr>`).join('')}</tbody>
        </table></div>
        <p class="muted small">Recomendaciones del plan: grabar en vertical con el celular, mantener un estilo natural y poco editado, y agregar subtítulos para quienes ven sin sonido.</p>
      </section>

      <section class="ad-spec">
        <h2>Banner publicitario (1200 × 628)</h2>
        <div class="banner">
          <div class="banner__text">
            <span class="banner__brand"><span class="avatar avatar--sm">IN</span> ${App.config.brand}</span>
            <strong>${esc(A.banner.title)}</strong>
            <p>${esc(A.banner.text)}</p>
            <span class="btn btn--light btn--sm">${esc(A.banner.cta)} ${I('arrow', 14)}</span>
          </div>
          <div class="banner__visual">
            <div class="banner__chip banner__chip--a">${I('alert', 14)} 3 por agotarse</div>
            <div class="banner__chip banner__chip--b">${I('check', 14)} Orden sugerida lista</div>
            <div class="banner__chip banner__chip--c">${I('sparkles', 14)} Explicada con IA</div>
          </div>
        </div>
      </section>`;
  }

  /* =========================================================
     PLAN DE CONTENIDOS (4.3 y 4.4)
     ========================================================= */
  function planTab() {
    const C = App.content;
    return `
      <section class="card">
        <div class="card__head"><h2>Herramientas de marketing digital (4.3)</h2></div>
        <div class="tools">${C.tools.map(t => `
          <article class="tool"><div class="tool__icon">${I(t.icon, 20)}</div><div><h3>${t.name}</h3><p>${t.use}</p><small><strong>Objetivo:</strong> ${t.goal}</small></div></article>`).join('')}</div>
      </section>

      <section class="card">
        <div class="card__head"><h2>Función de cada canal (Tabla 1)</h2></div>
        <div class="table-wrap"><table class="table table--compact">
          <thead><tr><th>Canal</th><th>Papel en el recorrido</th><th>Contenido principal</th><th>Frecuencia</th><th>Llamado a la acción</th></tr></thead>
          <tbody>${C.channels.map(c => `<tr><td><strong>${c.canal}</strong></td><td>${c.papel}</td><td>${c.contenido}</td><td>${c.frecuencia}</td><td>${c.cta}</td></tr>`).join('')}</tbody>
        </table></div>
      </section>

      <section class="card">
        <div class="card__head"><h2>Fases de la estrategia (Tabla 2)</h2><span class="muted small">Presupuesto de pauta: US$${App.config.adBudget} mensuales</span></div>
        <ol class="timeline">${C.phases.map((p, i) => `
          <li><span class="timeline__num">${i + 1}</span><div><h3>${p.fase} <small>${p.periodo}</small></h3><p><strong>${p.objetivo}.</strong> ${p.acciones}</p></div></li>`).join('')}</ol>
      </section>

      <div class="grid grid--2">
        <section class="card">
          <div class="card__head"><h2>Pilares de contenido (Tabla 4)</h2></div>
          <div class="pillars">${C.pillars.map(p => `
            <div class="pillar"><div class="pillar__row"><strong>${p.pilar}</strong><span>${p.peso} %</span></div>
            <div class="pillar__bar"><span style="width:${p.peso * 2.5}%"></span></div>
            <small>${p.proposito}. Ej.: ${p.ejemplo}</small></div>`).join('')}</div>
        </section>
        <section class="card">
          <div class="card__head"><h2>Calendario editorial semanal (Tabla 5)</h2></div>
          <ul class="week">${C.calendar.map(c => `
            <li><span class="week__day">${c.dia.slice(0, 3)}</span><div><strong>${c.tipo}</strong><p>${c.ejemplo}</p><small>${c.canales}</small></div></li>`).join('')}</ul>
        </section>
      </div>

      <section class="card">
        <div class="card__head"><h2>Palabras clave y páginas del sitio (Tabla 3)</h2><span class="muted small">Implementadas en este sitio</span></div>
        <div class="table-wrap"><table class="table table--compact">
          <thead><tr><th>Palabra clave</th><th>Intención</th><th>Página de destino</th></tr></thead>
          <tbody>${C.keywords.map(k => `<tr><td><strong>${k.kw}</strong></td><td>${k.intent}</td><td><a class="link" href="${k.href}">${k.page} ${I('arrow', 14)}</a></td></tr>`).join('')}</tbody>
        </table></div>
      </section>`;
  }

  /* =========================================================
     Página
     ========================================================= */
  async function renderTab() {
    $$('.tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === state.tab));
    const box = $('#tabContent');
    if (!box) return;
    const map = { kpis: [kpisTab, bindKpis], leads: [leadsTab, bindLeads], accesos: [accesosTab, bindAccesos], trafico: [traficoTab, bindTrafico], anuncios: [anunciosTab], plan: [planTab] };
    const [tpl, bind] = map[state.tab] || map.kpis;
    if (['kpis', 'leads', 'accesos', 'trafico'].includes(state.tab)) {
      if (!box.innerHTML) box.innerHTML = '<div class="empty"><span class="spinner spinner--dark"></span><p>Cargando…</p></div>';
      try { await loadServer(); } catch (e) {
        box.innerHTML = `<div class="msg msg--error">${I('alert', 18)} <span>${esc(e.message)}</span></div>`;
        return;
      }
    }
    box.innerHTML = tpl();
    if (bind) bind();
  }

  App.pages.admin = {
    requires: 'admin',
    render(view, { query }) {
      if (query.tab && TABS.some(t => t.id === query.tab)) state.tab = query.tab;
      view.innerHTML = `
        <section class="app-head app-head--admin">
          <div class="container">
            <div class="app-head__row">
              <div>
                <nav class="crumbs"><a href="#/">Inicio</a> / <span>Panel de marketing</span></nav>
                <h1>Panel de marketing</h1>
                <p>Uso interno del equipo: KPIs, leads, accesos de clientes y material de campaña.</p>
              </div>
              <span class="ai-pill">${I('user', 16)} ${esc(App.auth.user.name)}</span>
            </div>
            <nav class="tabs" role="tablist">${TABS.map(t => `<button role="tab" data-tab="${t.id}">${I(t.icon, 16)} ${t.label}</button>`).join('')}</nav>
          </div>
        </section>
        <div class="container app" id="tabContent"></div>`;
      $$('.tabs button').forEach(b => b.addEventListener('click', () => {
        state.tab = b.dataset.tab;
        history.replaceState(null, '', '#/panel?tab=' + state.tab);
        renderTab();
      }));
      renderTab();
      return { title: 'Panel de marketing', description: 'Panel interno: KPIs, leads, tráfico y propuesta publicitaria.' };
    },
  };
})(window.App = window.App || {});
