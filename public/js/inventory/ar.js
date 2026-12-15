/* ============================================================
   inventory/ar.js — Modo bodega con realidad aumentada
   1. Genera una etiqueta QR por producto para pegar en el estante.
      El QR lleva adentro la recomendación (stock, cobertura, riesgo
      y cantidad a pedir), así el celular no necesita usuario ni
      conexión con la computadora.
   2. Abre la cámara, detecta la etiqueta y dibuja encima, en tiempo
      real, la tarjeta con qué pedir y cuánto.
   Librerías locales: js/vendor/qrcode.js (genera) y js/vendor/jsQR.js (lee).
   ============================================================ */
(function (App) {
  const { $, esc, fmt, fmtDate, toast } = App.utils;
  const I = (...args) => App.icon(...args); // icons.js se carga después
  const PREFIX = 'INV1:';

  const RISK = {
    alto: { label: 'Riesgo alto', color: '#d64534' },
    medio: { label: 'Pedir pronto', color: '#e0900f' },
    exceso: { label: 'Posible exceso', color: '#7a4bb5' },
    ok: { label: 'Sin acción', color: '#1f8a53' },
  };

  /* ---------------- Codificación del QR ---------------- */
  // Solo caracteres ASCII dentro del QR (las tildes van como á)
  const ascii = s => s.replace(/[\u0080-￿]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));

  function encode(r) {
    return PREFIX + ascii(JSON.stringify({
      s: r.sku, n: r.name, k: r.stock, l: r.leadTime, r: r.risk, o: r.suggestedOrder,
      c: isFinite(r.coverageDays) ? +r.coverageDays.toFixed(1) : -1,
      d: new Date().toISOString().slice(0, 10),
    }));
  }

  function decode(text) {
    if (!text || !text.startsWith(PREFIX)) return null;
    try {
      const j = JSON.parse(text.slice(PREFIX.length));
      return { sku: j.s, name: j.n, stock: j.k, leadTime: j.l, risk: j.r, suggestedOrder: j.o, coverageDays: j.c < 0 ? Infinity : j.c, date: j.d };
    } catch (e) { return null; }
  }

  function qrSvg(text) {
    const qr = window.qrcode(0, 'L'); // corrección baja = QR menos denso, más fácil de leer de lejos
    qr.addData(text);
    qr.make();
    return qr.createSvgTag({ cellSize: 4, margin: 4, scalable: true });
  }

  /* ---------------- Mensaje de la tarjeta ---------------- */
  function message(p) {
    const cov = isFinite(p.coverageDays) ? `${fmt(p.coverageDays, p.coverageDays < 10 ? 1 : 0)} días` : 'sin ventas';
    switch (p.risk) {
      case 'alto': return { action: `PEDIR ${fmt(p.suggestedOrder)}`, detail: `Alcanza para ${cov} y el proveedor tarda ${fmt(p.leadTime)}. Se agota antes de que llegue.` };
      case 'medio': return { action: `PEDIR ${fmt(p.suggestedOrder)}`, detail: `Alcanza para ${cov}: no llega a la próxima revisión.` };
      case 'exceso': return { action: 'NO COMPRAR', detail: `Hay para ${cov}. Conviene promocionarlo.` };
      default: return { action: 'NO PEDIR AÚN', detail: `Alcanza para ${cov}; cubre la entrega del proveedor.` };
    }
  }

  function cardHtml(p, live) {
    const m = message(p);
    const decision = live && live.decision && live.decision !== 'pendiente'
      ? `<span class="ar-card__decision">${I('check', 12)} Orden ${live.decision}${live.decision === 'ajustada' ? ` (${fmt(live.qty)})` : ''}</span>` : '';
    return `
      <div class="ar-card__head"><span class="ar-card__dot" style="background:${RISK[p.risk].color}"></span>${esc(RISK[p.risk].label)}<span class="ar-card__sku">${esc(p.sku)}</span></div>
      <strong class="ar-card__name">${esc(p.name)}</strong>
      <div class="ar-card__stock">Stock: <b>${fmt(p.stock)}</b></div>
      <div class="ar-card__action" style="color:${RISK[p.risk].color}">${esc(m.action)}</div>
      <p>${esc(m.detail)}</p>
      ${decision}
      <small>${live ? 'Datos actuales' : 'Datos de la etiqueta · ' + esc(p.date || '')}</small>`;
  }

  /* ---------------- Modal genérico ---------------- */
  function modal(id, inner, cls = '') {
    close(id);
    const el = document.createElement('div');
    el.className = 'ar-modal ' + cls;
    el.id = id;
    el.innerHTML = inner;
    document.body.appendChild(el);
    document.body.classList.add('no-scroll');
    return el;
  }
  function close(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
    if (!document.querySelector('.ar-modal')) document.body.classList.remove('no-scroll');
  }

  /* ================= 1. Etiquetas QR ================= */
  function openLabels(results) {
    let onlyAction = false;
    const render = () => {
      const list = onlyAction ? results.filter(r => r.risk !== 'ok') : results;
      return list.map(r => `
        <article class="qr-label">
          <div class="qr-label__code">${qrSvg(encode(r))}</div>
          <div class="qr-label__info">
            <strong>${esc(r.name)}</strong>
            <span class="mono">${esc(r.sku)}</span>
            <small>${App.icon('eye', 12)} Escanea con Inventelligence</small>
          </div>
        </article>`).join('');
    };

    const el = modal('arLabels', `
      <div class="ar-sheet">
        <header class="ar-sheet__head">
          <div><h2>Etiquetas QR para el estante</h2><p class="muted small">Imprímelas, recórtalas y pégalas junto a cada producto. Cada QR guarda la recomendación de hoy (${fmtDate(Date.now())}).</p></div>
          <button class="icon-btn" data-close aria-label="Cerrar">${I('x', 20)}</button>
        </header>
        <div class="ar-sheet__tools">
          <label class="check"><input type="checkbox" id="lblOnly" /> <span>Solo productos que requieren atención</span></label>
          <button class="btn btn--primary btn--sm" id="lblPrint">${I('printer', 16)} Imprimir etiquetas</button>
        </div>
        <div class="qr-grid" id="lblGrid">${render()}</div>
      </div>`, 'ar-modal--sheet');

    el.querySelector('[data-close]').onclick = () => close('arLabels');
    el.addEventListener('click', e => { if (e.target === el) close('arLabels'); });
    $('#lblOnly').onchange = e => { onlyAction = e.target.checked; $('#lblGrid').innerHTML = render(); };
    $('#lblPrint').onclick = () => {
      $('#print-area').innerHTML = `<div class="print-labels">${$('#lblGrid').innerHTML}</div>`;
      document.body.classList.add('printing');
      const done = () => { document.body.classList.remove('printing'); window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done);
      window.print();
      setTimeout(done, 1500);
    };
  }

  /* ================= 2. Escáner con realidad aumentada ================= */
  const S = { stream: null, raf: 0, last: null, lastSku: null, frame: 0, opts: {}, photo: false };

  function openScanner(opts = {}) {
    S.opts = opts;
    const el = modal('arScan', `
      <div class="ar-cam">
        <header class="ar-cam__top">
          <div><strong>${I('eye', 18)} Escanear estante</strong><small>Realidad aumentada</small></div>
          <button class="ar-cam__close" data-close aria-label="Cerrar">${I('x', 22)}</button>
        </header>
        <div class="ar-cam__stage" id="arStage">
          <video id="arVideo" playsinline muted></video>
          <canvas id="arCanvas"></canvas>
          <div class="ar-card" id="arCard" hidden></div>
          <div class="ar-cam__hint" id="arHint">${I('target', 18)} Apunta la cámara a una etiqueta QR</div>
        </div>
        <footer class="ar-cam__bottom">
          <label class="btn btn--light btn--sm">${I('upload', 16)} Usar una foto
            <input type="file" accept="image/*" capture="environment" id="arPhoto" hidden />
          </label>
          <button class="btn btn--light btn--sm" id="arBack" hidden>${I('refresh', 16)} Volver a la cámara</button>
          <button class="btn btn--primary btn--sm" id="arOpen" hidden>${I('check', 16)} Ver detalle y decidir</button>
        </footer>
      </div>`, 'ar-modal--cam');

    el.querySelector('[data-close]').onclick = closeScanner;
    $('#arPhoto').onchange = e => { if (e.target.files[0]) scanPhoto(e.target.files[0]); e.target.value = ''; };
    $('#arBack').onclick = () => { $('#arBack').hidden = true; startCamera(); };
    $('#arOpen').onclick = () => {
      const sku = S.lastSku;
      closeScanner();
      if (sku && S.opts.onSelect) S.opts.onSelect(sku);
    };
    document.addEventListener('keydown', onKey);
    startCamera();
  }

  function onKey(e) { if (e.key === 'Escape') closeScanner(); }

  async function startCamera() {
    S.photo = false;
    S.last = null;
    hint('Apunta la cámara a una etiqueta QR');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      hint('Este navegador no permite usar la cámara aquí (requiere HTTPS o localhost). Usa “Usar una foto”.', true);
      return;
    }
    try {
      S.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      const video = $('#arVideo');
      if (!video) { stopCamera(); return; }
      video.srcObject = S.stream;
      await video.play();
      loop();
    } catch (e) {
      hint(e.name === 'NotAllowedError'
        ? 'No se dio permiso para usar la cámara. Permítelo en el navegador o usa “Usar una foto”.'
        : 'No se encontró una cámara disponible. Puedes usar “Usar una foto”.', true);
    }
  }

  function stopCamera() {
    cancelAnimationFrame(S.raf);
    if (S.stream) S.stream.getTracks().forEach(t => t.stop());
    S.stream = null;
  }

  function closeScanner() {
    stopCamera();
    document.removeEventListener('keydown', onKey);
    close('arScan');
  }

  function hint(text, warn = false) {
    const h = $('#arHint');
    if (!h) return;
    h.hidden = !text;
    h.classList.toggle('warn', warn);
    if (text) h.innerHTML = `${I(warn ? 'alert' : 'target', 18)} ${esc(text)}`;
  }

  const work = document.createElement('canvas');
  const wctx = work.getContext('2d', { willReadFrequently: true });

  // Busca un QR en la imagen (reducida para que sea rápido)
  function detect(source, w, h, maxSide = 1080) {
    const scale = Math.min(1, maxSide / Math.max(w, h));
    work.width = Math.round(w * scale);
    work.height = Math.round(h * scale);
    wctx.drawImage(source, 0, 0, work.width, work.height);
    const img = wctx.getImageData(0, 0, work.width, work.height);
    const code = window.jsQR(img.data, work.width, work.height, { inversionAttempts: 'dontInvert' });
    return code ? { code, scale } : null;
  }

  function loop() {
    const video = $('#arVideo');
    const canvas = $('#arCanvas');
    if (!video || !canvas || S.photo) return;
    if (video.readyState >= 2 && video.videoWidth) {
      if (canvas.width !== video.videoWidth) { canvas.width = video.videoWidth; canvas.height = video.videoHeight; }
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0);
      if (S.frame++ % 2 === 0) {
        const found = detect(video, video.videoWidth, video.videoHeight);
        if (found) S.last = { ...found, t: performance.now() };
      }
      if (S.last && performance.now() - S.last.t < 700) overlay(canvas, S.last);
      else hideCard();
    }
    S.raf = requestAnimationFrame(loop);
  }

  // Dibuja el contorno del QR y coloca la tarjeta encima
  function overlay(canvas, { code, scale }) {
    const p = decode(code.data);
    const loc = code.location;
    const pts = [loc.topLeftCorner, loc.topRightCorner, loc.bottomRightCorner, loc.bottomLeftCorner].map(c => ({ x: c.x / scale, y: c.y / scale }));
    const ctx = canvas.getContext('2d');
    const color = p ? RISK[p.risk].color : '#ffffff';
    ctx.save();
    ctx.lineWidth = Math.max(4, canvas.width / 220);
    ctx.strokeStyle = color;
    ctx.fillStyle = color + '33';
    ctx.beginPath();
    pts.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const card = $('#arCard');
    const stage = $('#arStage');
    if (!card || !stage) return;
    if (!p) {
      card.hidden = false;
      card.className = 'ar-card ar-card--unknown';
      card.innerHTML = '<strong>QR no reconocido</strong><p>Esta etiqueta no fue creada por Inventelligence.</p>';
      S.lastSku = null;
      $('#arOpen').hidden = true;
    } else {
      const live = S.opts.lookup ? S.opts.lookup(p.sku) : null;
      const data = live ? { ...p, ...live.result } : p;
      if (S.lastSku !== p.sku || card.hidden) {
        card.innerHTML = cardHtml(data, live);
        card.className = 'ar-card';
        card.style.setProperty('--risk', RISK[data.risk].color);
        if (S.lastSku !== p.sku && navigator.vibrate) navigator.vibrate(30);
      }
      card.hidden = false;
      S.lastSku = p.sku;
      $('#arOpen').hidden = !live;
    }
    hint('');

    // Convierte coordenadas del video a coordenadas de pantalla
    const cr = canvas.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const k = Math.min(cr.width / canvas.width, cr.height / canvas.height);
    const offX = cr.left - sr.left + (cr.width - canvas.width * k) / 2;
    const offY = cr.top - sr.top + (cr.height - canvas.height * k) / 2;
    const topY = Math.min(...pts.map(q => q.y));
    const midX = pts.reduce((s, q) => s + q.x, 0) / 4;
    let x = offX + midX * k;
    let y = offY + topY * k - 12;
    const half = card.offsetWidth / 2;
    x = Math.max(half + 8, Math.min(sr.width - half - 8, x));
    y = Math.max(card.offsetHeight + 8, y);
    card.style.transform = `translate(${x - half}px, ${y - card.offsetHeight}px)`;
  }

  function hideCard() {
    const card = $('#arCard');
    if (card && !card.hidden) { card.hidden = true; hint('Apunta la cámara a una etiqueta QR'); }
    const open = $('#arOpen');
    if (open && !S.photo) open.hidden = true;
  }

  // Modo foto: funciona en cualquier celular, aunque el sitio no tenga HTTPS
  function scanPhoto(file) {
    stopCamera();
    S.photo = true;
    const img = new Image();
    img.onload = () => {
      const canvas = $('#arCanvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext('2d').drawImage(img, 0, 0);
      const found = detect(img, img.naturalWidth, img.naturalHeight, 1200);
      $('#arBack').hidden = false;
      if (found) { S.lastSku = null; overlay(canvas, found); }
      else { hideCard(); hint('No se encontró una etiqueta QR en la foto. Intenta acercarte más.', true); }
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  }

  App.ar = { openLabels, openScanner, encode, decode };
})(window.App = window.App || {});
