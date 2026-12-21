// Canapés et fauteuils réglables : côtés, places, assise, ouverture, petits coussins.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { M, C, Lib, neuf } = require('./outils.js');
const T = globalThis.THREE;

beforeEach(neuf);
const tous = C.list().filter((d) => d.sym === 'canape');
const regle = (k, type) => C.get(type || 'sofa3').params.find((p) => p.k === k);
const calcule = (label) => C.get('sofa3').params.find((p) => p.label === label);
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
const mesures = (f) => C.get(f.type).mesures(C.opt(f), f);
const tient = (f, dit) => {
  const b = cadre(f), vu = dit + ' : ' + [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z].map((x) => Math.round(x * 1000)).join();
  assert.ok(Math.abs(b.min.x + f.w / 2) < 0.02 && Math.abs(b.max.x - f.w / 2) < 0.02 && Math.abs(b.min.y) < 0.01 && b.max.y <= f.h + 0.02 && b.max.y >= f.h - 0.06, vu);
  assert.ok(Math.abs(b.min.z + f.d / 2) < 0.03 && Math.abs(b.max.z - f.d / 2) < 0.03, vu);
};

test('au premier réglage, un canapé garde sa place et sa taille', () => {
  assert.ok(tous.length > 50, tous.length + ' modèles');
  for (const d of tous) {
    assert.equal(pieces(meuble(d.id, {})), pieces(meuble(d.id)), d.name);
    tient(meuble(d.id, { dossier: 'bloc' }), d.name);
  }
});

test('toutes les combinaisons de côtés tiennent dans les dimensions', () => {
  for (const [gauche] of regle('gauche').options) for (const [droite] of regle('droite').options) for (const [bras] of regle('bras').options)
    tient(meuble('sofaL', { gauche, droite, bras, pieds: 'hauts' }), [gauche, droite, bras].join());
});

test('tous les réglages se construisent et se dessinent, même sur un canapé minuscule', () => {
  const vus = [], ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => vus.push(...a.filter((x) => typeof x === 'number'))), set: (o, k, v) => ((o[k] = v), true) });
  const cotes = regle('gauche').options.map(([v]) => v);
  for (const [dossier] of regle('dossier').options) for (const [pieds] of regle('pieds').options) for (const [ouvert] of regle('ouvert').options) for (const gauche of cotes) for (const droite of cotes)
    for (const taille of [{ w: 3, d: 2.2 }, { w: 0.02, d: 0.02, h: 0.02 }]) {
      const f = meuble('sofa3', { dossier, pieds, ouvert, gauche, droite, deco: 10, plaid: true, ass: 0.4, places: 3 }, taille), b = cadre(f);
      assert.ok([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite), JSON.stringify(f));
      C.draw2d(ctx, f, 0.01);
      assert.ok(vus.every(Number.isFinite), JSON.stringify(f));
      vus.length = 0;
    }
});

test('le nombre de places et la hauteur d’assise se lisent et se changent', () => {
  const places = calcule('Places au milieu'), ass = calcule('Hauteur d’assise'), f = meuble('sofa3');
  assert.equal(places.get(C.opt(f), f), 3);
  assert.deepEqual([places.set({}, 4), ass.set({}, 45)], [{ places: 4 }, { ass: 0.45 }]);
  assert.equal(ass.get(C.opt(f), f), 41);
  assert.equal(mesures({ ...f, opt: { places: 5 } }).n, 5);
  assert.equal(mesures({ ...f, opt: { places: 1e9 } }).n, 8);
  assert.equal(mesures(meuble('armchair')).n, 1);
  assert.equal(mesures(meuble('sofa2')).n, 2);
});

test('un côté profond allonge le canapé, l’enlever le raccourcit', () => {
  const f = M.addFurniture('sofa3', 1, 1), choisir = (k, v) => {
    f.opt = { ...f.opt, [k]: v };
    regle(k).effet(f, v);
  };
  choisir('droite', 'sans');
  assert.equal(f.d, 0.95);
  choisir('droite', 'mer');
  assert.equal(f.d, 1.6);
  f.d = 2.1;
  choisir('gauche', 'ang');
  assert.equal(f.d, 2.1);
  choisir('droite', 'acc');
  assert.equal(f.d, 2.1);
  choisir('gauche', 'acc');
  assert.equal(f.d, 0.95);
});

test('ouvert, il avance dans la pièce ; en L, le couchage remplit le creux', () => {
  assert.ok(cadre(meuble('sofa3', { ouvert: 'lit' })).max.z > 0.95 / 2 + 0.5);
  assert.ok(Math.abs(cadre(meuble('sofa3', { ouvert: 'relax' })).max.z - 0.925) < 0.02);
  assert.ok(cadre(meuble('sofaL', { ouvert: 'lit' })).max.z < 1.65 / 2 + 0.03);
});

test('on clique au travers du creux, sauf si le lit le remplit', () => {
  const creux = (type, opt, x, y) => C.get(type).creux(meuble(type, opt), x, y, C.get(type));
  assert.equal(creux('sofaL', undefined, -0.8, 0.5), true);
  assert.equal(creux('sofaL', undefined, 1, 0.5), false);
  assert.equal(creux('sofaLg', undefined, 0.8, 0.5), true);
  assert.equal(creux('sofaLg', undefined, -1, 0.5), false);
  assert.equal(creux('sofaL', { ouvert: 'lit' }, -0.8, 0.5), false);
  assert.equal(creux('sofaL', undefined, -0.8, -0.5), false);
  assert.equal(creux('sofa3', undefined, 0, 0.4), false);
});

test('petits coussins et plaid s’ajoutent, dans la limite du canapé', () => {
  const n = (opt, type) => pieces(meuble(type || 'sofa3', { bras: 'larges', ...opt }));
  assert.equal(n({ deco: 3 }) - n(), 3);
  assert.equal(n({ deco: 1e6 }, 'armchair') - n({}, 'armchair'), 2);
  for (const cotes of [{}, { droite: 'sans' }, { droite: 'mer', gauche: 'sans' }, { droite: 'sans', gauche: 'sans' }, { droite: 'sans', gauche: 'mer' }]) assert.ok(n({ ...cotes, plaid: true }) > n(cotes), JSON.stringify(cotes));
});

test('des réglages abîmés sont ignorés, et un canapé réglé se garde dans « Mes meubles »', () => {
  assert.deepEqual(C.opt(meuble('sofa3', { gauche: 'x', deco: 'dix', prof: NaN, places: null })), C.opt(meuble('sofa3')));
  const opt = { gauche: 'ang', places: 2, deco: 2, ton: 'vert' };
  Lib.put({ id: 'u_s', name: 'Le mien', base: 'sofa3', w: 2.6, d: 2, h: 0.8, color: '#ffffff', color2: '#222222', opt });
  const fichier = Lib.exportJSON(Lib.list());
  Lib.remove('u_s');
  Lib.importJSON(fichier);
  assert.deepEqual(Lib.list()[0].opt, opt);
  const { w, d, h } = C.get('u_s');
  assert.equal(pieces({ type: 'u_s', w, d, h }), pieces({ type: 'sofa3', w, d, h, opt }));
});
