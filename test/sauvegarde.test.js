// Tout dans un fichier, copies automatiques et recherche d'une nouvelle version.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { S3D, M, Lib, signaler, neuf } = require('./outils.js');
const copies = require('../lib/copies.js'), maj = require('../lib/mise-a-jour.js');
const Sv = S3D.Sauvegarde, Plans = S3D.Plans, G = S3D.Groupes;

const magasin = () => {
  const f = new Map(), p = new Map();
  return { lister: async () => [...f.values()], lire: async (id) => p.has(id) && { id, texte: p.get(id) }, ecrire: async (x, t) => void (f.set(x.id, x), t != null && p.set(x.id, t)), effacer: async (id) => void (f.delete(id), p.delete(id)) };
};
beforeEach(() => {
  neuf();
  signaler('storage', { key: 'maquetto.groupes.v1' });
});

test('avant l’application, rien ne se copie', async () => {
  await Sv.copier();
  assert.equal(Sv.etat, null);
});

test('un seul fichier reprend plans, meubles et groupes sur un autre ordinateur', async () => {
  await Plans.demarrer(magasin(), true);
  M.state.name = 'Chez moi';
  Lib.put({ id: 'u_coffre', name: 'Coffre', base: 'box', w: 1, d: 1, h: 1, color: '#ffffff' });
  G.ajouter('Deux coffres', [M.addFurniture('u_coffre', 0, 0), M.addFurniture('u_coffre', 2, 0)]);
  M.commit();
  const texte = await Sv.texte();
  assert.ok(texte.startsWith('{"app":"maquetto-plans"'));
  assert.deepEqual(await Sv.reprendre(texte), { meubles: 0, groupes: 0, ajoutes: 0, connus: 1, refuses: 0 });
  // ailleurs
  Lib.remove('u_coffre');
  G.retirer(G.list()[0].id);
  await Plans.supprimer(M.planId);
  assert.deepEqual(await Sv.reprendre(texte), { meubles: 1, groupes: 1, ajoutes: 1, connus: 0, refuses: 0 });
  assert.equal(M.state.name, 'Chez moi');
  // un fichier d'un seul plan passe aussi
  assert.deepEqual(await Sv.reprendre(M.exportJSON()), { meubles: 0, groupes: 0, ajoutes: 1, connus: 0, refuses: 0 });
});

test('la copie part au démarrage, puis au plus toutes les dix minutes, et seulement si quelque chose a changé', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1e12 });
  const ecrites = [];
  let actif = true, panne = false;
  await Sv.demarrer(async (texte) => {
    if (panne) throw new Error('disque plein');
    ecrites.push(texte);
    return { ok: true, dossier: 'D', date: 1 };
  }, () => actif);
  assert.equal(ecrites.length, 1);
  const attendre = async (ms) => {
    t.mock.timers.tick(ms);
    for (let i = 0; i < 200; i++) await Promise.resolve();
  };
  M.commit();
  await attendre(5 * 60e3);
  assert.equal(ecrites.length, 1);
  M.state.name = 'Changé';
  M.commit();
  await attendre(6 * 60e3);
  assert.equal(ecrites.length, 2);
  assert.match(ecrites[1], /Changé/);
  await Sv.copier();
  assert.equal(ecrites.length, 2, 'rien de neuf');
  M.state.name = 'Encore';
  M.commit();
  panne = true;
  await Sv.copier();
  assert.deepEqual(Sv.etat, { ok: false });
  panne = false;
  await Sv.copier();
  assert.equal(Sv.etat.ok, true);
  assert.equal(ecrites.length, 3);
  actif = false;
  M.state.name = 'Non';
  M.commit();
  await Sv.copier();
  assert.equal(ecrites.length, 3);
});

// ------------------------------------------------------------------ fichiers de copie
const TEXTE = '{"app":"maquetto-plans","version":1,"plans":[]}';
test('une copie par jour, écrite seulement si elle change', (t) => {
  const d = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'copies-')), 'Maquetto');
  t.after(() => fs.rmSync(path.dirname(d), { recursive: true, force: true }));
  const jour = (j, texte) => copies.ecrire(d, texte, new Date(2026, 0, j, 12));
  assert.deepEqual(jour(1, TEXTE), { ok: true, dossier: d, date: new Date(2026, 0, 1, 12).getTime() });
  assert.equal(jour(2, TEXTE).ok, true);
  assert.deepEqual(fs.readdirSync(d), ['Copie_2026-01-01.maquetto-plans.json']);
  jour(2, TEXTE + ' ');
  jour(2, TEXTE + '  ');
  assert.deepEqual(fs.readdirSync(d), ['Copie_2026-01-01.maquetto-plans.json', 'Copie_2026-01-02.maquetto-plans.json']);
  assert.equal(fs.readFileSync(path.join(d, 'Copie_2026-01-02.maquetto-plans.json'), 'utf8'), TEXTE + '  ');
  // les fichiers de l'utilisateur ne sont jamais touchés
  fs.writeFileSync(path.join(d, 'mon plan.json'), 'à moi');
  for (let j = 3; j < 20; j++) jour(j, TEXTE + j);
  const l = fs.readdirSync(d);
  assert.equal(l.length, 11);
  assert.ok(l.includes('mon plan.json') && l.includes('Copie_2026-01-19.maquetto-plans.json') && !l.includes('Copie_2026-01-09.maquetto-plans.json'));
  for (const t2 of ['autre chose', null]) assert.throws(() => copies.ecrire(d, t2));
  assert.equal(copies.ecrire(d, TEXTE + 'z').ok, true);
});

test('les anciennes copies : une par mois, sur un an', () => {
  const nom = (a, m, j) => 'Copie_' + a + '-' + String(m).padStart(2, '0') + '-' + String(j).padStart(2, '0') + '.maquetto-plans.json';
  const l = [];
  for (const a of [2024, 2025]) for (let m = 1; m <= 12; m++) for (const j of [3, 17]) l.push(nom(a, m, j));
  const g = copies.aGarder(l.concat('autre.json'));
  assert.ok(g.has(nom(2025, 12, 3)) && g.has(nom(2025, 1, 17)));
  assert.ok(!g.has(nom(2025, 1, 3)) && !g.has(nom(2024, 12, 17)) && !g.has('autre.json'));
  assert.equal(g.size, 10 + 7);
});

// ------------------------------------------------------------------ nouvelle version
test('comparer deux versions', () => {
  for (const [a, b, r] of [['v1.10.0', '1.9.0', true], ['1.9.0', '1.10.0', false], ['1.9.0', '1.9.0', false], ['2.0.0', '1.99.99', true], ['1.9.1', '1.9.0', true], ['x', '1.0.0', false], ['1.0.0', undefined, false]])
    assert.equal(maj.plusRecente(a, b), r, a + ' et ' + b);
});

test('chercher une nouvelle version', async () => {
  const repond = (tag, ok = true) => async (url) => {
    assert.equal(url, 'https://api.github.com/repos/Wicaonith/maquetto/releases/latest');
    return { ok, json: async () => ({ tag_name: tag, html_url: 'https://ailleurs.example/' }) };
  };
  const page = 'https://github.com/Wicaonith/maquetto/releases';
  assert.deepEqual(await maj.verifier(repond('v1.11.0'), '1.10.0', 'win32'), { version: '1.11.0', notes: page + '/tag/v1.11.0', fichier: page + '/latest/download/Maquetto.exe' });
  assert.match((await maj.verifier(repond('v1.11.0'), '1.10.0', 'darwin')).fichier, /Maquetto-mac\.zip$/);
  assert.equal((await maj.verifier(repond('v1.11.0'), '1.10.0', 'linux')).fichier, page + '/latest');
  for (const f of [repond('v1.10.0'), repond('"><script>'), repond('v9.0.0', false), async () => { throw new Error('hors ligne'); }]) assert.equal(await maj.verifier(f, '1.10.0', 'win32'), null);
});
