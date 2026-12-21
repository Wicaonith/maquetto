// Commodes, chevets et caissons réglables : tiroirs, portes, pose, façades.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { M, C, Lib, neuf } = require('./outils.js');
const T = globalThis.THREE;

beforeEach(neuf);
const tous = C.list().filter((d) => d.sym === 'commode'), LARGE = 'ik_malm_commode_6_tiroirs_large';
const regle = (k) => C.get('dresser').params.find((p) => p.k === k), valeurs = (k) => regle(k).options.map(([v]) => v);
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
const grille = (f) => C.get(f.type).grille(C.opt(f), f);

test('chaque commode a le nombre de tiroirs de son nom', () => {
  assert.ok(tous.length >= 45, tous.length + ' modèles');
  for (const d of tous) {
    const nom = d.name.match(/(\d+) tiroirs?\b/), l = grille(meuble(d.id));
    if (nom && d.id !== 'ik_hemnes_commode_6_tiroirs') assert.equal(l.length * l[0].length, +nom[1], d.name); // cette HEMNES est dessinée à cinq rangées
  }
  assert.deepEqual(grille(meuble('g_commode_tiroirs_et_portes')), ['tpp', 'ttt', 'tpp']);
});

test('au premier réglage, une commode garde sa place et sa taille', () => {
  for (const d of tous) {
    assert.equal(pieces(meuble(d.id, {})), pieces(meuble(d.id)), d.name);
    const b = cadre(meuble(d.id, { poignees: 'sans', dessus: 'rien' })), dit = d.name + ' : ' + [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z].map((x) => Math.round(x * 1000)).join();
    assert.ok(Math.abs(b.max.x - d.w / 2) < 0.012 && Math.abs(b.min.x + d.w / 2) < 0.012 && Math.abs(b.max.y - d.h) < 0.001 && Math.abs(b.min.y) < 0.01, dit);
    assert.ok(Math.abs(b.min.z + d.d / 2) < 0.012 && Math.abs(b.max.z - d.d / 2) < 0.012, dit);
  }
});

test('tous les réglages se construisent et se dessinent, même sur un meuble minuscule', () => {
  const vus = [], ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => vus.push(...a.filter((x) => typeof x === 'number'))), set: (o, k, v) => ((o[k] = v), true) });
  const essai = (opt) => {
    for (const taille of [{}, { w: 0.02, d: 0.02, h: 0.02 }]) {
      const f = meuble(LARGE, opt, taille), b = cadre(f);
      assert.ok([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite), JSON.stringify(f));
      C.draw2d(ctx, f, 0.01);
      assert.ok(vus.every(Number.isFinite), JSON.stringify(f));
      vus.length = 0;
    }
  };
  for (const pose of valeurs('pose')) for (const hauteurs of valeurs('hauteurs')) for (const ouvert of [false, true]) essai({ pose, hauteurs, ouvert, hp: 0.6 });
  for (const poignees of valeurs('poignees')) for (const dessus of valeurs('dessus')) essai({ poignees, dessus, int: ['dta', 'npp'] });
  for (const cfacade of valeurs('cfacade')) for (const cplateau of valeurs('cplateau')) essai({ cfacade, cplateau });
  for (const n of [1, 5, 12]) for (const ouvert of [false, true]) essai({ cols: n, rangs: n, int: ['p', 'ptptptptptpt'], ouvert });
});

test('les aménagements tout prêts ont une case par rangée et sont tous différents', () => {
  const X = regle('int').cases;
  assert.deepEqual(X.modeles(1), []);
  for (let z = 2; z <= 12; z++) {
    const l = X.modeles(z).map(([m]) => m);
    assert.equal(new Set(l).size, l.length);
    assert.ok(l.every((m) => m.length === z && [...m].every((c) => X.contenus[c])));
  }
});

test('ouverts, les tiroirs, les portes et les abattants avancent', () => {
  const avance = (mot) => cadre(meuble(LARGE, { ouvert: true, poignees: 'sans', int: [mot, mot] })).max.z - 0.24;
  assert.ok(avance('ttt') > 0.35 && avance('ttt') < 0.45);
  assert.ok(avance('ddd') > 0.35);
  assert.ok(avance('ppp') > 0.35);
  assert.ok(avance('aaa') > 0.1);
  assert.ok(avance('nnn') < 0.01);
});

test('la rangée du haut, ou les suivantes, changent de hauteur sans changer le meuble', () => {
  for (const hauteurs of valeurs('hauteurs')) for (const rangs of [1, 4]) {
    const b = cadre(meuble('dresser', { hauteurs, rangs }));
    assert.ok(Math.abs(b.max.y - 0.85) < 0.001 && Math.abs(b.min.y) < 0.001);
  }
});

test('suspendre une commode la lève du sol ; changer ses pieds ne la déplace pas', () => {
  const f = M.addFurniture('dresser', 1, 1), pose = regle('pose');
  pose.effet(f, 'mur', 'pieds');
  assert.equal(f.elev, 0.3);
  f.elev = 0.8;
  pose.effet(f, 'mur', 'mur');
  assert.equal(f.elev, 0.8);
  pose.effet(f, 'cadre', 'mur');
  assert.equal(f.elev, 0);
  f.elev = 0.2; // posée sur une estrade
  pose.effet(f, 'socle', 'cadre');
  assert.equal(f.elev, 0.2);
});

test('la deuxième couleur n’est proposée que si le meuble a des pieds', () => {
  const l = (opt) => C.couleurs({ type: 'dresser', opt }, C.get('dresser'));
  assert.deepEqual([l({}), l({ pose: 'sol' }), l({ pose: 'cadre' })], [['Corps', 'Pieds'], ['Corps'], ['Corps', 'Pieds']]);
});

test('colonnes et rangées se lisent et se changent, des réglages abîmés sont ignorés', () => {
  const [cols, rangs] = C.get(LARGE).params, f = meuble(LARGE);
  assert.deepEqual([cols.get(C.opt(f), f), rangs.get(C.opt(f), f), cols.set({}, 4), rangs.set({}, 5)], [2, 3, { cols: 4 }, { rangs: 5 }]);
  assert.deepEqual(C.opt(meuble('dresser', { pose: 'x', hp: 'haut', int: 'ttt', ouvert: 3 })).pose, 'pieds');
  assert.deepEqual(grille(meuble(LARGE, { int: ['txt', 'pp'] })), ['ttt', 'ppp']);
});

test('une commode réglée se garde dans « Mes meubles »', () => {
  const opt = { pose: 'fuseles', int: ['tpp', 'ttt'], cols: 2, rangs: 3, cfacade: 'vert' };
  Lib.put({ id: 'u_c', name: 'La mienne', base: 'dresser', w: 1.2, d: 0.45, h: 0.9, color: '#ffffff', color2: '#222222', opt });
  const fichier = Lib.exportJSON(Lib.list());
  Lib.remove('u_c');
  Lib.importJSON(fichier);
  assert.deepEqual(Lib.list()[0].opt, opt);
  const { w, d, h } = C.get('u_c');
  assert.equal(pieces({ type: 'u_c', w, d, h }), pieces({ type: 'dresser', w, d, h, opt }));
});
