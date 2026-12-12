/* ============================================================
   inventory/csv.js — Lectura y validación del archivo CSV
   Pasos 1 y 2 del flujo (4.1): el usuario carga un CSV y el
   sistema valida los datos.
   ============================================================ */
(function (App) {
  const REQUIRED = ['sku', 'producto', 'stock_actual', 'lead_time_dias'];
  const MIN_WEEKS = 4;
  const MAX_ROWS = 5000;

  // Excel en español suele guardar con ";" en lugar de ","
  function detectDelimiter(line) {
    const count = ch => (line.match(new RegExp('\\' + ch, 'g')) || []).length;
    const c = { ',': count(','), ';': count(';'), '\t': (line.match(/\t/g) || []).length };
    return Object.keys(c).reduce((a, b) => (c[b] > c[a] ? b : a), ',');
  }

  function splitLine(line, delim) {
    const out = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') { cur += '"'; i++; } else quoted = !quoted;
      } else if (ch === delim && !quoted) {
        out.push(cur.trim()); cur = '';
      } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  }

  const normalizeHeader = h => h.toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

  // Acepta "1,234.5", "1.234,5" o "12,5"
  function toNumber(value) {
    if (value === undefined || value === null) return NaN;
    let s = String(value).trim().replace(/\s|L|\$/g, '');
    if (s === '') return NaN;
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
    else s = s.replace(',', '.');
    return Number(s);
  }

  function parse(text) {
    const errors = [];
    const warnings = [];
    const products = [];

    const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim() !== '');
    if (lines.length < 2) {
      errors.push('El archivo está vacío o solo tiene encabezados.');
      return { products, errors, warnings };
    }
    if (lines.length - 1 > MAX_ROWS) {
      errors.push(`El archivo tiene más de ${MAX_ROWS} productos. Divídelo en varios archivos.`);
      return { products, errors, warnings };
    }

    const delim = detectDelimiter(lines[0]);
    const headers = splitLine(lines[0], delim).map(normalizeHeader);
    const missing = REQUIRED.filter(r => !headers.includes(r));
    if (missing.length) {
      errors.push(`Faltan columnas obligatorias: ${missing.join(', ')}. Descarga la plantilla para ver el formato.`);
      return { products, errors, warnings };
    }

    const weekCols = headers.map((h, i) => ({ h, i }))
      .filter(c => /^sem\d+$/.test(c.h))
      .sort((a, b) => parseInt(a.h.slice(3), 10) - parseInt(b.h.slice(3), 10));

    if (weekCols.length < MIN_WEEKS) {
      errors.push(`Se necesitan al menos ${MIN_WEEKS} columnas de ventas semanales (sem1, sem2…). Se encontraron ${weekCols.length}.`);
      return { products, errors, warnings };
    }

    const idx = name => headers.indexOf(name);
    const seen = new Set();

    for (let r = 1; r < lines.length; r++) {
      const cells = splitLine(lines[r], delim);
      const row = r + 1;
      const sku = cells[idx('sku')];
      if (!sku) { errors.push(`Fila ${row}: falta el SKU.`); continue; }
      if (seen.has(sku)) { errors.push(`Fila ${row}: el SKU ${sku} está repetido.`); continue; }

      const stock = toNumber(cells[idx('stock_actual')]);
      const lead = toNumber(cells[idx('lead_time_dias')]);
      const cost = idx('costo_unitario') >= 0 ? toNumber(cells[idx('costo_unitario')]) : NaN;
      const sales = weekCols.map(c => toNumber(cells[c.i]));

      if (isNaN(stock) || stock < 0) { errors.push(`Fila ${row} (${sku}): stock_actual no es un número válido.`); continue; }
      if (isNaN(lead) || lead <= 0) { errors.push(`Fila ${row} (${sku}): lead_time_dias debe ser mayor que 0.`); continue; }
      if (lead > 180) warnings.push(`${sku}: el proveedor tarda ${lead} días; verifica que el dato sea correcto.`);
      if (sales.some(v => isNaN(v) || v < 0)) { errors.push(`Fila ${row} (${sku}): hay ventas semanales vacías o negativas.`); continue; }
      if (sales.every(v => v === 0)) warnings.push(`${sku}: no registra ventas en el periodo; se marcará como posible exceso.`);
      if (isNaN(cost)) warnings.push(`${sku}: sin costo_unitario; no se calculará el valor de su orden.`);

      seen.add(sku);
      products.push({
        sku,
        name: cells[idx('producto')] || sku,
        category: idx('categoria') >= 0 ? (cells[idx('categoria')] || 'General') : 'General',
        stock,
        leadTime: lead,
        unitCost: isNaN(cost) ? null : cost,
        weeklySales: sales,
      });
    }
    return { products, errors, warnings };
  }

  App.csv = { parse };
})(window.App = window.App || {});
