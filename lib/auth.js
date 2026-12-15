/* ============================================================
   lib/auth.js — Contraseñas, sesiones, invitaciones y límites
   · Contraseñas con scrypt + sal aleatoria (nunca en texto plano).
   · Sesión con cookie HttpOnly; en la base se guarda solo el hash
     del token, así que leer la base no permite entrar.
   · Límite de intentos guardado en la base (funciona aunque Vercel
     ejecute varias copias del servidor a la vez).
   ============================================================ */
const crypto = require('crypto');
const db = require('./db');

const COOKIE = 'inv_sid';
const SESSION_MS = 7 * 24 * 60 * 60 * 1000; // 7 días
const INVITE_MS = 14 * 24 * 60 * 60 * 1000;  // las invitaciones vencen en 14 días

const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(password, salt, expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach(part => {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function cookieHeader(token, maxAgeMs, secure) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(maxAgeMs / 1000)}${secure ? '; Secure' : ''}`;
}

async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  await db.set('sessions', sha256(token), { userId, created: Date.now(), expires: Date.now() + SESSION_MS });
  return token;
}

async function destroySession(req) {
  const token = parseCookies(req)[COOKIE];
  if (token) await db.del('sessions', sha256(token));
}

async function destroyUserSessions(userId) {
  const list = await db.list('sessions', { where: [['userId', '==', userId]] });
  await Promise.all(list.map(s => db.del('sessions', s.id)));
}

// Devuelve el usuario de la sesión (se guarda en req para no consultar dos veces)
async function currentUser(req) {
  if (req._user !== undefined) return req._user;
  req._user = null;
  const token = parseCookies(req)[COOKIE];
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const session = await db.get('sessions', sha256(token));
  if (!session) return null;
  if (session.expires < Date.now()) { await db.del('sessions', session.id); return null; }
  const user = await db.get('users', session.userId);
  req._user = user && user.active !== false ? user : null;
  return req._user;
}

const publicUser = u => (u ? { id: u.id, email: u.email, name: u.name, role: u.role, business: u.business || '' } : null);

// Código de invitación legible (sin 0/O ni 1/I para evitar confusiones)
function inviteCode() {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code = '';
  for (const b of crypto.randomBytes(6)) code += alphabet[b % alphabet.length];
  return 'INV-' + code;
}

// Límite de intentos por ventana de tiempo, guardado en la colección "limits"
async function rateLimit(key, max, windowMs) {
  const id = sha256(key);
  const now = Date.now();
  const doc = await db.get('limits', id);
  if (!doc || doc.reset < now) {
    await db.set('limits', id, { count: 1, reset: now + windowMs });
    return true;
  }
  if (doc.count >= max) return false;
  await db.increment('limits', id, { count: 1 });
  return true;
}
const resetLimit = key => db.del('limits', sha256(key));

module.exports = {
  COOKIE, SESSION_MS, INVITE_MS,
  hashPassword, verifyPassword, cookieHeader, createSession, destroySession, destroyUserSessions,
  currentUser, publicUser, inviteCode, rateLimit, resetLimit,
};
