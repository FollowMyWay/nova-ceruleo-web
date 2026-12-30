#!/usr/bin/env node
// Arma las páginas del sitio: src/plantilla.html + src/paginas/*.html → public/<ruta>/index.html
// Sin dependencias. Uso: node tools/build.mjs
// Cada página empieza con un comentario JSON: <!--{"ruta": "/mundo/", "titulo": "...", "desc": "...", "menu": "mundo"}-->
// Marcas que se reemplazan: {{titulo}} {{desc}} {{ruta}} {{contenido}} {{imagen}} {{robots}} {{menu:<id>}} {{noticias:<n>}}
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'src');
const PUB = path.join(ROOT, 'public');
const SITIO = 'https://novaceruleo.org';

const plantilla = fs.readFileSync(path.join(SRC, 'plantilla.html'), 'utf8');
const noticias = JSON.parse(fs.readFileSync(path.join(PUB, 'noticias.json'), 'utf8')).noticias;
const galeria = JSON.parse(fs.readFileSync(path.join(SRC, 'galeria.json'), 'utf8'));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fecha = (iso) => { const [a, m, d] = iso.split('-').map(Number); return `${d} de ${MESES[m - 1]} de ${a}`; };

function htmlNoticias(n) {
  const lista = [...noticias].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, n > 0 ? n : undefined);
  return lista.map((x) => `<article class="noticia">
  <time datetime="${esc(x.fecha)}">${fecha(x.fecha)}</time>
  ${x.etiqueta ? `<span class="etiqueta">${esc(x.etiqueta)}</span>` : ''}
  <h3>${esc(x.titulo)}</h3>
  <p>${esc(x.texto)}</p>
</article>`).join('\n');
}

// Galería: miniaturas en /img/galeria/t/<nombre>.webp (las arma tools/imagenes.py) y visor ampliado con :target
function htmlGaleria() {
  const filtros = '<ul class="filtros">' + galeria.map((g) => `<li><a href="#${g.id}">${esc(g.titulo)}</a></li>`).join('') + '</ul>';
  let visores = '';
  const grupos = galeria.map((g) => {
    const items = g.items.map((it, i) => {
      const id = `${g.id}-${i + 1}`;
      const base = path.basename(it.img, '.webp');
      const mini = `/img/galeria/t/${base}.webp`;
      visores += `<div class="visor" id="v-${id}" role="dialog" aria-label="${esc(it.titulo)}"><a class="visor-cerrar" href="#m-${id}" aria-label="Cerrar"></a><figure><img src="${it.img}" alt="${esc(it.alt)}" loading="lazy" width="${it.w || 1600}" height="${it.h || 900}"><figcaption>${esc(it.titulo)}${it.prox ? ' · <span class="etiqueta etiqueta-prox">Próximamente</span>' : ''}</figcaption></figure><a class="visor-x" href="#m-${id}" aria-label="Cerrar">×</a></div>\n`;
      return `<a id="m-${id}" class="${it.figura ? 'figura' : ''}" href="#v-${id}"><img src="${mini}" alt="${esc(it.alt)}" loading="lazy" width="640" height="400"><span>${esc(it.titulo)}</span></a>`;
    }).join('\n');
    return `<section class="galeria-grupo revelar" id="${g.id}" aria-labelledby="h-${g.id}"><h2 id="h-${g.id}">${esc(g.titulo)}${g.etiqueta ? ` <span class="etiqueta etiqueta-prox">${esc(g.etiqueta)}</span>` : ''}</h2>${g.nota ? `<p class="bajada">${esc(g.nota)}</p>` : ''}<div class="galeria">\n${items}\n</div></section>`;
  }).join('\n');
  return filtros + '\n' + grupos + '\n' + visores;
}

const paginas = fs.readdirSync(path.join(SRC, 'paginas')).filter((f) => f.endsWith('.html')).sort();
const mapa = [];
for (const f of paginas) {
  const crudo = fs.readFileSync(path.join(SRC, 'paginas', f), 'utf8');
  const m = crudo.match(/^<!--(\{[\s\S]*?\})-->\s*/);
  if (!m) throw new Error(`${f}: falta el encabezado JSON`);
  const meta = JSON.parse(m[1]);
  let contenido = crudo.slice(m[0].length);
  contenido = contenido.replace(/\{\{noticias:(\d+)\}\}/g, (_, n) => htmlNoticias(Number(n))).replace('{{galeria}}', () => htmlGaleria());
  let html = plantilla
    .replace('{{contenido}}', () => contenido)
    .replaceAll('{{titulo}}', esc(meta.titulo))
    .replaceAll('{{desc}}', esc(meta.desc))
    .replaceAll('{{ruta}}', meta.ruta)
    .replaceAll('{{url}}', SITIO + meta.ruta)
    .replaceAll('{{imagen}}', SITIO + (meta.imagen || '/img/redes.jpg'))
    .replaceAll('{{robots}}', meta.robots || 'index, follow')
    .replaceAll('{{clase_body}}', meta.clase || '');
  html = html.replace(/\{\{menu:([a-z]+)\}\}/g, (_, id) => (id === meta.menu ? ' aria-current="page"' : ''));
  // imágenes del mundo: versión de 800 px para pantallas chicas y tarjetas (si existe)
  html = html.replace(/<img src="(\/img\/mundo\/[a-z0-9-]+)\.webp"(?![^>]*srcset)/g, (m, base) =>
    fs.existsSync(path.join(PUB, base + '-800.webp')) ? `${m} srcset="${base}-800.webp 800w, ${base}.webp 1600w" sizes="(max-width: 980px) 92vw, 40vw"` : m);
  // cada imagen lleva la huella de su contenido: si cambia, el navegador baja la nueva (están guardadas 7 días)
  html = html.replace(/\/img\/[\w/-]+\.(webp|jpg|svg)/g, (u) => { const p = path.join(PUB, u); return fs.existsSync(p) ? u + '?v=' + crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex').slice(0, 6) : u; });
  const sin = html.match(/\{\{[^}]+\}\}/);
  if (sin) throw new Error(`${f}: marca sin reemplazar ${sin[0]}`);
  const destino = meta.archivo
    ? path.join(PUB, meta.archivo)
    : path.join(PUB, meta.ruta, 'index.html');
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, html);
  if (!meta.robots || !meta.robots.includes('noindex')) mapa.push(meta.ruta);
  console.log('·', path.relative(ROOT, destino));
}

const hoy = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(PUB, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  mapa.map((r) => `  <url><loc>${SITIO}${r}</loc><lastmod>${hoy}</lastmod></url>`).join('\n') + '\n</urlset>\n');
console.log('· public/sitemap.xml (' + mapa.length + ' páginas)');
