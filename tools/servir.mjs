#!/usr/bin/env node
// Servidor local de prueba que aplica public/_headers como Cloudflare Pages (CSP incluida) y sirve 404.html.
// Uso: node tools/servir.mjs [puerto]   → http://localhost:8080
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PUB = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'public');
const PUERTO = Number(process.argv[2] || 8080);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.wasm': 'application/wasm' };

// _headers: bloques «ruta» + líneas «  Nombre: valor»; «! Nombre» quita una cabecera heredada
const reglas = [];
let actual = null;
for (const linea of fs.readFileSync(path.join(PUB, '_headers'), 'utf8').split('\n')) {
  if (!linea.trim()) continue;
  if (!/^\s/.test(linea)) { actual = { patron: linea.trim(), poner: [], quitar: [] }; reglas.push(actual); continue; }
  const t = linea.trim();
  if (t.startsWith('!')) actual.quitar.push(t.slice(1).trim().toLowerCase());
  else { const i = t.indexOf(':'); actual.poner.push([t.slice(0, i).trim(), t.slice(i + 1).trim()]); }
}
const coincide = (patron, ruta) => new RegExp('^' + patron.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test(ruta);

http.createServer((req, res) => {
  const ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let archivo = path.join(PUB, ruta);
  if (!archivo.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(archivo) && fs.statSync(archivo).isDirectory()) {
    if (!ruta.endsWith('/')) { res.writeHead(308, { Location: ruta + '/' }); return res.end(); }
    archivo = path.join(archivo, 'index.html');
  }
  let estado = 200;
  if (!fs.existsSync(archivo)) { estado = 404; archivo = path.join(PUB, '404.html'); }
  const cab = {};
  for (const r of reglas) if (coincide(r.patron, ruta)) {
    for (const q of r.quitar) for (const k of Object.keys(cab)) if (k.toLowerCase() === q) delete cab[k];
    for (const [k, v] of r.poner) cab[k] = v;
  }
  cab['Content-Type'] = TIPOS[path.extname(archivo)] || 'application/octet-stream';
  cab['Content-Length'] = fs.statSync(archivo).size;
  res.writeHead(estado, cab);
  fs.createReadStream(archivo).pipe(res);
}).listen(PUERTO, () => console.log('http://localhost:' + PUERTO));
