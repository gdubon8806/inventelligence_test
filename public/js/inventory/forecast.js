/* ============================================================
   inventory/forecast.js — Motor de cálculo
   Pasos 2 y 3 del flujo (4.1): pronóstico de demanda por producto
   e identificación de riesgo de quiebre o de exceso.

   Todas las cifras que explica la IA salen de aquí.
   ============================================================ */
(function (App) {
  // Valor z según el nivel de servicio (probabilidad de no quedarse sin stock)
  const Z = { 90: 1.28, 95: 1.65, 98: 2.05 };

  const DEFAULT_PARAMS = { serviceLevel: 95, reviewDays: 7, excessDays: 60, packSize: 5 };

  const mean = a => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);

  function stdDev(a) {
    if (a.length < 2) return 0;
    const m = mean(a);
    return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1));
  }

  // Promedio móvil ponderado: las semanas recientes pesan más (pesos 1, 2, 3…)
  function weightedAverage(a) {
    let num = 0;
    let den = 0;
    a.forEach((v, i) => { num += v * (i + 1); den += i + 1; });
    return den ? num / den : 0;
  }

  // Compara la mitad reciente del historial con la mitad anterior
  function trend(a) {
    const half = Math.floor(a.length / 2);
    const prev = mean(a.slice(0, half));
    const recent = mean(a.slice(a.length - half));
    if (prev === 0) return { label: recent > 0 ? 'alza' : 'estable', pct: 0 };
    const pct = ((recent - prev) / prev) * 100;
    return { label: pct > 8 ? 'alza' : pct < -8 ? 'baja' : 'estable', pct };
  }

  const roundUp = (n, step) => Math.ceil(n / step) * step;

  function analyze(p, params) {
    const z = Z[params.serviceLevel] || 1.65;
    const weeklyForecast = weightedAverage(p.weeklySales);
    const dailyDemand = weeklyForecast / 7;
    const dailyStd = stdDev(p.weeklySales) / Math.sqrt(7);

    const leadDemand = dailyDemand * p.leadTime;              // se vende mientras llega el pedido
    const safetyStock = z * dailyStd * Math.sqrt(p.leadTime); // colchón por variabilidad
    const reorderPoint = leadDemand + safetyStock;
    const reviewDemand = dailyDemand * params.reviewDays;     // se vende hasta la próxima revisión
    const targetStock = reorderPoint + reviewDemand;
    const coverageDays = dailyDemand > 0 ? p.stock / dailyDemand : Infinity;

    let risk;
    if (dailyDemand > 0 && p.stock < leadDemand) risk = 'alto';
    else if (dailyDemand > 0 && p.stock < targetStock) risk = 'medio';
    else if (coverageDays > params.excessDays) risk = 'exceso';
    else risk = 'ok';

    const suggestedOrder = (risk === 'alto' || risk === 'medio')
      ? roundUp(Math.max(0, targetStock - p.stock), params.packSize || 1)
      : 0;

    const stockoutDate = isFinite(coverageDays) ? Date.now() + coverageDays * 86400000 : null;
    const excessUnits = risk === 'exceso' ? Math.max(0, p.stock - Math.ceil(dailyDemand * params.excessDays)) : 0;

    return {
      ...p,
      weeklyForecast, dailyDemand, dailyStd,
      leadDemand, safetyStock, reorderPoint, reviewDemand, targetStock,
      coverageDays, stockoutDate,
      trend: trend(p.weeklySales),
      risk, suggestedOrder,
      orderValue: p.unitCost != null ? suggestedOrder * p.unitCost : null,
      stockValue: p.unitCost != null ? p.stock * p.unitCost : null,
      excessUnits,
      excessValue: p.unitCost != null ? excessUnits * p.unitCost : null,
    };
  }

  const RISK_ORDER = { alto: 0, medio: 1, exceso: 2, ok: 3 };

  function analyzeAll(products, params) {
    return products
      .map(p => analyze(p, { ...DEFAULT_PARAMS, ...params }))
      .sort((a, b) => RISK_ORDER[a.risk] - RISK_ORDER[b.risk] || a.coverageDays - b.coverageDays);
  }

  App.forecast = { analyzeAll, DEFAULT_PARAMS, Z };
})(window.App = window.App || {});
