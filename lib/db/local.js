/* ============================================================
   lib/db/local.js — Base de datos local (archivo JSON)
   Imita las operaciones de Firestore para poder trabajar en tu
   computadora sin configurar Firebase. Los datos quedan en
   .data/db.json. No sirve en Vercel (allí el disco se borra).
   ============================================================ */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const FILE = process.env.LOCAL_DB_FILE
  || path.join(process.env.VERCEL ? '/tmp' : path.resolve(__dirname, '..', '..', '.data'), 'db.json');

let data = null;
const INC = '__increment__';

function load() {
  if (data) return;
  try { data = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { data = {}; }
}
function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, FILE);
}
const coll = p => { load(); data[p] = data[p] || {}; return data[p]; };
const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const getField = (obj, f) => f.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

// Aplica un cambio con claves "a.b.c" e incrementos
function applyPatch(target, patch) {
  Object.entries(patch).forEach(([key, value]) => {
    const parts = key.split('.');
    let o = target;
    parts.slice(0, -1).forEach(k => { if (typeof o[k] !== 'object' || o[k] === null) o[k] = {}; o = o[k]; });
    const last = parts.at(-1);
    if (value && typeof value === 'object' && INC in value) o[last] = (Number(o[last]) || 0) + value[INC];
    else if (value === undefined) delete o[last];
    else o[last] = clone(value);
  });
}

module.exports = {
  name: 'local',
  inc: n => ({ [INC]: n }),

  async get(p, id) {
    const d = coll(p)[id];
    return d ? { id, ...clone(d) } : null;
  },
  async set(p, id, doc, { merge = false } = {}) {
    const c = coll(p);
    if (merge) { c[id] = c[id] || {}; applyPatch(c[id], doc); } else c[id] = clone(doc);
    save();
  },
  async update(p, id, patch) {
    const c = coll(p);
    if (!c[id]) { const e = new Error('No existe el documento'); e.code = 'not-found'; throw e; }
    applyPatch(c[id], patch);
    save();
  },
  async increment(p, id, fields) {
    const c = coll(p);
    c[id] = c[id] || {};
    applyPatch(c[id], Object.fromEntries(Object.entries(fields).map(([k, n]) => [k, { [INC]: n }])));
    save();
  },
  async add(p, doc) {
    const id = crypto.randomUUID();
    coll(p)[id] = clone(doc);
    save();
    return id;
  },
  async del(p, id) {
    delete coll(p)[id];
    save();
  },
  async list(p, { where = [], orderBy = null, limit = 0, select = null } = {}) {
    let docs = Object.entries(coll(p)).map(([id, d]) => ({ id, ...clone(d) }));
    where.forEach(([f, op, v]) => {
      docs = docs.filter(d => {
        const x = getField(d, f);
        return op === '==' ? x === v : op === '<' ? x < v : op === '>' ? x > v : op === '<=' ? x <= v : op === '>=' ? x >= v : true;
      });
    });
    if (orderBy) {
      const [f, dir = 'asc'] = orderBy;
      docs.sort((a, b) => ((getField(a, f) > getField(b, f) ? 1 : getField(a, f) < getField(b, f) ? -1 : 0) * (dir === 'desc' ? -1 : 1)));
    }
    if (limit) docs = docs.slice(0, limit);
    if (select) docs = docs.map(d => Object.fromEntries([['id', d.id], ...select.map(f => [f, d[f]])]));
    return docs;
  },
  async deleteCollection(p) {
    load();
    delete data[p];
    save();
  },
};
