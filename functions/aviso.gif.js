// Avisa en Discord (#actualizaciones-en-vivo) cuando hay una versión nueva del juego publicada en la web.
// Todas las páginas piden esta imagen de 1 píxel; es la ÚNICA ruta que ejecuta código (public/_routes.json).
// Cada versión se avisa una sola vez: la base D1 «AVISOS» recuerda las que ya salieron.
// Necesita, sólo en producción, el secreto DISCORD_WEBHOOK y la base AVISOS (tools/avisos.sql). Sin ellos no hace nada.

const PIXEL = Uint8Array.from(atob('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'), (c) => c.charCodeAt(0));
const WEBHOOK = /^https:\/\/discord\.com\/api\/webhooks\/\d+\/[\w-]+$/;
const INTENTOS = 5;
const ESPERA = 2 * 60 * 1000;

export function onRequestGet(context) {
  context.waitUntil(avisar(context.env, context.request.url).catch((e) => console.error('aviso:', e.message)));
  return new Response(PIXEL, {
    headers: { 'Content-Type': 'image/gif', 'Cache-Control': 'private, max-age=300', 'X-Content-Type-Options': 'nosniff' },
  });
}

export async function avisar(env, url, ahora = Date.now()) {
  if (!env.AVISOS || !WEBHOOK.test(env.DISCORD_WEBHOOK || '')) return 'sin configurar';

  const version = await leer(env, url, '/descarga/juego/version.json');
  const commit = version && version.commit;
  if (!/^[0-9a-f]{7,40}$/.test(commit || '')) return 'sin versión';

  // Reserva la versión: si entran dos personas a la vez, sólo una lo consigue. Un envío rechazado se reintenta.
  const reserva = await env.AVISOS.prepare(
    `INSERT INTO avisos (version, estado, intentos, cuando) VALUES (?1, 'enviando', 1, ?2)
     ON CONFLICT (version) DO UPDATE SET estado = 'enviando', intentos = intentos + 1, cuando = ?2
     WHERE estado = 'fallo' AND intentos < ?3 AND cuando < ?4`,
  ).bind(commit, ahora, INTENTOS, ahora - ESPERA).run();
  if (!reserva.meta.changes) return 'ya avisada';

  const marcar = (estado) => env.AVISOS.prepare('UPDATE avisos SET estado = ?2 WHERE version = ?1').bind(commit, estado).run();
  let mensaje;
  try {
    const novedades = await leer(env, url, '/novedades.json');
    mensaje = armar(version, novedades);
  } catch (e) {
    await marcar('fallo');
    throw e;
  }
  // Si la red se corta a mitad del envío no se sabe si salió: queda en «enviando» y no se repite, para no avisar doble.
  const r = await fetch(env.DISCORD_WEBHOOK + '?wait=true', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(mensaje),
  });
  await marcar(r.ok ? 'enviado' : 'fallo');
  if (!r.ok) console.error('aviso: Discord respondió', r.status);
  return r.ok ? 'enviado' : 'fallo';
}

async function leer(env, url, ruta) {
  const r = await env.ASSETS.fetch(new URL(ruta, url));
  if (!r.ok) return null;
  return r.json();
}

const cortar = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

export function armar(version, novedades) {
  const lista = (novedades && Array.isArray(novedades.versiones) && novedades.versiones) || [];
  const n = lista.find((x) => typeof x.commit === 'string' && x.commit.length >= 7 && version.commit.startsWith(x.commit)) || {};
  const fields = [['nuevo', '✨ Nuevo'], ['cambios', '⚖️ Cambios'], ['arreglos', '🛠️ Arreglos']]
    .filter(([k]) => Array.isArray(n[k]) && n[k].length)
    .map(([k, name]) => ({ name, value: cortar(n[k].map((t) => '• ' + t).join('\n'), 1024) }));
  fields.push({ name: '🎮 Jugar', value: '[En el navegador](https://novaceruleo.org/3d/) · [Lanzador para PC](https://novaceruleo.org/descarga/)' });
  const fecha = new Date(version.fecha);
  return {
    allowed_mentions: { parse: [] },
    embeds: [{
      title: cortar(n.titulo || 'Nueva versión disponible', 256),
      description: cortar(n.resumen || 'Ya se puede jugar la última versión. El lanzador se actualiza solo al abrirlo.', 2000),
      color: 0x2a9fd6,
      fields,
      footer: { text: 'Versión ' + version.commit.slice(0, 7) },
      ...(isNaN(fecha) ? {} : { timestamp: fecha.toISOString() }),
    }],
  };
}
