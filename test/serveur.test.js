// Le serveur en ligne, lancé devant un faux service Claude : quotas, refus et fichiers servis.
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const http = require('node:http'), net = require('node:net'), path = require('node:path');
const { spawn } = require('node:child_process');

const CLE = 'cle-fictive', corps = JSON.stringify({ image: 'A'.repeat(400), hint: '', bases: [{ id: 'box', name: 'Bloc' }] });
let faux, serveur, base, appels = 0, demande = null, beta = '';

const portLibre = () => new Promise((ok) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => {
    const { port } = s.address();
    s.close(() => ok(port));
  });
});
before(async () => {
  // le faux service note la dernière demande reçue, et répond au nom du modèle demandé
  faux = http.createServer((q, r) => {
    let recu = '';
    q.setEncoding('utf8').on('data', (d) => (recu += d)).on('end', () => {
      appels++;
      demande = JSON.parse(recu);
      beta = q.headers['anthropic-beta'];
      r.setHeader('content-type', 'application/json');
      r.end(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: demande.model, stop_reason: 'end_turn', content: [{ type: 'text', text: '{"name":"Essai"}' }], usage: { input_tokens: 1, output_tokens: 1 } }));
    });
  });
  await new Promise((r) => faux.listen(0, '127.0.0.1', r));
  const port = await portLibre();
  base = 'http://127.0.0.1:' + port;
  serveur = spawn(process.execPath, [path.join(__dirname, '../server.js')], {
    env: { ...process.env, PORT: port, HOST: '127.0.0.1', ANTHROPIC_API_KEY: CLE, ANTHROPIC_BASE_URL: 'http://127.0.0.1:' + faux.address().port, SIMU3D_PROXY: '1', SIMU3D_MAX_PAR_IP: '2', SIMU3D_MAX_PAR_JOUR: '5' },
  });
  await new Promise((ok, ko) => {
    serveur.stdout.once('data', ok);
    serveur.once('exit', () => ko(new Error('le serveur s’est arrêté')));
  });
}, { timeout: 30000 });
after(() => {
  serveur.kill();
  faux.close();
});
const poster = (ip, extra, chemin = '/api/meuble', body = corps) => fetch(base + chemin, { method: 'POST', body, headers: { 'content-type': 'application/json', 'x-forwarded-for': ip, ...extra } });

test('les demandes refusées ne coûtent rien', async () => {
  assert.equal((await poster('7.7.7.7', { origin: 'https://ailleurs.test' })).status, 403);
  assert.equal((await poster('7.7.7.7', { origin: 'illisible' })).status, 403);
  assert.equal((await poster('7.7.7.7', { 'content-type': 'text/plain' })).status, 415);
  assert.equal((await poster('7.7.7.7', {}, '/api/meuble', '{coupé')).status, 400);
  assert.equal((await poster('7.7.7.7', {}, '/api/meuble', JSON.stringify({ image: 'A'.repeat(5e6) })).catch(() => ({ status: 400 }))).status, 400);
  assert.equal((await fetch(base + '/api/meuble', { method: 'PUT' })).status, 405);
  assert.equal(appels, 0);
});

test('chaque visiteur a son quota, même s’il invente une adresse', async () => {
  const r = await poster('1.1.1.1', { origin: base });
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { out: { name: 'Essai' } });
  // le proxy ajoute la vraie adresse à la fin de ce que le visiteur a envoyé
  assert.equal((await poster('5.5.5.5, 1.1.1.1', {}, '/api/plan')).status, 200);
  assert.equal((await poster('6.6.6.6, 1.1.1.1')).status, 429);
});

test('la demande part vers le modèle par défaut, avec le repli', () => {
  assert.equal(demande.model, 'claude-opus-5-6');
  assert.equal(demande.fallbacks, 'default');
  assert.match(beta, /server-side-fallback-2026-07-01/);
});

test('le quota du jour vaut pour tout le monde', async () => {
  for (const ip of ['2.2.2.2', '3.3.3.3', '4.4.4.4']) assert.equal((await poster(ip)).status, 200);
  assert.equal((await poster('8.8.8.8')).status, 429);
  assert.equal(appels, 5);
});

test('seuls les fichiers du site sont servis, et jamais la clé', async () => {
  const page = await fetch(base + '/');
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-type'), /text\/html/);
  for (const p of ['/server.js', '/package.json', '/prive/monappart.js', '/SAVE/', '/js/..%2fserver.js', '/js/%', '/js/absent.js', '/.git/config']) {
    assert.equal((await fetch(base + p)).status, 404, p);
  }
  const relais = await (await fetch(base + '/js/cle-protegee.js')).text();
  assert.match(relais, /S3D_RELAIS/);
  assert.equal(relais.includes(CLE), false);
});
