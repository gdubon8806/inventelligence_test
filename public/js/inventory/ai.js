/* ============================================================
   inventory/ai.js — Conexión con la IA generativa
   - Si el sitio corre con el servidor (npm run dev) y hay
     una API key configurada, la explicación la redacta un modelo de IA.
   - Si no, se usa la explicación local (inventory/explain.js).
   - Regla del proyecto: "la IA no inventa números". Toda cifra que
     escriba el modelo se compara con las cifras calculadas; si
     aparece un número que no existe, se descarta su texto.
   ============================================================ */
(function (App) {
  let status = { mode: 'local', model: null, server: false, available: false, checked: false };
  const cache = new Map();

  async function detect() {
    if (status.checked) return status;
    status.checked = true;
    if (!/^https?:/.test(location.protocol)) return status;
    try {
      const res = await fetch(App.config.apiBase + '/salud', { cache: 'no-store' });
      const data = await res.json();
      status.server = Boolean(data.ok);
      status.available = Boolean(data.iaDisponible);
      if (data.ia) status = { mode: 'ia', model: data.modelo, server: true, available: true, checked: true };
    } catch (e) { /* sin servidor: modo local */ }
    return status;
  }

  // Normaliza un número escrito en español o inglés ("1,234.5", "1.234,5", "12,5")
  function parseNum(s) {
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'));
    if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) return Number(s.replace(/,/g, ''));
    return Number(s.replace(',', '.'));
  }

  function allowedNumbers(r, params, f) {
    const set = [];
    const add = v => { if (v !== null && v !== undefined && isFinite(v)) set.push(Number(v)); };
    Object.values(f).forEach(v => (Array.isArray(v) ? v.forEach(add) : add(v)));
    [r.weeklyForecast, r.dailyDemand, r.leadDemand, r.safetyStock, r.reorderPoint, r.targetStock,
      r.coverageDays, r.trend.pct, Math.abs(r.trend.pct), r.reviewDemand, r.weeklySales.length,
      params.serviceLevel, r.leadTime + params.reviewDays].forEach(add);
    // Cifras derivadas que el modelo suele mencionar y que salen de los mismos datos
    const ceil = v => (isFinite(v) ? Math.ceil(v) : null);
    const sales = r.weeklySales || [];
    [r.leadDemand, r.safetyStock, r.reorderPoint, r.targetStock, r.reviewDemand, r.coverageDays].forEach(v => { add(ceil(v)); add(isFinite(v) ? Math.floor(v) : null); });
    [
      r.stock + (r.suggestedOrder || 0),             // stock al recibir el pedido
      Math.abs(r.stock - ceil(r.leadDemand)),        // unidades que faltarán (o sobrarán) durante la entrega
      Math.abs(r.stock - ceil(r.reorderPoint)),
      r.leadTime - (isFinite(r.coverageDays) ? Math.floor(r.coverageDays) : 0), // días sin producto
      isFinite(r.coverageDays) ? +(r.coverageDays / 7).toFixed(1) : null,       // cobertura en semanas
      r.excessUnits, params.packSize, params.excessDays,
      sales.reduce((a, b) => a + b, 0), Math.max(...sales, 0), Math.min(...sales, Infinity),
      r.dailyDemand * 7, r.stockValue,
    ].forEach(add);
    if (r.stockoutDate) add(new Date(r.stockoutDate).getDate());
    (r.name + ' ' + r.sku).replace(/\d+(?:[.,]\d+)?/g, m => { add(parseNum(m)); return m; });
    return set;
  }

  function verifyNumbers(text, allowed) {
    const bad = [];
    const found = text.match(/\d+(?:[.,]\d+)*/g) || [];
    found.forEach(raw => {
      const n = parseNum(raw);
      if (!isFinite(n) || n <= 2) return; // números muy pequeños ("1 vez", "2 semanas")
      const ok = allowed.some(a => Math.abs(a - n) <= Math.max(0.6, Math.abs(a) * 0.01));
      if (!ok) bad.push(raw);
    });
    return { ok: bad.length === 0, bad };
  }

  async function explain(r, params) {
    const local = App.explain.detail(r, params);
    await detect();
    if (status.mode !== 'ia') return { source: 'local', paragraphs: local };

    const key = JSON.stringify([r.sku, r.stock, r.suggestedOrder, params]);
    if (cache.has(key)) return cache.get(key);

    const f = App.explain.facts(r, params);
    let result;
    try {
      const res = await fetch(App.config.apiBase + '/explicar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ datos: f }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'HTTP ' + res.status);
      }
      const { texto } = await res.json();
      const check = verifyNumbers(texto, allowedNumbers(r, params, f));
      result = check.ok
        ? { source: 'ia', paragraphs: texto.split(/\n+/).map(s => s.trim()).filter(Boolean) }
        : { source: 'local', paragraphs: local, warning: `La IA mencionó cifras que el sistema no calculó (${check.bad.join(', ')}), así que se muestra la explicación verificada.` };
    } catch (e) {
      console.warn('[IA]', e.message);
      result = { source: 'local', paragraphs: local, warning: 'No se pudo usar la IA (' + e.message + '); se muestra la explicación local.' };
    }
    cache.set(key, result);
    return result;
  }

  function reset() { status = { mode: 'local', model: null, server: false, available: false, checked: false }; cache.clear(); }

  App.ai = { detect, explain, verifyNumbers, reset, getStatus: () => status };
})(window.App = window.App || {});
