# Web oficial · auditoría y propuesta de renovación (06/12/2026)

## 1. Auditoría de la web actual (`main` f803c1b)

**Tecnología.** Sitio estático (HTML y CSS, sin compilación) en Cloudflare Pages. Cada push a `main` publica en producción;
las demás ramas generan vistas previas. La portada no usa JavaScript (`script-src 'none'`). Fuentes desde Google Fonts.

**Rutas y funciones (todas se conservan):**

| Ruta | Qué es | Estado |
|---|---|---|
| `/` | Portada de una sola página: El mundo, Clases, Alpha | Contenido viejo (ver abajo) |
| `/3d/` | El juego en el navegador (lo publica `godot_web_publish.js`) | No se toca |
| `/descarga/` | Descarga del lanzador: une los trozos del .zip y verifica el SHA-256 (`descarga.js`) | Funciona; estilo propio, distinto del sitio |
| `/descarga/juego/`, `/descarga/lanzador/` | Juego y lanzador para escritorio | No se tocan |
| `/alpha/` | Aviso del retiro de la Alpha con enlaces a `/3d/` y `/descarga/` | Funciona; estilo propio |
| `/regnum-prueba/` | Copia de prueba vieja del juego (04/11, 152 MB), sin enlaces | Se deja como está (no la creé yo) |
| `/404.html` | Página no encontrada | Funciona |
| `/noticias.json` | Tres noticias del 04/11 | **Ninguna página la muestra** |
| `/_headers` | Seguridad (CSP por ruta) y caché | Se mantiene y se ajusta |

**Problemas encontrados:**
- Textos desactualizados o falsos hoy: «MMORPG isométrico», «dibujado por el propio juego, sin modelos externos»,
  «hoy se juega en modo individual», «la Alpha multijugador está en preparación».
- La portada **no enlaza el juego ni la descarga**: el visitante no encuentra cómo probarlo.
- Las noticias existen pero no se ven; no hay sección de noticias, galería, características ni comunidad.
- Capturas de una versión vieja del juego (antes del acero trabajado, la ciudad nueva y los monstruos nuevos).
- Tres estilos distintos: portada (pergamino y madera), descarga y alpha (amarillo y system-ui).
- Fuentes de terceros (Google): una conexión más, y el aviso de privacidad que eso implica.
- Faltan `sitemap.xml`, imagen para redes con dirección completa y el nombre del sitio para redes.

**Lo que está bien y se conserva:** carga muy liviana (≈170 KB la portada), sin JavaScript, enlace «Ir al contenido»,
foco visible, `prefers-reduced-motion`, cabeceras de seguridad estrictas.

## 2. Decisiones del usuario (06/12)
1. Mensaje principal **PRÓXIMAMENTE / en desarrollo**, con un acceso secundario para **probar la versión en desarrollo**
   (navegador y lanzador). El multijugador se describe como lo que hoy está **en pruebas**.
2. El mapa nuevo (Reino de Umbría, Valdeceniza, la Frontera y las fortalezas) se muestra como parte del mundo, marcado
   **PRÓXIMAMENTE**; lo jugable hoy se distingue de lo que viene.
3. Imágenes: **capturas del juego publicado** (sin la renovación de personajes cancelada). Fondos y adornos de piedra,
   metal y magia hechos en CSS/SVG propio. Nada de arte externo.

## 3. Propuesta

**Estructura (7 secciones, cada una con su dirección, para enlazar y compartir):**
`/` Inicio · `/mundo/` El mundo · `/clases/` Clases · `/caracteristicas/` Características · `/galeria/` Galería ·
`/noticias/` Noticias · `/comunidad/` Comunidad. Las rutas viejas (`/#mundo`, `/#clases`, `/#alpha`) siguen llevando a
contenido válido. `/descarga/`, `/alpha/` y `/404.html` pasan al estilo nuevo sin cambiar su funcionamiento.

**Sin duplicar componentes:** encabezado, menú y pie se escriben una sola vez en `src/` y `tools/build.mjs` (Node, sin
dependencias) arma las páginas en `public/`. Las noticias salen de `noticias.json` al armar. Cloudflare sigue sin paso de
compilación: lo armado se sube a `public/` como hasta ahora.

**Identidad:** azul noche y azul profundo, plata, detalles dorados y un brillo cerúleo (la estrella azul de la
historia). Logo propio en SVG (emblema de la estrella caída y nombre en Cinzel, la fuente del juego). Texturas de piedra
y metal generadas (SVG), marcos con esquinas de metal, luz ambiental con degradés, partículas mágicas discretas.

**Experiencia:** menú fijo claro (en celular, un menú desplegable sin JavaScript), botones con estados visibles,
transiciones suaves, galería con vista ampliada sin JavaScript, diseño para celular, tablet y escritorio.

**Velocidad:** sin JavaScript en las páginas de contenido, fuentes propias en WOFF2 (solo los pesos usados), imágenes
WebP en varios tamaños (`srcset`) con carga diferida, CSS único y cacheado.

**Honestidad del contenido:** solo sistemas que existen. Lo que no está activo lleva PRÓXIMAMENTE. Sin fechas.

## 4. Control de calidad antes de pedir autorización
Todos los enlaces y botones, navegación, 390 / 768 / 1440 px, consola sin errores con la CSP real, peso por página,
la descarga del lanzador funcionando igual que antes.

## 5. Resultado (rama `renovacion-web`, sin publicar)
- Páginas: `/`, `/mundo/`, `/clases/`, `/caracteristicas/`, `/galeria/`, `/noticias/`, `/comunidad/`, más `/descarga/`, `/alpha/` y
  `404.html` con el estilo nuevo. Las anclas viejas `/#mundo`, `/#clases` y `/#alpha` siguen llevando a contenido.
- Imágenes: unas 70 capturas y recortes del juego publicado (`personajes-ia2`, cliente 17ddeb9), en WebP; `public/img` ≈ 7 MB en total,
  cada página baja solo lo que muestra (carga diferida y versiones de 800 px).
- Sin JavaScript en las páginas de contenido (galería ampliada y menú con CSS); `/descarga/` conserva `descarga.js` sin cambios.
- CSP de la raíz más estricta: sin Google Fonts (`font-src 'self'`, `style-src 'self'`). `/alpha/` ya no necesita la CSP del juego.
- Pruebas (servidor local que aplica `_headers`): 0 errores de consola en 1440 y 390 px, 0 enlaces o anclas rotos, la galería
  abre y cierra, la descarga del lanzador de Windows une los trozos y el SHA-256 coincide.
- Lighthouse (móvil simulado): inicio 96 / 100 / 100 / 100 (rendimiento, accesibilidad, buenas prácticas, SEO); mundo y
  galería 93 / 100 / 100 / 100. CLS 0.
- Se conservan sin tocar: `/3d/`, `/descarga/juego/`, `/descarga/lanzador/`, `/regnum-prueba/` y las imágenes viejas de `img/`.
