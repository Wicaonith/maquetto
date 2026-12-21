// La bibliothèque « Mes meubles », commune à tous les plans, et son fichier d'échange.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { M, C, Lib, stockage, signaler, neuf } = require('./outils.js');

beforeEach(neuf);
const CLE = 'simu3d.biblio.v1';
const buffet = { id: 'u_buffet', name: 'Buffet', base: 'box', w: 1.42, d: 0.4, h: 0.9, elev: 0, color: '#aabbcc', color2: '#112233' };
const lampe = { ...buffet, id: 'u_lampe', name: 'Lampe', base: 'floorlamp' };
const relire = () => signaler('storage', { key: CLE });
const noms = () => Lib.list().map((c) => c.name);

test('un meuble gardé survit à la fermeture et à l’ouverture d’un autre plan', () => {
  assert.equal(Lib.put(buffet), true);
  M.load(M.blank());
  relire();
  assert.deepEqual(Lib.get('u_buffet'), { ...buffet });
  assert.deepEqual(C.customs().map((d) => d.name), ['Buffet']);
  Lib.put({ ...buffet, name: 'Buffet bas' });
  assert.deepEqual(noms(), ['Buffet bas']);
  assert.equal(Lib.remove('u_buffet'), true);
  relire();
  assert.deepEqual(noms(), []);
  assert.equal(Lib.get('u_buffet'), null);
});

test('poser un meuble de la bibliothèque le copie dans le plan, une seule fois', () => {
  Lib.put(buffet);
  M.addFurniture('u_buffet', 1, 1);
  const f = M.addFurniture('u_buffet', 2, 1);
  assert.equal(f.w, 1.42);
  assert.deepEqual(M.state.custom.map((c) => c.id), ['u_buffet']);
  assert.deepEqual(C.customs().map((d) => d.id), ['u_buffet'], 'pas en double dans le catalogue');
});

test('les meubles d’un plan reçu ne sont pas dans ma bibliothèque', () => {
  M.state.custom = [buffet, lampe, { ...buffet, id: 'u_gaine' }];
  Lib.put(buffet);
  assert.deepEqual(Lib.missing().map((c) => c.id), ['u_lampe']);
  assert.equal(Lib.isStruct('u_gaine'), true);
  M.state.custom = undefined;
  assert.deepEqual(Lib.missing(), []);
});

test('au tout premier lancement, elle reprend les meubles du plan, et plus jamais ensuite', () => {
  M.state.custom = [buffet];
  Lib.adopt();
  assert.deepEqual(noms(), ['Buffet']);
  Lib.remove('u_buffet');
  relire();
  Lib.adopt();
  assert.deepEqual(noms(), [], 'un meuble supprimé ne revient pas');
});

test('un changement fait dans un autre onglet se voit ici', () => {
  let vu = 0;
  M.on('change', () => vu++);
  stockage.setItem(CLE, JSON.stringify([lampe]));
  signaler('storage', { key: 'autre' });
  assert.equal(vu, 0);
  relire();
  assert.equal(vu, 1);
  assert.deepEqual(noms(), ['Lampe']);
});

test('un stockage bloqué ou illisible se dit, sans rien casser', () => {
  stockage.refuse = () => true;
  assert.equal(Lib.put(buffet), false);
  assert.deepEqual(noms(), ['Buffet'], 'le meuble reste utilisable en mémoire');
  stockage.refuse = () => false;
  stockage.setItem(CLE, '{coupé');
  relire();
  assert.deepEqual(noms(), ['Buffet']);
  stockage.setItem(CLE, '{"pas":"une liste"}');
  relire();
  assert.deepEqual(noms(), []);
});

test('exporter puis importer ailleurs, sans doublon la seconde fois', () => {
  const texte = Lib.exportJSON([buffet, lampe]);
  assert.deepEqual(Lib.importJSON(texte), { added: 2, known: 0, saved: true });
  assert.deepEqual(Lib.importJSON(texte), { added: 0, known: 2, saved: true });
  assert.deepEqual(Lib.list(), [buffet, lampe]);
});

test('importer les meubles d’un plan, sans ses éléments de structure', () => {
  const st = M.blank();
  st.custom = [lampe, { ...buffet, id: 'u_gaine', name: 'Conduit' }];
  assert.equal(Lib.importJSON(JSON.stringify({ app: 'simu3d', state: st })).added, 1);
  assert.deepEqual(noms(), ['Lampe']);
  st.custom = undefined;
  assert.equal(Lib.importJSON(JSON.stringify(st)).added, 0);
});

test('un import n’écrase jamais un meuble différent qui porte le même identifiant', () => {
  Lib.put(buffet);
  Lib.importJSON(Lib.exportJSON([{ ...buffet, name: 'Buffet de maman' }]));
  assert.deepEqual(noms(), ['Buffet', 'Buffet de maman']);
  assert.equal(new Set(Lib.list().map((c) => c.id)).size, 2);
  M.state.custom = [lampe];
  Lib.importJSON(Lib.exportJSON([{ ...lampe, w: 3 }]));
  assert.notEqual(Lib.list()[2].id, 'u_lampe', 'ni un meuble du plan en cours');
});

test('un fichier étranger est refusé, un fichier trafiqué est assaini', () => {
  for (const t of ['null', '{}', '{"app":"simu3d-meubles"}', '{coupé']) assert.throws(() => Lib.importJSON(t));
  const sale = { id: '../x', name: 'n'.repeat(500), base: 'inconnu', w: 'abc', d: null, h: 1e9, elev: -4, color: 'url(x)', color2: 5 };
  assert.equal(Lib.importJSON(JSON.stringify({ app: 'simu3d-meubles', items: [sale, null, 5, {}] })).added, 2);
  const c = Lib.list()[0], box = C.get('box');
  assert.match(c.id, /^u_[a-z0-9]+$/);
  assert.equal(c.name.length, 80);
  assert.deepEqual([c.base, c.w, c.d, c.h, c.elev, c.color], ['box', box.w, box.d, 10, 0, box.c1]);
});
