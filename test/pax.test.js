// La PAX configurable : caissons, portes, intérieur, et réglages gardés avec le meuble.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { M, C, Lib, neuf, signaler, presque } = require('./outils.js');
const T = globalThis.THREE, X = C.pax, PAX = 'ik_pax_armoire_200_201';

beforeEach(neuf);
const regle = (k) => C.get(PAX).params.find((p) => p.k === k);
const meuble = (opt, w = 2, d = 0.6, h = 2.01) => ({ type: PAX, w, d, h, opt });
const cadre = (f) => new T.Box3().setFromObject(C.build(f));
const pieces = (f) => {
  let n = 0;
  C.build(f).traverse((m) => (n += m.isMesh ? 1 : 0));
  return n;
};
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
  const vus = [], ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => vus.push(...a.filter((x) => typeof x === 'number'))), set: (o, k, v) => ((o[k] = v), true) });
  for (const [portes] of regle('portes').options) for (const ouvert of [false, true]) for (const module of [0.5, 0.75, 1]) for (const w of [0.02, 0.5, 1.5, 2.5]) {
    const f = meuble({ portes, ouvert, module }, w), b = cadre(f), nom = [portes, ouvert, module, w].join();
    assert.ok([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite), nom);
    C.draw2d(ctx, f, 0.01);
    assert.ok(vus.every(Number.isFinite), nom);
    if (w < 0.5) continue;
    const cote = ouvert ? 0.03 : 0.012; // la poignée d'une porte ouverte dépasse sur le côté
    assert.ok(b.max.x <= w / 2 + cote && b.min.x >= -w / 2 - cote && b.max.y <= 2.02 && b.min.z >= -0.302, nom + ' déborde');
    const avance = b.max.z - 0.3, battante = portes !== 'sans' && !portes.startsWith('coul');
    if (ouvert && battante) assert.ok(avance > 0.3, nom + ' : porte pas ouverte');
    else assert.ok(avance < 0.03, nom + ' dépasse devant de ' + avance);
  }
});

test('l’intérieur se voit sans porte, ouvert ou vitré, pas derrière une porte pleine', () => {
  const ferme = pieces(meuble({ portes: 'battantes' }));
  for (const opt of [{ portes: 'sans' }, { portes: 'battantes', ouvert: true }, { portes: 'verre' }]) assert.ok(pieces(meuble(opt)) > ferme + 10);
});

test('chaque contenu ajoute quelque chose au caisson, avec ou sans vêtements', () => {
  const n = (mot, garni) => pieces(meuble({ portes: 'sans', garni, int: [mot, mot] }));
  for (const c of Object.keys(X.CONTENUS).filter((k) => k !== '-')) {
    const mot = '-' + c + '---';
    assert.ok(n(mot, false) > n('-----', false), X.CONTENUS[c]);
    if (c !== 't') assert.ok(n(mot, true) > n(mot, false), X.CONTENUS[c] + ' garni');
  }
  for (const [mot] of X.MODELES) assert.deepEqual(X.interieur([mot], 1), [mot]);
  assert.ok(Number.isFinite(cadre(meuble({ portes: 'sans', int: ['pcngt'] }, 1, 0.35)).max.x), 'peu profond');
});

test('élargir l’armoire garde les caissons déjà réglés', () => {
  assert.deepEqual(X.interieur(['ttttt'], 3).slice(0, 1), ['ttttt']);
  assert.equal(X.interieur(['ttttt'], 3).length, 3);
});

test('des réglages abîmés laissent la place à ceux de départ', () => {
  const depart = C.opt(meuble());
  for (const opt of [null, 'x', { portes: 'nimporte', module: 0, int: 'eeeee' }, { module: '1', int: [] }]) assert.deepEqual(C.opt(meuble(opt)), depart);
  assert.ok(X.interieur(C.opt(meuble({ int: ['eeeee', 'constructor', 12, 'zzzzz'] })).int, 4).every((m) => m.length === X.ZONES));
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
  assert.equal(C.opt(meuble()).portes, 'battantes', 'le modèle du catalogue ne change pas');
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
