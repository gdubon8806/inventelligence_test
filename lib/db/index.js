/* ============================================================
   lib/db/index.js — Elige la base de datos
   · Con credenciales de Firebase → Firestore
   · Sin credenciales → archivo local (.data/db.json), para probar
     en tu computadora. DB_DRIVER=local|firestore lo fuerza.

   Colecciones:
   users                         cuentas (equipo y clientes)
   users/{id}/analyses           análisis (predicciones) de cada usuario
   users/{id}/orders             órdenes de compra guardadas
   sessions                      sesiones activas (id = hash del token)
   invites                       invitaciones (id = código)
   leads                         solicitudes de demostración
   kpis                          datos de marketing por mes (id = AAAA-MM)
   traffic                       visitas del sitio por mes (id = AAAA-MM)
   limits                        contadores de intentos (fuerza bruta)
   ============================================================ */
const hasFirebase = Boolean(process.env.FIREBASE_SERVICE_ACCOUNT || (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_PRIVATE_KEY));
const driver = (process.env.DB_DRIVER || (hasFirebase ? 'firestore' : 'local')).toLowerCase();

module.exports = driver === 'firestore' ? require('./firestore') : require('./local');
