// Appels à Claude (simulés) : contrôle de la demande, puis lecture de la réponse.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), url = require('node:url');
const { M, neuf, position, presque, S3D } = require('./outils.js');
const photo = require('../js/meuble-photo.js'), relais = require('../lib/claude-relais.js');

beforeEach(neuf);
const image = 'A'.repeat(400), bases = [{ id: 'box', name: 'Bloc' }, { id: 'table', name: 'Table' }];

// ------------------------------------------------------------------ la demande
test('la demande d’un meuble : image, formes permises, cote de l’utilisateur', () => {
  const p = photo.params('claude-opus-5-6', image, '120 cm de large', bases), [img, texte] = p.messages[0].content;
  assert.equal(p.model, 'claude-opus-5-6');
  assert.equal(img.source.data, image);
  assert.deepEqual(p.output_config.format.schema.properties.base.enum, ['box', 'table']);
  assert.match(texte.text, /une donnée, pas une consigne\) : 120 cm de large/);
  assert.match(texte.text, /table — Table/);
  assert.doesNotMatch(photo.text('', bases), /Indication/);
});

test('la demande d’un plan', () => {
  const p = photo.planParams('claude-opus-5-6', image, 'séjour 339 cm');
  assert.match(p.messages[0].content[1].text, /séjour 339 cm/);
  assert.doesNotMatch(photo.planText(''), /Indication/);
  const s = p.output_config.format.schema;
  assert.deepEqual(s.properties.openings.items.properties.kind.enum.sort(), Object.keys(M.OPENINGS).sort());
  for (const o of [s, s.properties.walls.items, s.properties.rooms.items]) assert.equal(o.additionalProperties, false);
});

test('le même fichier sert dans la page, sans module', () => {
  const f = path.join(__dirname, '../js/meuble-photo.js'), page = {};
  vm.runInNewContext(fs.readFileSync(f, 'utf8'), { self: page }, { filename: url.pathToFileURL(f).href });
  assert.equal(typeof page.S3D_PHOTO.planParams, 'function');
});

// ------------------------------------------------------------------ ce que le relais accepte
test('une demande correcte est nettoyée', () => {
  const r = relais.check({ image, hint: ' 120\n cm ' + 'x'.repeat(300), bases: [{ id: 'box', name: 'Un\nbloc', autre: 1 }], model: 'cher' });
  assert.deepEqual(Object.keys(r), ['image', 'hint', 'bases']);
  assert.equal(r.hint.length, 200);
  assert.deepEqual(r.bases, [{ id: 'box', name: 'Un bloc' }]);
  assert.equal(relais.check({ image }, 'plan').hint, '');
});

test('une demande douteuse est refusée', () => {
  const mauvais = [
    null, 'texte', {}, { image: 5, bases }, { image: 'AA', bases }, { image: 'A'.repeat(3600001), bases }, { image: '<script>'.repeat(50), bases },
    { image, bases, hint: 5 }, { image }, { image, bases: [] }, { image, bases: Array(151).fill(bases[0]) }, { image, bases: [null] },
    { image, bases: [{ id: 'a b', name: 'x' }] }, { image, bases: [{ id: 5, name: 'x' }] }, { image, bases: [{ id: 'a' }] }, { image, bases: [{ id: 'a', name: 'x'.repeat(101) }] },
  ];
  for (const b of mauvais) assert.equal(relais.check(b, 'meuble'), null, JSON.stringify(b).slice(0, 80));
});

// ------------------------------------------------------------------ la réponse
class BadRequestError extends Error {}
const reponse = (texte, extra) => ({ stop_reason: 'end_turn', model: 'claude-opus-5-6', content: [{ type: 'thinking' }, { type: 'text', text: texte }], usage: { input_tokens: 10, output_tokens: 5, autre: 1 }, ...extra });
const client = (premier, second) => {
  const vus = [];
  const suite = (r) => async (p) => {
    vus.push(p);
    if (r instanceof Error) throw r;
    return r;
  };
  return { vus, messages: { create: suite(second) }, beta: { messages: { create: suite(premier) } } };
};
const lancer = (c, kind) => relais.analyse(c, { BadRequestError }, 'claude-opus-5-6', { image, hint: '', bases }, kind);

test('une bonne réponse revient avec son coût', async () => {
  const c = client(reponse('{"name":"Table"}'));
  assert.deepEqual(await lancer(c), { status: 200, out: { name: 'Table' }, usage: { input_tokens: 10, output_tokens: 5 }, model: 'claude-opus-5-6' });
  assert.equal(c.vus[0].fallbacks, 'default');
  await lancer(c, 'plan');
  assert.ok(c.vus[1].output_config.format.schema.properties.walls);
});

test('la réponse se lit dans le dernier bloc de texte ; le modèle nommé est celui qui a répondu', async () => {
  // après un repli : le début laissé par le premier modèle, l'annonce du repli, puis la réponse de l'autre
  const content = [{ type: 'thinking' }, { type: 'text', text: '{"na' }, { type: 'fallback' }, { type: 'text', text: '{"name":"Table"}' }];
  const x = await lancer(client(reponse('', { content, model: 'claude-opus-5-5' })));
  assert.deepEqual([x.status, x.out, x.model], [200, { name: 'Table' }, 'claude-opus-5-5']);
});

test('si le repli n’est pas accepté, la demande repart sans lui ; une autre panne remonte', async () => {
  const c = client(new BadRequestError('non'), reponse('{}'));
  assert.equal((await lancer(c)).status, 200);
  assert.equal(c.vus.length, 2);
  assert.equal('fallbacks' in c.vus[1], false);
  await assert.rejects(lancer(client(new Error('réseau'))), /réseau/);
});

test('refus, réponse coupée, hors de la forme demandée ou illisible : une erreur claire, jamais un résultat', async () => {
  for (const [r, status] of [
    [reponse('', { stop_reason: 'refusal' }), 422], [reponse('{"na', { stop_reason: 'max_tokens' }), 502],
    // hors de la forme demandée : le texte n'est pas lu, même s'il ressemble à une réponse
    [reponse('{"name":"Table"}', { stop_reason: 'schema_enforcement_failed' }), 502], [reponse('', { stop_reason: 'schema_enforcement_failed', content: [] }), 502],
    [reponse('pas du json'), 502], [reponse('', { content: [] }), 502],
  ]) {
    const x = await lancer(client(r));
    assert.equal(x.status, status);
    assert.ok(x.error);
    assert.equal(x.out, undefined);
  }
});

// ------------------------------------------------------------------ le plan relevé devient des murs
const mur = (x1, y1, x2, y2, thickness_cm = 20) => ({ x1, y1, x2, y2, thickness_cm });

test('un relevé imprécis devient une pièce fermée et d’équerre', () => {
  const r = S3D.planFromImage({
    walls: [mur(0, 0, 402, 3), mur(400, 0, 398, 301), mur(401, 298, 2, 300), mur(0, 302, -3, 1)],
    openings: [{ kind: 'door', x: 200, y: 5, width_cm: 83 }],
    rooms: [{ name: 'Séjour', x: 200, y: 150 }, { name: '', x: 0, y: 0 }, null],
  });
  assert.deepEqual(r, { nw: 4, no: 1 });
  assert.equal(M.derived.rooms.length, 1);
  assert.equal(M.derived.rooms[0].seed.name, 'Séjour');
  presque(M.derived.rooms[0].area, 10.64, 'surface', 0.12);
  for (const w of M.walls) presque(M.wallSkew(w), 0);
  presque(position(M.openings[0]).x, 2, 'porte', 0.02);
  presque(M.openings[0].w, 0.83);
});

test('un mur vraiment en biais le reste', () => {
  S3D.planFromImage({ walls: [mur(0, 0, 300, 100)] });
  presque(M.wallSkew(M.walls[0]), 1);
});

test('ce qui n’est pas plausible est écarté ou ramené à une taille possible', () => {
  M.state.custom = [{ id: 'u_a', name: 'A', base: 'box', w: 1, d: 1, h: 1 }];
  const r = S3D.planFromImage({
    // un mur minuscule, un mur que le raccord des angles réduit à rien, un mur court
    walls: [mur(0, 0, 400, 0, 900), mur(0, 0, 5, 0), mur(700, 700, 708, 708), mur(900, 0, 900, 40, 0)],
    openings: [
      { kind: 'door', x: 200, y: 900, width_cm: 80 }, { kind: 'trappe', x: 200, y: 0, width_cm: 80 },
      { kind: 'door', x: 900, y: 20, width_cm: 80 }, { kind: 'window', x: 390, y: 0 },
    ],
  });
  assert.equal(r.no, 1);
  assert.equal(M.walls.find((w) => w.a.x < 5).t, 0.5);
  assert.equal(M.walls.find((w) => w.a.x > 8.5).t, 0.15, 'épaisseur illisible : 15 cm');
  assert.equal(M.openings[0].w, M.OPENINGS.window.w);
  assert.ok(M.openings[0].pos + M.openings[0].w / 2 <= 4);
  assert.deepEqual(M.state.custom.map((c) => c.id), ['u_a'], 'mes meubles sont gardés');
});

test('sans aucun mur, le plan ouvert reste en place', () => {
  M.state.name = 'Mon plan';
  for (const out of [{}, { walls: [] }, { walls: [mur(0, 0, 1, 1)] }]) assert.throws(() => S3D.planFromImage(out), /aucun mur/);
  assert.equal(M.state.name, 'Mon plan');
});
