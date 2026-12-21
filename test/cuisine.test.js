// Cuisine réglable : droite, en L ou en U, composée élément par élément.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { M, C, Lib, neuf } = require('./outils.js');
const T = globalThis.THREE, DROITE = 'g_cuisine_droite_300', EN_U = 'g_cuisine_en_u_320_240';

beforeEach(neuf);
const toutes = C.list().filter((d) => d.sym === 'cuisine');
const regle = (k) => C.get(DROITE).params.find((p) => p.k === k), X = regle('int').cases;
const meuble = (type, opt, plus) => {
  const { w, d, h } = C.get(type);
  return { type, w, d, h, opt, ...plus };
};
const cadre = (f) => new T.Box3().setFromObject(C.build(f));
const pieces = (f) => {
  let n = 0;
  C.build(f).traverse((m) => (n += m.isMesh ? 1 : 0));
  return n;
};
const larg = (f, k) => {
  const p = C.get(f.type).params.find((x) => x.k === (k || 'int')).cases;
  return p.largeurs(C.opt(f), f).map((l) => Math.round(l * 1000) / 10);
};
const presque = (a, b, dit) => assert.ok(Math.abs(a - b) < 0.012, dit + ' : ' + a + ' au lieu de ' + b);

test('chaque cuisine du catalogue remplit exactement sa place', () => {
  assert.equal(toutes.length, 6);
  for (const d of toutes) {
    const b = cadre(meuble(d.id));
    presque(b.min.x, -d.w / 2, d.name + ' gauche');
    presque(b.max.x, d.w / 2, d.name + ' droite');
    presque(b.min.z, -d.d / 2, d.name + ' fond');
    presque(b.min.y, 0, d.name + ' bas');
    assert.ok(b.max.z <= d.d / 2 + 0.03 && b.max.z >= d.d / 2 - 0.03, d.name + ' avant : ' + b.max.z);
    if (d.h > 1) presque(b.max.y, d.h, d.name + ' haut');
  }
});

test('les éléments automatiques se partagent la place, les autres gardent leur largeur', () => {
  assert.deepEqual(larg(meuble(DROITE)), [60, 80, 60, 60, 40]);
  assert.deepEqual(larg(meuble(DROITE, undefined, { w: 3.6 })), [60, 80, 60, 60, 100]);
  assert.deepEqual(larg(meuble(DROITE, { nb: 2, int: ['p-p0', 'p-p0'] })), [150, 150]);
  // trop d'éléments : tout rétrécit pour tenir
  const l = larg(meuble(DROITE, undefined, { w: 1.5 }));
  assert.ok(Math.abs(l.reduce((a, b) => a + b) - 150) < 0.5, l.join());
  const avis = (w) => X.avis(C.opt(meuble(DROITE)), meuble(DROITE, undefined, { w }));
  assert.match(avis(1.5), /ne tiennent pas/);
  assert.doesNotMatch(avis(3), /ne tiennent pas/);
  // un retour occupe l'angle : il reste moins de place au fond
  assert.equal(larg(meuble(EN_U)).reduce((a, b) => a + b), 196);
  assert.equal(larg(meuble(EN_U), 'gau').reduce((a, b) => a + b), 178);
});

test('la place perdue est fermée par un panneau', () => {
  const f = (int) => meuble(DROITE, { nb: 1, int, cred: 'sans' });
  presque(cadre(f(['--p60'])).max.x, 1.5, 'bout du meuble');
  // le panneau : un socle, un corps et une façade, sans poignée
  assert.equal(pieces(f(['--p60'])) - pieces({ ...f(['--p60']), w: 0.6 }), 3);
});

test('toutes les formes et tous les contenus se construisent et se dessinent', () => {
  const vus = [], ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => vus.push(...a.filter((x) => typeof x === 'number'))), set: (o, k, v) => ((o[k] = v), true) });
  const [hauts, plans, bas] = X.contenus.map(Object.keys);
  const mots = bas.map((b, i) => hauts[i % hauts.length] + plans[i % plans.length] + b + [0, 60, 15][i % 3]);
  for (const [forme] of regle('forme').options) for (const [poignees] of regle('poignees').options) for (const [cred] of regle('cred').options) for (const [teinte] of regle('teinte').options)
    for (const taille of [{ w: 5, d: 3 }, { w: 0.02, d: 0.02, h: 0.02 }, { w: 3, d: 2, h: 0.9 }]) {
      const f = meuble(DROITE, { forme, poignees, cred, teinte, nb: 12, ng: 12, nd: 12, int: mots, gau: [...mots].reverse(), dro: mots }, taille), b = cadre(f);
      assert.ok([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite), JSON.stringify(f));
      C.draw2d(ctx, f, 0.01);
      assert.ok(vus.every(Number.isFinite), JSON.stringify(f));
      vus.length = 0;
    }
});

test('chaque choix se voit, et les aménagements proposés existent', () => {
  const n = (mot) => pieces(meuble(DROITE, { nb: 1, int: [mot + '60'] }));
  X.contenus.forEach((choix, z) => {
    for (const c of Object.keys(choix).filter((k) => k !== '-')) {
      const mot = ['-', '-', '-'];
      mot[z] = c;
      // une colonne remplace le plan de travail et sa crédence
      assert.ok(n(mot.join('')) !== n('---'), c + ' en ' + z);
    }
  });
  for (const [mot] of X.modeles(3)) assert.deepEqual(C.opt(meuble(DROITE, { int: [mot + '0'] })).int, [mot + '0']);
  // une colonne ne porte ni meuble haut ni évier
  assert.equal(n('peC'), n('--C'));
});

test('changer de forme donne une profondeur au retour, et la reprend', () => {
  const f = M.addFurniture(DROITE, 1, 1), { effet } = regle('forme');
  effet(f, 'G');
  assert.equal(f.d, 1.8);
  f.d = 2.5;
  effet(f, 'U');
  assert.equal(f.d, 2.5);
  effet(f, 'I');
  assert.equal(f.d, 0.62);
});

test('on clique au travers du creux d’un L ou d’un U, pas au travers des meubles', () => {
  const d = C.get(EN_U), creux = (forme, x, y) => d.creux(meuble(EN_U, { forme }), x, y, d);
  assert.deepEqual(['I', 'G', 'D', 'U'].map((x) => creux(x, 0, 0.5)), [false, true, true, true]);
  assert.deepEqual(['G', 'D', 'U'].map((x) => creux(x, -1.4, 0.5)), [false, true, false]);
  assert.deepEqual(['G', 'D', 'U'].map((x) => creux(x, 1.4, 0.5)), [true, false, false]);
  assert.equal(creux('U', 0, -1), false);
});

test('des éléments abîmés deviennent des placards ; une cuisine réglée se garde dans « Mes meubles »', () => {
  assert.deepEqual(C.opt(meuble(DROITE, { int: ['zzz60', 4, 'p-p', 'hqf60', 'p-p-5'] })).int, ['p-p0', 'p-p0', 'p-p0', 'hqf60', 'p-p0']);
  for (const nb of [-4, 0, 1e9]) assert.ok(larg(meuble(DROITE, { nb })).length <= 12);
  const opt = { forme: 'G', nb: 2, ng: 1, int: ['pep80', '--R60'], gau: ['hqf60'] };
  Lib.put({ id: 'u_c', name: 'La mienne', base: DROITE, w: 2.4, d: 1.8, h: 2.15, color: '#ffffff', color2: '#222222', opt });
  const fichier = Lib.exportJSON(Lib.list());
  Lib.remove('u_c');
  Lib.importJSON(fichier);
  assert.deepEqual(Lib.list()[0].opt, opt);
  const { w, d, h } = C.get('u_c');
  assert.equal(pieces({ type: 'u_c', w, d, h }), pieces({ type: DROITE, w, d, h, opt }));
});
