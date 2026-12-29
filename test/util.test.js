'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { U, presque } = require('./outils.js');

const carre = [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }];
const enL = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 4 }, { x: 0, y: 4 }];

test('nombres : bornes, grille, millimètre, identifiants', () => {
  assert.equal(U.clamp(5, 0, 3), 3);
  assert.equal(U.clamp(-1, 0, 3), 0);
  presque(U.snap(0.13, 0.05), 0.15, 'grille', 1e-9);
  assert.equal(U.snap(0.13, 0), 0.13);
  assert.equal(U.r3(1.23456), 1.235);
  assert.equal(new Set(Array.from({ length: 500 }, U.uid)).size, 500);
});

test('vecteurs et angles', () => {
  const a = { x: 3, y: 4 }, b = { x: 1, y: -2 };
  assert.deepEqual(U.add(a, b), { x: 4, y: 2 });
  assert.deepEqual(U.sub(a, b), { x: 2, y: 6 });
  assert.deepEqual(U.mul(b, 3), { x: 3, y: -6 });
  assert.equal(U.dot(a, b), -5);
  assert.equal(U.cross(a, b), -10);
  assert.equal(U.len(a), 5);
  assert.equal(U.dist({ x: 1, y: 1 }, { x: 4, y: 5 }), 5);
  assert.deepEqual(U.norm(a), { x: 0.6, y: 0.8 });
  assert.deepEqual(U.norm({ x: 0, y: 0 }), { x: 0, y: 0 });
  assert.deepEqual(U.perp({ x: 1, y: 2 }), { x: -2, y: 1 });
  assert.deepEqual(U.mid(a, b), { x: 2, y: 1 });
  const r = U.rot({ x: 1, y: 0 }, U.rad(90));
  presque(r.x, 0);
  presque(r.y, 1);
  presque(U.deg(Math.PI), 180);
  presque(U.angDiff(U.rad(350), U.rad(10)), U.rad(20), 'angles de part et d’autre de zéro');
  assert.equal(U.key({ x: 1.0004, y: 2 }), U.key({ x: 1, y: 2.0004 }));
});

test('projection sur un segment', () => {
  const a = { x: 0, y: 0 }, b = { x: 4, y: 0 };
  assert.deepEqual(U.projSeg({ x: 1, y: 2 }, a, b), { t: 0.25, tRaw: 0.25, pt: { x: 1, y: 0 }, d: 2 });
  const loin = U.projSeg({ x: 7, y: 4 }, a, b);
  assert.equal(loin.t, 1);
  assert.equal(loin.tRaw, 1.75);
  assert.equal(loin.d, 5);
});

test('intersections de droites et de segments', () => {
  const o = { x: 0, y: 0 }, x = { x: 1, y: 0 }, y = { x: 0, y: 1 };
  assert.deepEqual(U.lineInter(o, x, { x: 3, y: 5 }, y), { x: 3, y: 0, t: 3 });
  assert.equal(U.lineInter(o, x, { x: 0, y: 1 }, x), null, 'droites parallèles');
  const r = U.segInter({ x: 0, y: 1 }, { x: 4, y: 1 }, { x: 1, y: 0 }, { x: 1, y: 4 });
  assert.deepEqual(r, { t: 0.25, u: 0.25, pt: { x: 1, y: 1 } });
  assert.equal(U.segInter(o, x, { x: 0, y: 1 }, { x: 1, y: 1 }), null, 'segments parallèles');
  assert.equal(U.segInter(o, x, { x: 1, y: 0 }, { x: 1, y: 1 }), null, 'se touchent par un bout');
});

test('polygones : surface, contenu, centre, distance, cadre', () => {
  assert.equal(U.area(carre), 4);
  assert.equal(U.area([...carre].reverse()), -4);
  assert.equal(U.area(enL), 7);
  assert.equal(U.inPoly({ x: 1, y: 1 }, carre), true);
  assert.equal(U.inPoly({ x: 3, y: 1 }, carre), false);
  assert.equal(U.inPoly({ x: 3, y: 3 }, enL), false, 'dans le creux du L');
  assert.deepEqual(U.centroid(carre), { x: 1, y: 1 });
  assert.deepEqual(U.centroid([{ x: 0, y: 0 }, { x: 4, y: 0 }]), { x: 2, y: 0 }, 'polygone plat');
  assert.deepEqual(U.centroid([]), { x: 0, y: 0 });
  assert.equal(U.distToPoly({ x: 1, y: 0.5 }, carre), 0.5);
  assert.deepEqual(U.bbox(enL), { x0: 0, y0: 0, x1: 4, y1: 4, w: 4, h: 4 });
});

test('le nom d’une pièce se place dans la pièce, même en L ou autour d’un îlot', () => {
  assert.equal(U.inPoly(U.labelPoint(enL), enL), true);
  assert.deepEqual(U.labelPoint(carre), { x: 1, y: 1 });
  const trou = [{ x: 0.5, y: 0.5 }, { x: 1.5, y: 0.5 }, { x: 1.5, y: 1.5 }, { x: 0.5, y: 1.5 }];
  const p = U.labelPoint(carre, [trou]);
  assert.equal(U.inPoly(p, carre) && !U.inPoly(p, trou), true);
});

test('surface d’un polygone une fois d’autres retirés', () => {
  const p = (x0, y0, x1, y1) => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
  const pres = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' au lieu de ' + b);
  pres(U.aireSans(p(0, 0, 2, 2), []), 4);
  pres(U.aireSans(p(0, 0, 2, 2), [p(5, 5, 6, 6)]), 4);
  pres(U.aireSans(p(0, 0, 2, 2), [p(1, 1, 3, 3)]), 3);
  pres(U.aireSans(p(0, 0, 2, 2), [p(1, 1, 3, 3).reverse(), p(0, 1, 2, 3)]), 2);
  pres(U.aireSans(p(0, 0, 2, 2), [p(-1, -1, 3, 3)]), 0);
  // en L (7 m²), coupé par une bande qui traverse les deux branches
  pres(U.aireSans(enL, [p(-1, 0, 9, 0.5)]), 7 - U.aireSans(enL, [p(-1, 0.5, 9, 9)]));
  for (const forme of [carre, enL, [...enL].reverse()]) {
    const t = U.triangles(forme);
    pres(t.reduce((s, x) => s + Math.abs(U.area(x)), 0), Math.abs(U.area(forme)));
    pres(U.aireSans(forme, t), 0);
  }
});

test('cotes et surfaces à la française', () => {
  assert.equal(U.fmtM(3.394), '3,39 m');
  assert.equal(U.fmtArea(4), '4,00 m²');
  assert.equal(U.fmtArea(28.44), '28,4 m²');
  assert.equal(U.cm(1.2345), 123.5);
});

test('couleurs', () => {
  assert.deepEqual(U.hexToRgb('#0f8c78'), [15, 140, 120]);
  assert.deepEqual(U.hexToRgb('#fa0'), [255, 170, 0]);
  assert.deepEqual(U.hexToRgb(null), [136, 136, 136]);
  assert.deepEqual(U.hexToRgb('zzz'), [0, 0, 0]);
  assert.equal(U.rgbToHex(300, -5, 7.6), '#ff0008');
  assert.equal(U.mix('#000000', '#ffffff', 0.5), '#808080');
  assert.equal(U.shade('#808080', 1), '#ffffff');
  assert.equal(U.shade('#808080', -1), '#000000');
  presque(U.luma('#ffffff'), 1);
  assert.equal(U.luma('#000000'), 0);
});

// ---- page réduite à ce que U.el et U.download utilisent
class Noeud {
  constructor(tag) {
    Object.assign(this, { tagName: tag.toUpperCase(), nodeType: 1, style: {}, attrs: {}, enfants: [], ecoute: {} });
  }
  setAttribute(k, v) {
    this.attrs[k] = v;
  }
  addEventListener(k, f) {
    this.ecoute[k] = f;
  }
  append(n) {
    this.enfants.push(n);
  }
  appendChild(n) {
    this.enfants.push(n);
  }
  click() {
    this.clique = true;
  }
  remove() {
    this.retire = true;
  }
}
const page = (extra) => (globalThis.document = Object.assign({
  createElement: (t) => new Noeud(t),
  createTextNode: (t) => ({ nodeType: 3, texte: t }),
  body: new Noeud('body'),
  activeElement: null,
}, extra));

test('U.el construit un élément, et un texte n’est jamais lu comme du HTML', () => {
  page();
  const clic = () => {};
  const props = { class: 'mini', style: { color: 'red' }, onclick: clic, value: 3, title: 'Ici', disabled: true, hidden: false, lang: null };
  const e = U.el('button', props, '<b>gras</b>', [null, false, [new Noeud('i')]]);
  assert.equal(e.className, 'mini');
  assert.equal(e.style.color, 'red');
  assert.equal(e.ecoute.click, clic);
  assert.equal(e.value, 3);
  assert.deepEqual(e.attrs, { title: 'Ici', disabled: '' });
  assert.deepEqual(e.enfants.map((k) => k.texte || k.tagName), ['<b>gras</b>', 'I']);
  assert.equal(U.el('p', { html: '<b>x</b>' }).innerHTML, '<b>x</b>');
  assert.equal(U.el('hr').enfants.length, 0);
});

test('U.download enregistre un texte ou une image, puis nettoie', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const d = page(), rendus = [];
  t.mock.method(URL, 'createObjectURL', () => 'blob:essai');
  t.mock.method(URL, 'revokeObjectURL', (u) => rendus.push(u));
  U.download('plan.json', '{}', 'application/json');
  U.download('plan.png', 'data:image/png;base64,AA');
  U.download('brut.bin', 'x');
  const [a, b] = d.body.enfants;
  assert.equal(a.download, 'plan.json');
  assert.equal(a.href, 'blob:essai');
  assert.equal(b.href, 'data:image/png;base64,AA');
  assert.equal(a.clique && b.clique, true);
  t.mock.timers.tick(600);
  assert.deepEqual(rendus, ['blob:essai', 'blob:essai']);
  assert.equal(a.retire && b.retire, true);
});

test('un rectangle aux coins arrondis : quatre arcs et un chemin fermé', () => {
  const appels = [], ctx = new Proxy({}, { get: (o, nom) => (...a) => appels.push([nom, ...a]) });
  U.rectArrondi(ctx, 1, 2, 10, 6, 2);
  assert.deepEqual(appels, [['beginPath'], ['moveTo', 3, 2], ['arcTo', 11, 2, 11, 8, 2], ['arcTo', 11, 8, 1, 8, 2], ['arcTo', 1, 8, 1, 2, 2], ['arcTo', 1, 2, 11, 2, 2], ['closePath']]);
});

test('les raccourcis se taisent pendant une saisie', () => {
  page({ activeElement: new Noeud('input') });
  assert.equal(U.isTyping(), true);
  assert.equal(U.isTyping({ target: new Noeud('textarea') }), true);
  assert.equal(U.isTyping({ target: new Noeud('select') }), true);
  assert.equal(U.isTyping({ target: Object.assign(new Noeud('div'), { isContentEditable: true }) }), true);
  assert.equal(!!U.isTyping({ target: new Noeud('canvas') }), false);
  page();
  assert.equal(U.isTyping(), false);
});

test('contenu d’un polygone aux bords en biais', () => {
  const triangle = [{ x: 0, y: 0 }, { x: 4, y: 1 }, { x: 1, y: 3 }];
  for (const [x, y, dedans] of [[1.5, 1.5, true], [2.7, 1.7, true], [3, 2, false], [2, 0.4, false], [0.3, 1.2, false], [0.6, 1.2, true]]) {
    assert.equal(U.inPoly({ x, y }, triangle), dedans, x + ' ; ' + y);
  }
});
