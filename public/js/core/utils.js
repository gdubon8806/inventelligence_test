/* ============================================================
   core/utils.js — Funciones de apoyo usadas en todo el proyecto
   ============================================================ */
(function (App) {
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const fmt = (n, d = 0) => {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    return Number(n).toLocaleString('es-HN', { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  const money = (n, d = 2) => (n === null || n === undefined || !isFinite(n)) ? '—' : 'L ' + fmt(n, d);
  const usd = (n, d = 2) => (n === null || n === undefined || !isFinite(n)) ? '—' : 'US$' + fmt(n, d);
  const pct = (n, d = 1) => (n === null || n === undefined || !isFinite(n)) ? '—' : fmt(n, d) + ' %';

  const fmtDate = (value, opts) => new Date(value).toLocaleDateString('es-HN',
    opts || { day: 'numeric', month: 'short', year: 'numeric' });
  const fmtDateTime = value => new Date(value).toLocaleString('es-HN',
    { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const monthKey = (date = new Date()) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

  const monthLabel = key => {
    const [y, m] = key.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('es-HN', { month: 'long', year: 'numeric' });
  };

  function debounce(fn, ms = 200) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  }

  // Convierte una matriz en texto CSV escapando comillas y separadores
  function toCsv(rows) {
    return rows.map(r => r.map(cell => {
      const s = String(cell ?? '');
      return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(',')).join('\n');
  }

  function download(filename, content, mime = 'text/csv;charset=utf-8') {
    const bom = mime.startsWith('text/csv') ? '﻿' : '';
    const blob = new Blob([bom + content], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function toast(message, type = 'ok') {
    const box = $('#toasts');
    if (!box) return;
    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    el.setAttribute('role', 'status');
    el.textContent = message;
    box.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 3200);
  }

  const waLink = (text = '') =>
    `https://wa.me/${App.config.whatsappNumber}${text ? '?text=' + encodeURIComponent(text) : ''}`;

  App.utils = {
    $, $$, esc, fmt, money, usd, pct, fmtDate, fmtDateTime, uid,
    monthKey, monthLabel, debounce, toCsv, download, toast, waLink,
  };
})(window.App = window.App || {});
