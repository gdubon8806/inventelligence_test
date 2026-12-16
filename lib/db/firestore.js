/* ============================================================
   lib/db/firestore.js — Base de datos en Google Firestore
   Usa el SDK de administrador de Firebase desde el servidor, así
   que las reglas de seguridad pueden bloquear todo acceso directo
   desde navegadores (ver firestore.rules).

   Credenciales (una de las dos formas):
   · FIREBASE_SERVICE_ACCOUNT = el JSON completo de la cuenta de servicio
   · FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY
   ============================================================ */
const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

function credentials() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    return { projectId: sa.project_id, clientEmail: sa.client_email, privateKey: sa.private_key };
  }
  return {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    // En Vercel la clave se pega con "\n" literales: se convierten a saltos de línea
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  };
}

let firestore = null;
function db() {
  if (firestore) return firestore;
  const app = getApps().length ? getApps()[0] : initializeApp({ credential: cert(credentials()) });
  firestore = getFirestore(app);
  try { firestore.settings({ ignoreUndefinedProperties: true }); } catch (e) { /* ya configurado */ }
  return firestore;
}

// Convierte {"a.b": 1} en {a: {b: 1}} (set con merge no interpreta los puntos)
function nest(flat) {
  const out = {};
  Object.entries(flat).forEach(([key, value]) => {
    const parts = key.split('.');
    let o = out;
    parts.slice(0, -1).forEach(k => { o[k] = o[k] || {}; o = o[k]; });
    o[parts.at(-1)] = value;
  });
  return out;
}

const snap = s => ({ id: s.id, ...s.data() });

module.exports = {
  name: 'firestore',
  inc: n => FieldValue.increment(n),

  async get(p, id) {
    const s = await db().collection(p).doc(id).get();
    return s.exists ? snap(s) : null;
  },
  async set(p, id, doc, { merge = false } = {}) {
    await db().collection(p).doc(id).set(merge ? nest(doc) : doc, { merge });
  },
  async update(p, id, patch) {
    const clean = Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, v === undefined ? FieldValue.delete() : v]));
    await db().collection(p).doc(id).update(clean);
  },
  async increment(p, id, fields) {
    const flat = Object.fromEntries(Object.entries(fields).map(([k, n]) => [k, FieldValue.increment(n)]));
    await db().collection(p).doc(id).set(nest(flat), { merge: true });
  },
  async add(p, doc) {
    const ref = await db().collection(p).add(doc);
    return ref.id;
  },
  async del(p, id) {
    await db().collection(p).doc(id).delete();
  },
  // Solo consultas que Firestore resuelve sin índices compuestos:
  // filtros de igualdad, u orden por un campo, en la misma colección.
  async list(p, { where = [], orderBy = null, limit = 0, select = null } = {}) {
    let q = db().collection(p);
    where.forEach(([f, op, v]) => { q = q.where(f, op, v); });
    if (orderBy) q = q.orderBy(orderBy[0], orderBy[1] || 'asc');
    if (limit) q = q.limit(limit);
    if (select) q = q.select(...select);
    const res = await q.get();
    return res.docs.map(snap);
  },
  async deleteCollection(p) {
    const res = await db().collection(p).limit(400).get();
    if (res.empty) return;
    const batch = db().batch();
    res.docs.forEach(d => batch.delete(d.ref));
    await batch.commit();
    if (res.size === 400) await module.exports.deleteCollection(p);
  },
};
