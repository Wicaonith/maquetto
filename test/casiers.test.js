// Bibliothèques, meubles TV et rangements bas réglables : grille, cases, portes, pose.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { M, C, Lib, neuf } = require('./outils.js');
const T = globalThis.THREE, BILLY = 'ik_billy_bibliotheque_80_202', TV = 'ik_besta_banc_tv_180';

beforeEach(neuf);
const tous = C.list().filter((d) => d.sym === 'casier');
const regle = (id, k) => C.get(id).params.find((p) => p.k === k);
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
const mots = (f) => {
  const q = C.opt(f), X = regle(f.type, 'int').cases;
  return X.mots(q, X.largeurs(q, f).length, X.zones(q, f));
};
const calcule = (type, label) => C.get(type).params.find((p) => p.label === label);

test('sans réglage, le meuble garde son dessin d’origine ; au premier réglage, il garde ses cases et sa place', () => {
  assert.ok(tous.length > 60, tous.length + ' modèles réglables');
  for (const d of tous) {
    const nu = meuble(d.id), regles = meuble(d.id, { ouvert: false, poignees: C.opt(nu).poignees === 'barre' ? 'bouton' : 'barre' });
    assert.equal(pieces(meuble(d.id, {})), pieces(nu), d.name);
    assert.deepEqual(mots(regles), mots(nu), d.name);
    const b = cadre(regles), dit = d.name + ' : ' + [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z].map((x) => Math.round(x * 1000)).join();
    assert.ok(Math.abs(b.max.x - d.w / 2) < 0.01 && Math.abs(b.min.x + d.w / 2) < 0.01 && Math.abs(b.max.y - d.h) < 0.01 && Math.abs(b.min.y) < 0.01, dit);
    assert.ok(b.min.z >= -d.d / 2 - 0.001 && b.max.z <= d.d / 2 + 0.03 && b.max.z >= d.d / 2 - 0.01, dit);
  }
});

test('toutes les poses, tailles et contenus se construisent et se dessinent', () => {
  const vus = [], ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => vus.push(...a.filter((x) => typeof x === 'number'))), set: (o, k, v) => ((o[k] = v), true) });
  const lettres = Object.keys(regle(BILLY, 'int').cases.contenus);
  for (const [pose] of regle(BILLY, 'pose').options) for (const [poignees] of regle(BILLY, 'poignees').options) for (const ouvert of [false, true]) for (const sur of [0, 0.35])
    for (const taille of [{}, { w: 0.02, d: 0.02, h: 0.02 }, { w: 3, h: 2.6 }]) {
      const f = meuble(BILLY, { pose, poignees, ouvert, sur, cols: 2, rangs: lettres.length, int: [lettres.join(''), lettres.reverse().join('')] }, taille), b = cadre(f);
      assert.ok([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite), JSON.stringify(f));
      C.draw2d(ctx, f, 0.01);
      assert.ok(vus.every(Number.isFinite), JSON.stringify(f));
    }
});

test('chaque contenu ajoute quelque chose à la case', () => {
  const n = (mot) => pieces(meuble(TV, { cols: 1, rangs: 1, int: [mot], poignees: 'barre' }, { h: 0.45 }));
  for (const c of Object.keys(regle(TV, 'int').cases.contenus).filter((k) => k !== '-')) assert.ok(n(c) > n('-'), c);
});

test('des grandes portes l’une sous l’autre n’en font qu’une ; les petites restent séparées', () => {
  const n = (mot) => pieces(meuble(BILLY, { cols: 1, rangs: 4, int: [mot], poignees: 'bouton' }, { w: 0.5 })) - pieces(meuble(BILLY, { cols: 1, rangs: 4, int: ['----'], poignees: 'bouton' }, { w: 0.5 }));
  assert.equal(n('gggg'), 2, 'une porte et son bouton');
  assert.equal(n('pppp'), 8);
  assert.equal(n('gg-g'), 4);
});

test('changer le nombre de rangées garde le bas du meuble ; les colonnes suivent la largeur', () => {
  const f = meuble(BILLY, { rangs: 5, int: ['lllgg'] });
  assert.deepEqual(mots(f), ['lllgg']);
  f.opt.rangs = 7;
  assert.deepEqual(mots(f), ['lllllgg']);
  f.opt.rangs = 3;
  assert.deepEqual(mots(f), ['lgg']);
  assert.equal(mots({ ...f, w: 2.4 }).length, 3);
  const cols = calcule(BILLY, 'Colonnes'), rangs = calcule(BILLY, 'Cases en hauteur');
  assert.equal(cols.get(C.opt(f), { ...f, w: 1.6 }), 2);
  assert.deepEqual([cols.set({}, 4), rangs.set({}, 6)], [{ cols: 4 }, { rangs: 6 }]);
  assert.equal(rangs.get(C.opt(meuble(BILLY)), f), 6);
  for (const cols of [-3, 0, 1e9]) assert.ok(mots(meuble(BILLY, { cols })).length <= 12);
});

test('les aménagements proposés ont la bonne longueur et ne se répètent pas', () => {
  const X = regle(BILLY, 'int').cases;
  assert.deepEqual(X.modeles(1), []);
  for (let z = 2; z <= 12; z++) {
    const l = X.modeles(z).map(([m]) => m);
    assert.equal(new Set(l).size, l.length);
    assert.ok(l.every((m) => m.length === z), 'pour ' + z);
  }
});

test('suspendre un meuble le lève du sol, le reposer l’y ramène', () => {
  const f = M.addFurniture(TV, 1, 1), { effet } = regle(TV, 'pose');
  effet(f, 'mur');
  assert.equal(f.elev, 0.3);
  f.elev = 0.8;
  effet(f, 'mur');
  assert.equal(f.elev, 0.8);
  effet(f, 'pieds');
  assert.equal(f.elev, 0);
});

test('la couleur des façades suit celle du corps, sauf si on en choisit une autre', () => {
  const teintes = (opt) => {
    const l = new Set();
    C.build({ ...meuble(TV, opt), color: '#224466', color2: '#cc0000' }).traverse((m) => m.isMesh && l.add(m.material.color.getHexString()));
    return l;
  };
  assert.ok(!teintes({ poignees: 'bouton' }).has('cc0000'));
  assert.ok(teintes({ duo: true }).has('cc0000'));
  assert.deepEqual([{}, { duo: true }].map((opt) => C.couleurs({ type: TV, opt }, C.get(TV)).length), [1, 2]);
  assert.deepEqual(C.couleurs({ type: 'tvstand' }, C.get('tvstand')), ['Corps & façades', 'Pieds']);
});

test('des cases abîmées sont vidées, et une bibliothèque réglée le reste dans « Mes meubles »', () => {
  assert.deepEqual(C.opt(meuble(BILLY, { int: ['zz', 3, '', 'll', 'constructor'] })).int, ['-', '-', '-', 'll', '-']);
  for (const int of ['ll', [], {}]) assert.equal(C.opt(meuble(BILLY, { int })).int, null);
  const opt = { cols: 2, rangs: 5, pose: 'socle', int: ['lllgg', 'hhhgg'] };
  Lib.put({ id: 'u_b', name: 'La mienne', base: BILLY, w: 1.6, d: 0.3, h: 2.02, color: '#ffffff', color2: '#ffffff', opt });
  const fichier = Lib.exportJSON(Lib.list());
  Lib.remove('u_b');
  Lib.importJSON(fichier);
  assert.deepEqual(Lib.list()[0].opt, opt);
  const { w, d, h } = C.get('u_b');
  assert.equal(pieces({ type: 'u_b', w, d, h }), pieces({ type: BILLY, w, d, h, opt }));
});
