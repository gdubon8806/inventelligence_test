/* ============================================================
   lib/env.js — Carga el archivo .env de la raíz del proyecto
   Solo se usa en tu computadora. En Vercel las variables se
   configuran en el panel del proyecto (Settings → Environment Variables).
   ============================================================ */
const fs = require('fs');
const path = require('path');

const file = path.resolve(__dirname, '..', '.env');
if (fs.existsSync(file)) {
  fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach(line => {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
}
