/* ============================================================
   server/dev.js — Servidor para tu computadora
   Sirve la carpeta public/ y la API en http://localhost:3000,
   igual que Vercel. Uso:  npm run dev   (o  node server/dev.js)
   ============================================================ */
const http = require('http');
const fs = require('fs');
const path = require('path');
const app = require('../lib/app');

const PUBLIC = path.resolve(__dirname, '..', 'public');
const PORT = Number(process.env.PORT) || 3000;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
};

function serveStatic(req, res) {
  let urlPath;
  try { urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.statusCode = 400; return res.end(); }
  const file = path.resolve(PUBLIC, urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, ''));
  if (!file.startsWith(PUBLIC + path.sep) && file !== PUBLIC) { res.statusCode = 403; return res.end('Prohibido'); }
  fs.readFile(file, (err, content) => {
    if (err) { res.statusCode = 404; return res.end('No encontrado'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(content);
  });
}

http.createServer((req, res) => {
  if (req.url.startsWith('/api/')) return app(req, res);
  if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(req, res);
  res.statusCode = 405;
  res.end();
}).listen(PORT, async () => {
  console.log('\n  Inventelligence (modo local)');
  console.log(`  → http://localhost:${PORT}`);
  console.log(`  Base de datos: ${app.db.name === 'firestore' ? 'Firestore' : 'archivo local (.data/db.json)'}`);
  const st = await app.ai.init();
  console.log(st.ready ? `  IA generativa: ${app.ai.providerName()} (${st.model}) ✓\n` : '  IA generativa: desactivada. Se usará la explicación verificada.\n');
});
