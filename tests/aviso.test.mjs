// node --test tests/*.mjs   (sin dependencias; Discord y Cloudflare simulados)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { avisar, armar, onRequestGet } from '../functions/aviso.gif.js';

const leer = (r) => fs.readFileSync(new URL('../' + r, import.meta.url), 'utf8');
const HOOK = 'https://discord.com/api/webhooks/123/prueba';
const URL_ = 'https://novaceruleo.org/aviso.gif';

function mundo({ estados = [204], commit = 'a'.repeat(40), novedades = '{"versiones":[]}', hook = HOOK } = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec(leer('tools/avisos.sql'));
  const m = { enviados: [], commit, novedades };
  m.env = {
    DISCORD_WEBHOOK: hook,
    AVISOS: { prepare: (sql) => ({ bind: (...a) => ({ run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...a).changes) } }) }) }) },
    ASSETS: { fetch: async (u) => new Response(u.pathname === '/novedades.json' ? m.novedades : JSON.stringify({ commit: m.commit, fecha: '2026-12-22T23:55:19.247Z' })) },
  };
  globalThis.fetch = async (u, o) => {
    m.enviados.push({ u, cuerpo: JSON.parse(o.body) });
    const e = estados.length > 1 ? estados.shift() : estados[0];
    if (e === 'corte') throw new Error('red cortada');
    return new Response(null, { status: e });
  };
  return m;
}

test('avisa una sola vez por versión, y de nuevo cuando cambia', async () => {
  const m = mundo();
  assert.equal(await avisar(m.env, URL_), 'enviado');
  assert.equal(await avisar(m.env, URL_), 'ya avisada');
  m.commit = 'b'.repeat(40);
  assert.equal(await avisar(m.env, URL_), 'enviado');
  m.commit = 'a'.repeat(40); // volver a una versión anterior no se avisa
  assert.equal(await avisar(m.env, URL_), 'ya avisada');
  assert.equal(m.enviados.length, 2);
});

test('muchas visitas a la vez: un solo aviso', async () => {
  const m = mundo();
  await Promise.all(Array.from({ length: 50 }, () => avisar(m.env, URL_)));
  assert.equal(m.enviados.length, 1);
});

test('si Discord lo rechaza, reintenta después de 2 minutos y como mucho 5 veces', async () => {
  const m = mundo({ estados: [500] });
  let t = 1e12;
  assert.equal(await avisar(m.env, URL_, t), 'fallo');
  assert.equal(await avisar(m.env, URL_, t + 1000), 'ya avisada');
  for (let i = 0; i < 10; i++) await avisar(m.env, URL_, (t += 200000));
  assert.equal(m.enviados.length, 5);
});

test('si la red se corta a mitad del envío no lo repite', async () => {
  const m = mundo({ estados: ['corte'] });
  await assert.rejects(avisar(m.env, URL_, 1));
  assert.equal(await avisar(m.env, URL_, 1e12), 'ya avisada');
});

test('novedades.json roto: no se pierde el aviso', async () => {
  const m = mundo({ novedades: '{roto' });
  await assert.rejects(avisar(m.env, URL_, 1));
  m.novedades = '{"versiones":[]}';
  assert.equal(await avisar(m.env, URL_, 1e12), 'enviado');
});

test('sin secreto, sin base o con otra dirección no manda nada', async () => {
  for (const hook of [undefined, '', 'https://otro.com/api/webhooks/1/x', HOOK + '/slack']) {
    const m = mundo(); m.env.DISCORD_WEBHOOK = hook;
    assert.equal(await avisar(m.env, URL_), 'sin configurar');
    assert.equal(m.enviados.length, 0);
  }
  const m = mundo(); delete m.env.AVISOS;
  assert.equal(await avisar(m.env, URL_), 'sin configurar');
});

test('siempre devuelve la imagen, aunque el aviso falle', async () => {
  const m = mundo({ estados: ['corte'] });
  const r = onRequestGet({ env: m.env, request: { url: URL_ }, waitUntil: () => {} });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'image/gif');
});

test('mensaje: sin menciones, textos de la versión, y genérico si no hay textos', () => {
  const v = JSON.parse(leer('public/descarga/juego/version.json'));
  const nov = JSON.parse(leer('public/novedades.json'));
  for (const x of nov.versiones) {
    const e = armar({ ...v, commit: x.commit.padEnd(40, '0') }, nov);
    assert.deepEqual(e.allowed_mentions, { parse: [] });
    assert.equal(e.embeds[0].title, x.titulo);
    assert.ok(e.embeds[0].fields.every((f) => f.value.length <= 1024 && !f.value.endsWith('…')), 'texto demasiado largo');
  }
  assert.equal(armar({ commit: 'f'.repeat(40), fecha: 'x' }, null).embeds[0].title, 'Nueva versión disponible');
});
