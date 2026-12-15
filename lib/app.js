/* ============================================================
   lib/app.js — API de Inventelligence
   La misma función atiende las peticiones en Vercel (api/index.js)
   y en tu computadora (server/dev.js).

   Roles:  visitante (sin sesión) · cliente (invitado) · admin (equipo)
   ============================================================ */
require('./env');
const crypto = require('crypto');
const db = require('./db');
const auth = require('./auth');
const ai = require('./ai');

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'equipo@inventelligence.hn').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Inventelligence2026';
// En Vercel siempre hay un proxy delante; en otros hosts se activa con TRUST_PROXY=1
const TRUST_PROXY = process.env.TRUST_PROXY === '1' || Boolean(process.env.VERCEL);

/* ---------------- Utilidades HTTP ---------------- */
class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(body));
}

async function readJson(req, limit = 20000) {
  if (!/application\/json/.test(req.headers['content-type'] || '')) throw new HttpError(415, 'Se esperaba JSON');
  // Vercel puede entregar el cuerpo ya leído en req.body
  if (req.body !== undefined && req.body !== null) {
    const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    if (raw.length > limit) throw new HttpError(413, 'Solicitud demasiado grande');
    try { return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body; } catch (e) { throw new HttpError(400, 'JSON inválido'); }
  }
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > limit) { reject(new HttpError(413, 'Solicitud demasiado grande')); req.destroy(); }
    });
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch (e) { reject(new HttpError(400, 'JSON inválido')); } });
    req.on('error', reject);
  });
}

const ip = req => {
  const fwd = TRUST_PROXY && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return (fwd || (req.socket && req.socket.remoteAddress) || '').replace('::ffff:', '');
};
const isSecure = req => (TRUST_PROXY && req.headers['x-forwarded-proto'] === 'https') || Boolean(req.socket && req.socket.encrypted);
const str = (v, max = 120) => String(v ?? '').trim().slice(0, max);
const num = (v, max = 1e12) => { const n = Number(v); return isFinite(n) && n >= 0 ? Math.min(n, max) : 0; };
const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const monthKey = (d = new Date()) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
const validMonth = m => /^\d{4}-(0[1-9]|1[0-2])$/.test(m);

// Protección CSRF: las peticiones que modifican datos deben venir de este mismo sitio
function checkOrigin(req) {
  const origin = req.headers.origin;
  if (origin) {
    let host;
    try { host = new URL(origin).host; } catch (e) { throw new HttpError(403, 'Origen no permitido'); }
    if (host !== req.headers.host) throw new HttpError(403, 'Origen no permitido');
  }
}

async function requireUser(req, role) {
  const user = await auth.currentUser(req);
  if (!user) throw new HttpError(401, 'Debes iniciar sesión');
  if (role && user.role !== role) throw new HttpError(403, 'No tienes permiso para esta acción');
  return user;
}

/* ---------------- Cuenta del equipo (se crea la primera vez) ---------------- */
let adminReady = null;
function ensureAdmin() {
  if (!adminReady) {
    adminReady = (async () => {
      const admins = await db.list('users', { where: [['role', '==', 'admin']], limit: 1 });
      if (admins.length) return;
      await db.set('users', crypto.randomUUID(), {
        email: ADMIN_EMAIL, name: 'Equipo Inventelligence', role: 'admin',
        passwordHash: auth.hashPassword(ADMIN_PASSWORD), active: true, createdAt: new Date().toISOString(),
      });
      console.log(`[inventelligence] Cuenta del equipo creada: ${ADMIN_EMAIL}`);
    })().catch(e => { adminReady = null; throw e; });
  }
  return adminReady;
}

/* ---------------- Rutas ---------------- */
const routes = [];
const route = (method, pattern, handler) => {
  const keys = [];
  const regex = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
  routes.push({ method, regex, keys, handler });
};

// Estado del servidor, la base de datos y la IA
route('GET', '/api/salud', async req => {
  const user = await auth.currentUser(req);
  const ready = await ai.ensureReady();
  return { ok: true, db: db.name, ia: ready && Boolean(user), iaDisponible: ready, modelo: ready ? ai.status().model : null };
});

/* ----- Autenticación ----- */
route('GET', '/api/auth/me', async req => ({ user: auth.publicUser(await auth.currentUser(req)) }));

route('POST', '/api/auth/login', async (req, res) => {
  const body = await readJson(req);
  const email = str(body.email, 160).toLowerCase();
  const password = String(body.password || '');
  const key = `login:${ip(req)}:${email}`;
  if (!(await auth.rateLimit(key, 6, 15 * 60 * 1000))) throw new HttpError(429, 'Demasiados intentos. Espera 15 minutos e inténtalo de nuevo.');
  const [user] = await db.list('users', { where: [['email', '==', email]], limit: 1 });
  if (!user || user.active === false || !auth.verifyPassword(password, user.passwordHash)) throw new HttpError(401, 'Correo o contraseña incorrectos.');
  await auth.resetLimit(key);
  await db.update('users', user.id, { lastLogin: new Date().toISOString() });
  const token = await auth.createSession(user.id);
  res.setHeader('Set-Cookie', auth.cookieHeader(token, auth.SESSION_MS, isSecure(req)));
  return { user: auth.publicUser(user) };
});

route('POST', '/api/auth/logout', async (req, res) => {
  await auth.destroySession(req);
  res.setHeader('Set-Cookie', auth.cookieHeader('', 0, isSecure(req)));
  return { ok: true };
});

// Activar cuenta con un código de invitación
route('POST', '/api/auth/activar', async (req, res) => {
  const body = await readJson(req);
  if (!(await auth.rateLimit(`activar:${ip(req)}`, 10, 15 * 60 * 1000))) throw new HttpError(429, 'Demasiados intentos. Espera unos minutos.');
  const code = str(body.codigo, 20).toUpperCase();
  const email = str(body.email, 160).toLowerCase();
  const name = str(body.nombre, 80);
  const password = String(body.password || '');
  if (!/^INV-[A-Z0-9]{6}$/.test(code)) throw new HttpError(400, 'El código de invitación no es válido o ya fue usado.');
  const invite = await db.get('invites', code);
  if (!invite || invite.usedAt || invite.revoked) throw new HttpError(400, 'El código de invitación no es válido o ya fue usado.');
  if (invite.expires < Date.now()) throw new HttpError(400, 'El código de invitación venció. Pide uno nuevo por WhatsApp.');
  if (invite.email !== email) throw new HttpError(400, 'Este código fue enviado a otro correo.');
  if (name.length < 2) throw new HttpError(400, 'Escribe tu nombre.');
  if (password.length < 8) throw new HttpError(400, 'La contraseña debe tener al menos 8 caracteres.');
  const existing = await db.list('users', { where: [['email', '==', email]], limit: 1 });
  if (existing.length) throw new HttpError(400, 'Ya existe una cuenta con este correo. Inicia sesión.');

  const userId = crypto.randomUUID();
  const user = {
    email, name, role: 'cliente', business: invite.business || '',
    passwordHash: auth.hashPassword(password), leadId: invite.leadId || null,
    active: true, createdAt: new Date().toISOString(), lastLogin: new Date().toISOString(),
  };
  await db.set('users', userId, user);
  await db.update('invites', code, { usedAt: new Date().toISOString(), userId });
  if (invite.leadId) {
    const lead = await db.get('leads', invite.leadId);
    if (lead && ['nuevo', 'contactado'].includes(lead.estado)) await db.update('leads', lead.id, { estado: 'demo' });
  }
  const token = await auth.createSession(userId);
  res.setHeader('Set-Cookie', auth.cookieHeader(token, auth.SESSION_MS, isSecure(req)));
  return { user: auth.publicUser({ id: userId, ...user }) };
});

route('POST', '/api/auth/password', async req => {
  const user = await requireUser(req);
  const body = await readJson(req);
  if (!auth.verifyPassword(String(body.actual || ''), user.passwordHash)) throw new HttpError(400, 'La contraseña actual no es correcta.');
  if (String(body.nueva || '').length < 8) throw new HttpError(400, 'La nueva contraseña debe tener al menos 8 caracteres.');
  await db.update('users', user.id, { passwordHash: auth.hashPassword(String(body.nueva)) });
  return { ok: true };
});

/* ----- Leads (formulario público) ----- */
const LEAD_STATES = ['nuevo', 'contactado', 'demo', 'cliente', 'descartado'];
const SOURCES = ['meta', 'tiktok', 'organico', 'google_ads', 'whatsapp', 'referido', 'directo', 'ejemplo'];

route('POST', '/api/leads', async req => {
  const user = await auth.currentUser(req);
  const isAdmin = user && user.role === 'admin';
  if (!isAdmin && !(await auth.rateLimit(`lead:${ip(req)}`, 8, 60 * 60 * 1000))) throw new HttpError(429, 'Recibimos varias solicitudes desde tu conexión. Escríbenos por WhatsApp.');
  const b = await readJson(req);
  const lead = {
    fecha: new Date().toISOString(),
    nombre: str(b.nombre, 80), negocio: str(b.negocio, 80), tipo: str(b.tipo, 60), ciudad: str(b.ciudad, 40),
    telefono: str(b.telefono, 20), correo: str(b.correo, 160).toLowerCase(), productos: str(b.productos, 30),
    mensaje: str(b.mensaje, 500), pagina: str(b.pagina, 80),
    origen: SOURCES.includes(b.origen) && (b.origen !== 'ejemplo' || isAdmin) ? b.origen : 'directo',
    estado: isAdmin && LEAD_STATES.includes(b.estado) ? b.estado : 'nuevo',
  };
  if (lead.nombre.length < 2 || lead.negocio.length < 2 || !lead.tipo) throw new HttpError(400, 'Faltan datos obligatorios.');
  const digits = lead.telefono.replace(/\D/g, '');
  if (!(digits.length === 8 || (digits.length === 11 && digits.startsWith('504')))) throw new HttpError(400, 'El teléfono debe tener 8 dígitos.');
  if (lead.correo && !validEmail(lead.correo)) throw new HttpError(400, 'El correo no es válido.');
  const id = await db.add('leads', lead);
  return { ok: true, id };
});

route('GET', '/api/leads', async req => {
  await requireUser(req, 'admin');
  return { leads: await db.list('leads', { orderBy: ['fecha', 'desc'] }) };
});

route('PATCH', '/api/leads/:id', async (req, res, p) => {
  await requireUser(req, 'admin');
  const b = await readJson(req);
  const lead = await db.get('leads', p.id);
  if (!lead) throw new HttpError(404, 'Lead no encontrado');
  if (b.estado && LEAD_STATES.includes(b.estado)) await db.update('leads', p.id, { estado: b.estado });
  return { ok: true };
});

route('DELETE', '/api/leads/:id', async (req, res, p) => {
  await requireUser(req, 'admin');
  await db.del('leads', p.id);
  return { ok: true };
});

/* ----- Accesos: invitaciones y usuarios (solo equipo) ----- */
route('GET', '/api/accesos', async req => {
  await requireUser(req, 'admin');
  const [users, invites] = await Promise.all([db.list('users'), db.list('invites', { orderBy: ['createdAt', 'desc'] })]);
  return {
    users: users.map(u => ({ ...auth.publicUser(u), active: u.active !== false, createdAt: u.createdAt, lastLogin: u.lastLogin || null })),
    invites: invites.map(i => ({ ...i, code: i.id, expired: i.expires < Date.now() })),
  };
});

route('POST', '/api/invitaciones', async req => {
  const admin = await requireUser(req, 'admin');
  const b = await readJson(req);
  const email = str(b.email, 160).toLowerCase();
  if (!validEmail(email)) throw new HttpError(400, 'Escribe un correo válido para la invitación.');
  const existing = await db.list('users', { where: [['email', '==', email]], limit: 1 });
  if (existing.length) throw new HttpError(400, 'Ya existe una cuenta con ese correo.');
  // Si ya hay una invitación pendiente para ese correo, se anula
  const pending = await db.list('invites', { where: [['email', '==', email]] });
  await Promise.all(pending.filter(i => !i.usedAt && !i.revoked).map(i => db.update('invites', i.id, { revoked: true })));

  let code = auth.inviteCode();
  while (await db.get('invites', code)) code = auth.inviteCode();
  const invite = {
    email, name: str(b.nombre, 80), business: str(b.negocio, 80), phone: str(b.telefono, 20),
    leadId: str(b.leadId, 60) || null, createdBy: admin.email, createdAt: new Date().toISOString(), expires: Date.now() + auth.INVITE_MS,
  };
  await db.set('invites', code, invite);
  if (invite.leadId) {
    const lead = await db.get('leads', invite.leadId);
    if (lead && lead.estado === 'nuevo') await db.update('leads', lead.id, { estado: 'contactado' });
  }
  return { invite: { ...invite, code } };
});

route('DELETE', '/api/invitaciones/:code', async (req, res, p) => {
  await requireUser(req, 'admin');
  const invite = await db.get('invites', p.code);
  if (invite && !invite.usedAt) await db.update('invites', p.code, { revoked: true });
  return { ok: true };
});

route('PATCH', '/api/usuarios/:id', async (req, res, p) => {
  const admin = await requireUser(req, 'admin');
  const b = await readJson(req);
  const user = await db.get('users', p.id);
  if (!user) throw new HttpError(404, 'Usuario no encontrado');
  if (user.id === admin.id) throw new HttpError(400, 'No puedes desactivar tu propia cuenta.');
  await db.update('users', p.id, { active: Boolean(b.active) });
  if (!b.active) await auth.destroyUserSessions(p.id);
  return { ok: true };
});

/* ----- Análisis (predicciones) de cada usuario ----- */
const SUMMARY_FIELDS = ['archivo', 'fuente', 'createdAt', 'updatedAt', 'resumen', 'params'];
const cleanSummary = r => ({
  productos: num(r && r.productos, 1e6), alto: num(r && r.alto, 1e6), medio: num(r && r.medio, 1e6),
  exceso: num(r && r.exceso, 1e6), ok: num(r && r.ok, 1e6), aprobadas: num(r && r.aprobadas, 1e6),
  valorSugerido: num(r && r.valorSugerido), valorInmovilizado: num(r && r.valorInmovilizado),
});
const cleanParams = p => ({
  serviceLevel: [90, 95, 98].includes(Number(p && p.serviceLevel)) ? Number(p.serviceLevel) : 95,
  reviewDays: Math.min(60, Math.max(1, num(p && p.reviewDays) || 7)),
  excessDays: Math.min(365, Math.max(15, num(p && p.excessDays) || 60)),
  packSize: [1, 5, 10, 12].includes(Number(p && p.packSize)) ? Number(p.packSize) : 5,
});
function cleanDecisions(d) {
  const out = {};
  Object.entries(d && typeof d === 'object' ? d : {}).slice(0, 5000).forEach(([sku, v]) => {
    if (v && ['aprobada', 'ajustada', 'rechazada', 'pendiente'].includes(v.decision)) out[str(sku, 60)] = { decision: v.decision, qty: num(v.qty, 1e7) };
  });
  return out;
}
function cleanProducts(list) {
  if (!Array.isArray(list) || !list.length) throw new HttpError(400, 'El análisis no tiene productos.');
  if (list.length > 3000) throw new HttpError(413, 'El archivo tiene más de 3,000 productos. Divídelo en varios.');
  return list.map(p => ({
    sku: str(p.sku, 60), name: str(p.name, 120), category: str(p.category, 60) || 'General',
    stock: num(p.stock, 1e9), leadTime: Math.max(1, num(p.leadTime, 365)),
    unitCost: p.unitCost == null ? null : num(p.unitCost, 1e9),
    weeklySales: (Array.isArray(p.weeklySales) ? p.weeklySales : []).slice(0, 52).map(v => num(v, 1e9)),
  }));
}
const userCol = (user, name) => `users/${user.id}/${name}`;

route('GET', '/api/analisis', async req => {
  const user = await requireUser(req);
  const list = await db.list(userCol(user, 'analyses'), { orderBy: ['createdAt', 'desc'], limit: 200, select: SUMMARY_FIELDS });
  return { analisis: list };
});

route('GET', '/api/analisis/ultimo', async req => {
  const user = await requireUser(req);
  const [last] = await db.list(userCol(user, 'analyses'), { orderBy: ['updatedAt', 'desc'], limit: 1 });
  return { analisis: last || null };
});

route('GET', '/api/analisis/:id', async (req, res, p) => {
  const user = await requireUser(req);
  const a = await db.get(userCol(user, 'analyses'), p.id);
  if (!a) throw new HttpError(404, 'Análisis no encontrado');
  return { analisis: a };
});

route('POST', '/api/analisis', async req => {
  const user = await requireUser(req);
  const b = await readJson(req, 1500000);
  const now = new Date().toISOString();
  const doc = {
    archivo: str(b.archivo, 120) || 'Sin nombre', fuente: b.fuente === 'ejemplo' ? 'ejemplo' : 'archivo',
    createdAt: now, updatedAt: now,
    params: cleanParams(b.params), products: cleanProducts(b.products),
    decisions: cleanDecisions(b.decisions), resumen: cleanSummary(b.resumen),
  };
  if (JSON.stringify(doc).length > 950000) throw new HttpError(413, 'El archivo es demasiado grande para guardarlo. Divídelo en varios.');
  const id = await db.add(userCol(user, 'analyses'), doc);
  return { id };
});

route('PATCH', '/api/analisis/:id', async (req, res, p) => {
  const user = await requireUser(req);
  const b = await readJson(req, 400000);
  const col = userCol(user, 'analyses');
  if (!(await db.get(col, p.id))) throw new HttpError(404, 'Análisis no encontrado');
  const patch = { updatedAt: new Date().toISOString() };
  if (b.params) patch.params = cleanParams(b.params);
  if (b.decisions) patch.decisions = cleanDecisions(b.decisions);
  if (b.resumen) patch.resumen = cleanSummary(b.resumen);
  await db.update(col, p.id, patch);
  return { ok: true };
});

route('DELETE', '/api/analisis/:id', async (req, res, p) => {
  const user = await requireUser(req);
  await db.del(userCol(user, 'analyses'), p.id);
  return { ok: true };
});

/* ----- Órdenes de compra de cada usuario ----- */
route('GET', '/api/ordenes', async req => {
  const user = await requireUser(req);
  return { ordenes: await db.list(userCol(user, 'orders'), { orderBy: ['date', 'desc'], limit: 200 }) };
});

route('POST', '/api/ordenes', async req => {
  const user = await requireUser(req);
  const b = await readJson(req, 600000);
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 3000).map(i => ({
    sku: str(i.sku, 60), name: str(i.name, 120), qty: num(i.qty, 1e7),
    unitCost: i.unitCost == null ? null : num(i.unitCost, 1e9),
    subtotal: i.subtotal == null ? null : num(i.subtotal), decision: str(i.decision, 20),
  }));
  if (!items.length) throw new HttpError(400, 'La orden no tiene productos aprobados.');
  const order = {
    date: new Date().toISOString(), source: str(b.source, 120), analisisId: str(b.analisisId, 60) || null,
    items, total: items.reduce((s, i) => s + (i.subtotal || 0), 0),
  };
  const id = await db.add(userCol(user, 'orders'), order);
  return { orden: { id, ...order } };
});

route('DELETE', '/api/ordenes/:id', async (req, res, p) => {
  const user = await requireUser(req);
  await db.del(userCol(user, 'orders'), p.id);
  return { ok: true };
});

/* ----- KPIs de marketing (solo equipo) ----- */
route('GET', '/api/kpis', async req => {
  await requireUser(req, 'admin');
  const list = await db.list('kpis');
  return { meses: Object.fromEntries(list.map(({ id, ...d }) => [id, d])) };
});

route('PUT', '/api/kpis/:mes', async (req, res, p) => {
  await requireUser(req, 'admin');
  if (!validMonth(p.mes)) throw new HttpError(400, 'Mes inválido');
  const b = await readJson(req);
  const ch = c => ({ inv: num(c && c.inv), impr: num(c && c.impr), reach: num(c && c.reach), clicks: num(c && c.clicks), leads: num(c && c.leads) });
  const data = { meta: ch(b.meta), tiktok: ch(b.tiktok), organic: { visits: num(b.organic && b.organic.visits), leads: num(b.organic && b.organic.leads) }, updatedAt: new Date().toISOString() };
  await db.set('kpis', p.mes, data);
  return { ok: true };
});

/* ----- Tráfico del sitio ----- */
// Las rutas se guardan como claves de un mapa: "/" no se permite en todos los casos, se usa "~"
const pageKey = path => (str(path, 80).replace(/[^a-zA-Z0-9\-/]/g, '').replace(/\//g, '~') || '~');

route('POST', '/api/visitas', async req => {
  if (!(await auth.rateLimit(`visita:${ip(req)}`, 600, 60 * 60 * 1000))) return { ok: false };
  const b = await readJson(req, 2000);
  const path = str(b.path, 80);
  if (!path.startsWith('/') || path.startsWith('/panel')) return { ok: true };
  const fields = { views: 1, [`byPage.${pageKey(path)}`]: 1 };
  if (b.nueva) {
    fields.sessions = 1;
    fields[`bySource.${SOURCES.includes(b.fuente) ? b.fuente : 'directo'}`] = 1;
  }
  await db.increment('traffic', validMonth(b.mes) ? b.mes : monthKey(), fields);
  return { ok: true };
});

route('GET', '/api/trafico/:mes', async (req, res, p) => {
  await requireUser(req, 'admin');
  if (!validMonth(p.mes)) throw new HttpError(400, 'Mes inválido');
  const t = (await db.get('traffic', p.mes)) || {};
  const byPage = Object.fromEntries(Object.entries(t.byPage || {}).map(([k, v]) => [k.replace(/~/g, '/'), v]));
  return { sessions: t.sessions || 0, views: t.views || 0, bySource: t.bySource || {}, byPage };
});

route('DELETE', '/api/trafico/:mes', async (req, res, p) => {
  await requireUser(req, 'admin');
  if (validMonth(p.mes)) await db.del('traffic', p.mes);
  return { ok: true };
});

/* ----- IA generativa (solo usuarios con sesión) ----- */
route('POST', '/api/explicar', async req => {
  const user = await requireUser(req);
  if (!(await auth.rateLimit(`ia:${user.id}`, 60, 60 * 60 * 1000))) throw new HttpError(429, 'Límite de explicaciones por hora alcanzado.');
  if (!(await ai.ensureReady())) throw new HttpError(503, 'IA no configurada');
  const { datos } = await readJson(req);
  if (!datos || typeof datos !== 'object' || !datos.sku) throw new HttpError(400, 'Datos inválidos');
  return { texto: await ai.explain(datos) };
});

/* ---------------- Manejador principal ---------------- */
// En Vercel, vercel.json reescribe /api/<ruta> → /api/index?ruta=<ruta>
function resolvePath(req) {
  const url = new URL(req.url, 'http://x');
  let pathname = url.pathname;
  const ruta = url.searchParams.get('ruta');
  if (ruta !== null && /^\/api\/index(\.js)?\/?$/.test(pathname)) pathname = '/api/' + ruta.replace(/^\/+/, '');
  return pathname.replace(/\/+$/, '') || '/';
}

module.exports = async function handler(req, res) {
  try {
    const pathname = resolvePath(req);
    if (req.method !== 'GET' && req.method !== 'HEAD') checkOrigin(req);
    await ensureAdmin();
    for (const r of routes) {
      const m = r.method === req.method && pathname.match(r.regex);
      if (m) {
        const params = {};
        r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
        return send(res, 200, await r.handler(req, res, params));
      }
    }
    throw new HttpError(404, 'Ruta no encontrada');
  } catch (e) {
    if (!(e instanceof HttpError)) console.error('[error]', e && e.stack ? e.stack : e);
    return send(res, e.status || 500, { error: e instanceof HttpError ? e.message : 'Error interno del servidor' });
  }
};

module.exports.ai = ai;
module.exports.db = db;
