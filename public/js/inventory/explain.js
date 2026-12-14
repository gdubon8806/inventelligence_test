/* ============================================================
   inventory/explain.js — Explicación en lenguaje sencillo
   Paso 4 del flujo (4.1). Genera la explicación "verificada" con
   plantillas a partir de las cifras calculadas. Es la explicación
   que se muestra cuando no hay conexión con la IA generativa y la
   que sirve de respaldo si la IA menciona cifras incorrectas.
   ============================================================ */
(function (App) {
  const { fmt, money } = App.utils;
  const longDate = t => (t ? new Date(t).toLocaleDateString('es-HN', { weekday: 'long', day: 'numeric', month: 'long' }) : '');

  function trendText(t) {
    if (t.label === 'alza') return `Las ventas vienen subiendo: en las últimas semanas vende alrededor de ${fmt(Math.abs(t.pct))} % más que antes.`;
    if (t.label === 'baja') return `Las ventas vienen bajando: en las últimas semanas vende alrededor de ${fmt(Math.abs(t.pct))} % menos que antes.`;
    return 'Las ventas se han mantenido estables.';
  }

  // Resumen en el formato del ejemplo del documento (4.1)
  function summary(r) {
    const base = `${r.sku}: stock actual ${fmt(r.stock)} unidades; demanda esperada durante los ${fmt(r.leadTime)} días de entrega: ${fmt(Math.ceil(r.leadDemand))} unidades.`;
    switch (r.risk) {
      case 'alto': return `${base} Riesgo alto de quiebre. Orden sugerida: ${fmt(r.suggestedOrder)} unidades. Pendiente de aprobación del usuario.`;
      case 'medio': return `${base} Conviene pedir en esta revisión. Orden sugerida: ${fmt(r.suggestedOrder)} unidades. Pendiente de aprobación del usuario.`;
      case 'exceso': return `${base} Hay inventario para unos ${fmt(r.coverageDays)} días. No se recomienda comprar.`;
      default: return `${base} El inventario es suficiente por ahora. No se recomienda comprar.`;
    }
  }

  function detail(r, params) {
    const out = [];
    out.push(`Usted vende en promedio unas ${fmt(r.weeklyForecast)} unidades por semana de ${r.name} (unas ${fmt(r.dailyDemand, 1)} al día). ${trendText(r.trend)}`);

    if (r.risk === 'alto') {
      out.push(`Con ${fmt(r.stock)} unidades en bodega le alcanza para unos ${fmt(r.coverageDays, 1)} días, pero el proveedor tarda ${fmt(r.leadTime)} días en entregar. Aunque pida hoy, es probable que el producto se agote antes de recibir el pedido, aproximadamente el ${longDate(r.stockoutDate)}.`);
    } else if (r.risk === 'medio') {
      out.push(`Con ${fmt(r.stock)} unidades le alcanza para unos ${fmt(r.coverageDays, 1)} días. Todavía cubre la entrega del proveedor (${fmt(r.leadTime)} días), pero no llegaría con margen a la próxima revisión dentro de ${fmt(params.reviewDays)} días.`);
    } else if (r.risk === 'exceso') {
      out.push(`Tiene ${fmt(r.stock)} unidades, suficientes para unos ${fmt(r.coverageDays)} días, más de los ${fmt(params.excessDays)} días que se consideran razonables.` +
        (r.excessValue ? ` Aproximadamente ${money(r.excessValue)} están inmovilizados en mercancía que sobra.` : '') +
        ' Conviene no volver a pedir por ahora y, si es posible, promocionarlo.');
    } else {
      out.push(`Con ${fmt(r.stock)} unidades le alcanza para unos ${fmt(r.coverageDays, 1)} días, lo que cubre la entrega del proveedor y la próxima revisión. No necesita comprar todavía.`);
    }

    if (r.suggestedOrder > 0) {
      out.push(`La orden sugerida de ${fmt(r.suggestedOrder)} unidades cubre lo que se venderá durante la entrega (${fmt(Math.ceil(r.leadDemand))}), un colchón de seguridad de ${fmt(Math.ceil(r.safetyStock))} unidades por si las ventas varían y lo que se venderá hasta la próxima revisión (${fmt(params.reviewDays)} días).` +
        (r.orderValue != null ? ` Costo estimado: ${money(r.orderValue)}.` : ''));
      out.push('La decisión final es suya: puede aprobar, ajustar la cantidad o rechazar la sugerencia.');
    }
    return out;
  }

  // Datos que se envían a la IA generativa: solo cifras ya calculadas
  function facts(r, params) {
    return {
      sku: r.sku,
      producto: r.name,
      categoria: r.category,
      stock_actual: r.stock,
      dias_entrega_proveedor: r.leadTime,
      ventas_semanales: r.weeklySales,
      venta_promedio_semanal: Math.round(r.weeklyForecast),
      venta_promedio_diaria: +r.dailyDemand.toFixed(1),
      tendencia: r.trend.label,
      variacion_tendencia_pct: Math.round(r.trend.pct),
      demanda_durante_entrega: Math.ceil(r.leadDemand),
      stock_seguridad: Math.ceil(r.safetyStock),
      punto_reorden: Math.ceil(r.reorderPoint),
      dias_cobertura: isFinite(r.coverageDays) ? +r.coverageDays.toFixed(1) : null,
      dias_hasta_revision: params.reviewDays,
      umbral_exceso_dias: params.excessDays,
      riesgo: { alto: 'alto de quiebre', medio: 'pedir en esta revisión', exceso: 'posible exceso', ok: 'sin acción' }[r.risk],
      orden_sugerida: r.suggestedOrder,
      costo_unitario_lempiras: r.unitCost,
      costo_orden_lempiras: r.orderValue,
      valor_inmovilizado_lempiras: r.excessValue || null,
    };
  }

  App.explain = { summary, detail, facts };
})(window.App = window.App || {});
