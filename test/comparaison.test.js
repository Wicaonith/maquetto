// Comparer deux plans sans ouvrir le second.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { S3D, M, neuf, rectangle, presque } = require('./outils.js');
const { comparer } = S3D.Comparaison;

beforeEach(neuf);
const poser = (type, x, y, o) => Object.assign(M.addFurniture(type, x, y), { x, y, rot: 0 }, o);
const photo = () => {
  M.commit();
  return M.lirePlan(M.exportJSON());
};
// le même plan, avec d'autres identifiants : comme deux fichiers faits séparément
const etranger = (plan) => {
  let n = 0;
  const neufs = new Map(), id = (x) => neufs.get(x) || neufs.set(x, 'x' + n++).get(x), s = JSON.parse(JSON.stringify(plan.state));
  for (const lv of s.levels) {
    lv.id = id(lv.id);
    for (const l of [lv.walls, lv.openings, lv.furniture]) for (const o of l) o.id = id(o.id);
    for (const o of lv.openings) o.wall = id(o.wall);
  }
  return M.lirePlan(JSON.stringify({ state: s }));
};
const dire = (r) => r.map((n) => n.ecarts.map((e) => [e.genre, e.nom, e.detail]));

test('lire un plan ne touche pas à celui qui est ouvert', () => {
  rectangle(4, 4);
  M.state.name = 'Ouvert';
  const autre = photo();
  autre.state.name = 'Autre';
  M.select({ kind: 'wall', id: M.walls[0].id });
  assert.equal(autre.derives[0].rooms.length, 1);
  presque(M.avecPlan(autre, () => M.totalArea()), 3.8 * 3.8);
  assert.deepEqual([M.avecPlan(autre, () => [M.state.name, M.sel]), M.state.name, M.sel.kind], [['Autre', null], 'Ouvert', 'wall']);
  // une erreur en route remet aussi tout en place
  assert.throws(() => M.avecPlan(autre, () => {
    throw new Error('raté');
  }));
  assert.equal(M.state.name, 'Ouvert');
  assert.throws(() => M.lirePlan('{}'));
  assert.equal(M.state.name, 'Ouvert');
});

test('deux plans identiques, même faits séparément', () => {
  rectangle(4, 4);
  poser('chair', 1, 1);
  M.addOpeningAt({ x: 2, y: 0 }, 'door');
  const a = photo();
  assert.deepEqual(dire(comparer(a, photo())), [[]]);
  assert.deepEqual(dire(comparer(a, etranger(a))), [[]]);
});

test('meubles ajoutés, retirés, déplacés, changés', () => {
  const chaise = poser('chair', 1, 1), table = poser('table4', 3, 3), pouf = poser('sofa3', 6, 6), a = photo();
  chaise.x = 1.45;
  Object.assign(table, { rot: 90, w: 2, color: '#000000' });
  M.level.furniture.splice(M.level.furniture.indexOf(pouf), 1);
  poser('fridge', 9, 9, { name: 'Le vieux frigo' });
  const b = photo(), voulu = [
    ['retire', 'Canapé 3 places', ''], ['ajoute', 'Le vieux frigo', ''],
    ['deplace', 'Chaise', '45 cm'], ['change', 'Table à manger', 'tourné, 160 × 90 × 75 → 200 × 90 × 75 cm, couleur'],
  ];
  assert.deepEqual(dire(comparer(a, b)), [voulu]);
  const r = comparer(a, etranger(b))[0].ecarts;
  assert.deepEqual(r.map((e) => e.genre).sort(), ['ajoute', 'change', 'deplace', 'retire']);
  const dep = r.find((e) => e.genre === 'deplace');
  assert.deepEqual([dep.a.x, dep.b.x], [1, 1.45]);
  assert.equal(r.find((e) => e.genre === 'retire').b, null);
});
test('hauteur, réglages et cases d’un meuble', () => {
  const lampe = poser('painting', 1, 1, { elev: 1 }), casier = poser('shelves', 3, 3), a = photo();
  lampe.elev = 1.3;
  casier.opt = { rangs: 5 };
  const b = photo();
  assert.deepEqual(dire(comparer(a, b)), [[['deplace', 'Tableau', '30 cm plus haut'], ['change', 'Étagère ouverte', 'réglages']]]);
  assert.equal(comparer(b, a)[0].ecarts[0].detail, '30 cm plus bas');
});
test('des chaises semblables gardent chacune la plus proche', () => {
  poser('chair', 1, 1);
  const c = poser('chair', 2, 1), a = photo();
  c.x = 2.2;
  const r = comparer(a, etranger(photo()));
  assert.deepEqual(dire(r), [[['deplace', 'Chaise', '20 cm']]]);
});
test('loin l’un de l’autre, deux blocs de tailles différentes sont deux objets', () => {
  poser('box', 1, 1, { w: 0.2, d: 0.4, h: 0.5 });
  const a = photo();
  M.level.furniture = [];
  poser('box', 5, 5, { w: 0.4, d: 0.5, h: 0.1 });
  assert.deepEqual(dire(comparer(a, photo()))[0].map((x) => x[0]), ['retire', 'ajoute']);
});

test('murs et ouvertures', () => {
  const [haut, droite] = rectangle(4, 4), porte = M.addOpeningAt({ x: 2, y: 0 }, 'door');
  M.commit();
  const fenetre = M.addOpeningAt({ x: 2, y: 4 }, 'window');
  M.addOpeningAt({ x: 0, y: 2 }, 'passage');
  const a = photo();
  droite.t = 0.3;
  haut.colorL = '#123456';
  haut.h = 2;
  porte.swing = -1;
  porte.pos += 0.3;
  Object.assign(fenetre, { w: 1.4, sill: 0.8 });
  M.level.openings = M.level.openings.filter((o) => o.kind !== 'passage');
  M.addWall({ x: 1, y: 0 }, { x: 1, y: 2 }, { t: 0.1 });
  M.addOpeningAt({ x: 4, y: 2 }, 'bay');
  const r = dire(comparer(a, photo()))[0];
  assert.ok(r.some(([g, n, d]) => g === 'change' && n === 'Mur' && d === 'épaisseur 20 → 30 cm'));
  assert.ok(r.some(([g, n, d]) => g === 'change' && n === 'Mur' && /hauteur 250 → 200 cm, peinture/.test(d)));
  assert.deepEqual(r.filter(([g, n]) => g === 'ajoute' && n === 'Mur').length, 1);
  assert.ok(r.some(([g, n]) => g === 'ajoute' && n === 'Baie vitrée'));
  assert.ok(r.some(([g, n]) => g === 'retire' && n === 'Passage libre'));
  assert.ok(r.some(([g, n, d]) => g === 'change' && n === 'Porte' && /^30 cm, .*sens d’ouverture$/.test(d)));
  assert.ok(r.some(([g, n, d]) => g === 'change' && n === 'Fenêtre' && d === '120 × 125 → 140 × 125 cm, allège 90 → 80 cm'));
});
test('un mur coupé par une cloison n’a pas changé', () => {
  M.addWall({ x: 0, y: 0 }, { x: 6, y: 0 });
  M.addWall({ x: 6, y: 1 }, { x: 0, y: 1 });
  const a = photo();
  for (const x of [2, 4]) M.addWall({ x, y: 0 }, { x, y: 1 });
  M.commit();
  // un morceau tracé dans l'autre sens
  const w = M.walls.find((v) => v.a.y === 0 && v.b.y === 0);
  [w.a, w.b, w.colorL, w.colorR] = [w.b, w.a, w.colorR, w.colorL];
  assert.deepEqual(dire(comparer(a, photo())), [[['ajoute', 'Mur', ''], ['ajoute', 'Mur', '']]]);
});
test('un mur déplacé, tracé dans un sens ou dans l’autre', () => {
  const w = M.addWall({ x: 0, y: 0 }, { x: 0, y: 3 });
  M.addOpeningAt({ x: 0, y: 1 }, 'door');
  const a = photo();
  [w.a, w.b] = [{ x: 0.2, y: 3 }, { x: 0.2, y: 0 }];
  M.openings[0].pos = 2;
  const r = dire(comparer(a, etranger(photo())))[0];
  assert.deepEqual(r, [['deplace', 'Mur', '20 cm'], ['deplace', 'Porte', '20 cm']]);
});

test('la place de chaque objet', () => {
  const { place } = S3D.Comparaison, vide = photo();
  poser('fridge', 1, 2, { rot: 90, w: 0.6, d: 0.7, h: 1.8, elev: 0.1 });
  M.addWall({ x: 5, y: 0 }, { x: 5, y: 3 }, { t: 0.2 });
  M.addOpeningAt({ x: 5, y: 1 }, 'window', { w: 1, sill: 0.9, h: 1.2 });
  const [mur, fenetre, frigo] = comparer(vide, photo())[0].ecarts.map((e) => place(e.quoi, e.b)), voir = (p, voulu) => Object.keys(voulu).forEach((k) => presque(p[k], voulu[k], k));
  voir(frigo, { x: 1, y: 2, angle: Math.PI / 2, l: 0.6, p: 0.7, y0: 0.1, y1: 1.9 });
  voir(mur, { x: 5, y: 1.5, angle: Math.PI / 2, l: 3, p: 0.2, y0: 0, y1: 2.5 });
  voir(fenetre, { x: 5, y: 1, angle: Math.PI / 2, l: 1, p: 0.2, y0: 0.9, y1: 2.1 });
  assert.equal(place('meuble', { x: 0, y: 0, w: 1, d: 1, h: 1 }).y0, 0);
});
test('un étage de plus, et un meuble qui y monte', () => {
  const lit = poser('bed160', 2, 2), a = photo();
  M.level.furniture.splice(M.level.furniture.indexOf(lit), 1);
  M.addLevel('empty');
  poser('bed160', 5, 5);
  const b = photo(), r = comparer(a, b);
  assert.deepEqual(r.map((n) => n.nom), ['Rez-de-chaussée', 'Étage 1']);
  assert.deepEqual(dire(r).map((l) => l[0].slice(0, 1).concat(l[0][2])), [['deplace', 'vers «\u00a0Étage 1\u00a0»'], ['deplace', 'depuis «\u00a0Rez-de-chaussée\u00a0»']]);
  assert.deepEqual([r[0].ecarts[0].b, r[1].ecarts[0].a], [null, null]);
  assert.equal(comparer(b, a)[1].nom, 'Étage 1');
});
test('un modèle inconnu et une longue distance', () => {
  const x = poser('chair', 0, 0, { type: 'inconnu' }), a = photo();
  x.x = 2.5;
  assert.deepEqual(dire(comparer(a, photo())), [[['deplace', 'Meuble', '2,50 m']]]);
});
