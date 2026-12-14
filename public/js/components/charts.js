/* ============================================================
   components/charts.js — Gráficos SVG/HTML sin librerías
   ============================================================ */
(function (App) {
  const { esc, fmt } = App.utils;

  // Dona con total al centro y leyenda
  function donut(data, { size = 150, thickness = 22, centerLabel = 'Total' } = {}) {
    const total = data.reduce((s, d) => s + d.value, 0);
    const r = (size - thickness) / 2;
    const c = 2 * Math.PI * r;
    let offset = 0;
    const gap = data.filter(d => d.value > 0).length > 1 ? 2 : 0;
    const arcs = data.map(d => {
      if (!d.value) return '';
      const len = (d.value / total) * c;
      const seg = `<circle r="${r}" cx="${size / 2}" cy="${size / 2}" fill="none" style="stroke:${d.color}" stroke-width="${thickness}"
        stroke-dasharray="${Math.max(0, len - gap)} ${c - Math.max(0, len - gap)}" stroke-dashoffset="${-offset}"
        transform="rotate(-90 ${size / 2} ${size / 2})"><title>${esc(d.label)}: ${d.value}</title></circle>`;
      offset += len;
      return seg;
    }).join('');
    const legend = data.map(d => `
      <li><span class="dot" style="background:${d.color}"></span>${esc(d.label)}<strong>${fmt(d.value)}</strong></li>`).join('');
    return `
      <div class="donut">
        <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(centerLabel)}: ${total}">
          <circle r="${r}" cx="${size / 2}" cy="${size / 2}" fill="none" style="stroke:var(--line)" stroke-width="${thickness}"/>
          ${arcs}
          <text x="50%" y="48%" text-anchor="middle" class="donut__value">${fmt(total)}</text>
          <text x="50%" y="62%" text-anchor="middle" class="donut__label">${esc(centerLabel)}</text>
        </svg>
        <ul class="legend">${legend}</ul>
      </div>`;
  }

  // Barras horizontales con marcador opcional (por ejemplo, días de entrega)
  function hbars(items, { max, unit = '' } = {}) {
    const top = max || Math.max(1, ...items.map(i => Math.max(i.value, i.marker || 0)));
    return `<div class="hbars">${items.map(i => {
      const w = Math.min(100, (i.value / top) * 100);
      const m = i.marker != null ? Math.min(100, (i.marker / top) * 100) : null;
      return `
        <div class="hbar" title="${esc(i.title || '')}">
          <span class="hbar__label">${esc(i.label)}</span>
          <span class="hbar__track">
            <span class="hbar__fill" style="width:${w}%;background:${i.color || 'var(--primary)'}"></span>
            ${m != null ? `<span class="hbar__marker" style="left:${m}%"></span>` : ''}
          </span>
          <span class="hbar__value">${esc(i.display ?? fmt(i.value) + unit)}</span>
        </div>`;
    }).join('')}</div>`;
  }

  // Columnas verticales (ventas semanales)
  function columns(values, { labels, highlightLast = 2, height = 110 } = {}) {
    const w = 320;
    const max = Math.max(...values, 1);
    const bw = w / values.length;
    const bars = values.map((v, i) => {
      const bh = (v / max) * (height - 30);
      const barW = Math.min(bw - 8, 44);
      const x = i * bw + (bw - barW) / 2;
      const y = height - 16 - bh;
      const recent = i >= values.length - highlightLast;
      return `
        <rect x="${x}" y="${y}" width="${barW}" height="${bh}" rx="4" class="col${recent ? ' col--recent' : ''}"><title>${esc(labels ? labels[i] : 'Semana ' + (i + 1))}: ${v}</title></rect>
        <text x="${x + barW / 2}" y="${y - 4}" text-anchor="middle" class="col__value">${fmt(v)}</text>
        <text x="${x + barW / 2}" y="${height - 3}" text-anchor="middle" class="col__label">${esc(labels ? labels[i] : 'S' + (i + 1))}</text>`;
    }).join('');
    return `<svg viewBox="0 0 ${w} ${height}" class="columns" role="img" aria-label="Ventas semanales">${bars}</svg>`;
  }

  // Barra de progreso contra una meta
  function progress(value, target, { inverse = false } = {}) {
    if (!isFinite(value) || !target) return '<div class="progress"><span style="width:0"></span></div>';
    const ratio = inverse ? target / Math.max(value, 0.0001) : value / target;
    const w = Math.max(3, Math.min(100, ratio * 100));
    const cls = ratio >= 1 ? 'ok' : ratio >= 0.75 ? 'medio' : 'alto';
    return `<div class="progress progress--${cls}"><span style="width:${w}%"></span></div>`;
  }

  App.charts = { donut, hbars, columns, progress };
})(window.App = window.App || {});
