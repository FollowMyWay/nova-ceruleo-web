# nova-ceruleo-web

Sitio oficial de Nova Ceruleo. Estático: HTML y CSS, sin JavaScript en las páginas de contenido y sin servicios de terceros
(las fuentes Cinzel y Alegreya Sans, OFL, se sirven desde `public/fonts/`).

- Contenido publicado: carpeta `public/` (Cloudflare Pages, sin comando de compilación, directorio de salida `public`).
- Cada push a `main` publica en producción; las demás ramas generan vistas previas.
- Auditoría y propuesta de la renovación de diciembre de 2026: `docs/AUDITORIA_Y_PROPUESTA.md`.

## Cómo se edita

Las páginas se escriben una sola vez en `src/` y se arman con `node tools/build.mjs` (Node, sin dependencias):

| Archivo | Qué es |
|---|---|
| `src/plantilla.html` | Encabezado, menú, íconos y pie, comunes a todas las páginas |
| `src/paginas/*.html` | El contenido de cada página; empieza con un comentario JSON (`ruta`, `titulo`, `desc`, `menu`) |
| `src/galeria.json` | Las imágenes de la galería, por grupo |
| `public/noticias.json` | Las noticias (la portada muestra las 3 últimas; `/noticias/`, todas) |
| `public/styles.css` | La hoja de estilos única |

Después de editar: `node tools/build.mjs` y subir también lo que cambió en `public/` (las páginas armadas).
No editar a mano `public/*/index.html`: se pisan al armar.

## Imágenes

Salen del juego publicado: `python3 tools/imagenes.py <carpeta de capturas>` (necesita Pillow) arma los WebP de `public/img/`
y las miniaturas de la galería. Solo miniaturas: `python3 tools/imagenes.py - miniaturas`.

## Probar localmente

`node tools/servir.mjs` y abrir http://localhost:8080 — aplica `public/_headers` (CSP incluida) y la página 404 igual que
Cloudflare.

## Rutas que no se tocan desde acá

`/3d/` (lo publica `tools/godot_web_publish.js` del repositorio del juego), `/descarga/juego/` y `/descarga/lanzador/`
(`tools/desktop_publish.js`), `/regnum-prueba/`.
