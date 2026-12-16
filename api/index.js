/* ============================================================
   api/index.js — Función de Vercel
   vercel.json envía todas las rutas /api/* a esta función, que
   usa la misma API que el servidor local (lib/app.js).
   ============================================================ */
module.exports = require('../lib/app');
