// La PAX configurable : caissons, portes, intérieur, et réglages gardés avec le meuble.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { M, C, Lib, neuf, signaler, presque } = require('./outils.js');
const { meuble, cadre, pieces, reglage, dessinable } = require('./meubles.js');
const X = C.pax, PAX = 'ik_pax_armoire_200_201';

beforeEach(neuf);
const pax = (opt, w = 2, d = 0.6) => meuble(PAX, opt, { w, d, h: 2.01 });
const somme = (l) => l.reduce((a, b) => a + b, 0);

test('les caissons remplissent la largeur, le reste donne un caisson plus petit', () => {
  assert.deepEqual(X.caissons(2, 1), [1, 1]);
  assert.deepEqual(X.caissons(2, 0.5), [0.5, 0.5, 0.5, 0.5]);
  assert.deepEqual(X.caissons(2.5, 1), [1, 1, 0.5]);
  assert.deepEqual(X.caissons(0.4, 1), [0.4]);
  presque(X.caissons(2.1, 1)[0], 1.05); // un reste trop mince est réparti
  for (const w of [0.02, 0.5, 1.37, 3, 20]) for (const m of [0.5, 0.75, 1]) {
    presque(somme(X.caissons(w, m)), w);
    assert.ok(X.caissons(w, m).length <= 13);
  }
});

test('chaque sorte de porte, ouverte ou fermée, se construit et se dessine ; fermée, elle reste dans l’emprise', () => {
  for (const [portes] of reglage(PAX, 'portes').options) for (const ouvert of [false, true]) for (const module of [0.5, 0.75, 1]) for (const w of [0.02, 0.5, 1.5, 2.5]) {
    const f = pax({ portes, ouvert, module }, w), nom = [portes, ouvert, module, w].join(), b = dessinable(f, nom);
    if (w < 0.5) continue;
    const cote = ouvert ? 0.03 : 0.012; // la poignée d'une porte ouverte dépasse sur le côté
    assert.ok(b.max.x <= w / 2 + cote && b.min.x >= -w / 2 - cote && b.max.y <= 2.02 && b.min.z >= -0.302, nom + ' déborde');
    const avance = b.max.z - 0.3, battante = portes !== 'sans' && !portes.startsWith('coul');
    if (ouvert && battante) assert.ok(avance > 0.3, nom + ' : porte pas ouverte');
    else assert.ok(avance < 0.03, nom + ' dépasse devant de ' + avance);
  }
});

test('l’intérieur se voit sans porte, ouvert ou vitré, pas derrière une porte pleine', () => {
  const ferme = pieces(pax({ portes: 'battantes' }));
  for (const opt of [{ portes: 'sans' }, { portes: 'battantes', ouvert: true }, { portes: 'verre' }]) assert.ok(pieces(pax(opt)) > ferme + 10);
});

test('chaque contenu ajoute quelque chose au caisson, avec ou sans vêtements', () => {
  const n = (mot, garni) => pieces(pax({ portes: 'sans', garni, int: [mot, mot] }));
  for (const c of Object.keys(X.CONTENUS).filter((k) => k !== '-')) {
    const mot = '-' + c + '---';
    assert.ok(n(mot, false) > n('-----', false), X.CONTENUS[c]);
    if (c !== 't') assert.ok(n(mot, true) > n(mot, false), X.CONTENUS[c] + ' garni');
  }
  for (const [mot] of X.MODELES) assert.deepEqual(X.interieur([mot], 1), [mot]);
  assert.ok(Number.isFinite(cadre(pax({ portes: 'sans', int: ['pcngt'] }, 1, 0.35)).max.x), 'peu profond');
});

test('élargir l’armoire garde les caissons déjà réglés', () => {
  assert.deepEqual(X.interieur(['ttttt'], 3).slice(0, 1), ['ttttt']);
  assert.equal(X.interieur(['ttttt'], 3).length, 3);
});

test('des réglages abîmés laissent la place à ceux de départ', () => {
  const depart = C.opt(pax());
  for (const opt of [null, 'x', { portes: 'nimporte', module: 0, int: 'eeeee' }, { module: '1', int: [] }]) assert.deepEqual(C.opt(pax(opt)), depart);
  assert.ok(X.interieur(C.opt(pax({ int: ['eeeee', 'constructor', 12, 'zzzzz'] })).int, 4).every((m) => m.length === X.ZONES));
});

test('une PAX réglée le reste dans « Mes meubles », dans son fichier et dans un plan', () => {
  const opt = { portes: 'sans', module: 0.5, garni: false, int: ['ttttt', 'eeeee', 'p----', 'ccccc'] };
  const f = M.addFurniture(PAX, 1, 1);
  f.opt = opt;
  M.importJSON(M.exportJSON());
  assert.deepEqual(M.level.furniture[0].opt, opt);
  Lib.put({ id: 'u_pax', name: 'Ma PAX', base: PAX, w: 2, d: 0.6, h: 2.01, color: '#ffffff', color2: '#ffffff', opt });
  signaler('storage', { key: 'simu3d.biblio.v1' });
  assert.deepEqual(Lib.get('u_pax').opt, opt);
  assert.deepEqual(C.opt({ type: 'u_pax' }), { ouvert: false, ...opt });
  assert.equal(C.opt(pax()).portes, 'battantes', 'le modèle du catalogue ne change pas');
  const fichier = Lib.exportJSON(Lib.list());
  assert.deepEqual(Lib.importJSON(fichier), { added: 0, known: 1, saved: true });
  Lib.remove('u_pax');
  Lib.importJSON(fichier);
  assert.deepEqual(Lib.list()[0].opt, opt);
});

test('un KALLAX garde aussi le contenu de ses cases dans « Mes meubles »', () => {
  Lib.put({ id: 'u_kx', name: 'Mon KALLAX', base: 'kx_77x77', w: 0.77, d: 0.39, h: 0.77, color: '#ffffff', color2: '#ffffff', cells: ['door', 'intrus', 'box', '', 'door'] });
  assert.deepEqual(C.get('u_kx').cells, ['door', '', 'box', '']);
  const nu = { type: 'kx_77x77', w: 0.77, d: 0.39, h: 0.77 };
  assert.ok(pieces({ ...nu, type: 'u_kx' }) > pieces(nu));
});
