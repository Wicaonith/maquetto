// Un mur vu de face : ce qui est contre lui, ses cotes, et sa place sur la feuille.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { S3D, M, neuf, rectangle, presque } = require('./outils.js');
const F = S3D.Face;

beforeEach(neuf);
const poser = (type, x, y, o) => Object.assign(M.addFurniture(type, x, y, o), { x, y, rot: 0 }, o);
// pièce de 4 × 3 m à l'intérieur ; le mur du haut est le premier
function piece() {
  const murs = rectangle(4.2, 3.2, -0.1, -0.1);
  M.level.rooms.push({ x: 2, y: 1.5, name: 'Cuisine' });
  M.commit();
  return murs;
}
const cote = (w) => ['L', 'R'].find((s) => M.wallSideRoom(w.id, s));
const lire = (w) => F.lire(w.id, cote(w));

test('le mur se lit de gauche à droite, depuis la pièce', () => {
  const [haut, droite, bas] = piece();
  poser('fridge', 0.3, 0.32, { w: 0.6, d: 0.64, h: 1.8 });
  poser('elec_prise', 3, 0.006);
  M.commit();
  const f = lire(haut);
  presque(f.len, 4);
  assert.equal(f.h, 2.5);
  assert.equal(f.nom, 'Cuisine, mur en haut du plan');
  const [frigo, prise] = f.meubles;
  presque(frigo.x0, 0);
  presque(frigo.x1, 0.6);
  assert.deepEqual([frigo.y0, frigo.y1, frigo.reseau], [0, 1.8, null]);
  presque((prise.x0 + prise.x1) / 2, 3);
  assert.equal(prise.reseau, 'elec');
  // le réfrigérateur touche aussi le mur de gauche, pas celui de droite ni celui du bas
  assert.deepEqual([lire(droite).meubles.length, lire(bas).meubles.length], [0, 0]);
  assert.deepEqual([lire(droite).nom, lire(bas).nom], ['Cuisine, mur à droite du plan', 'Cuisine, mur en bas du plan']);
  assert.deepEqual(F.filtrer(f, { elec: false }).meubles, [frigo]);
  assert.deepEqual(F.filtrer(f, { meubles: false }).meubles, [prise]);
  assert.deepEqual(F.filtrer(f, {}).meubles, [frigo, prise]);
});
test('ce qui est loin du mur, de l’autre côté, ou à plat au sol n’y est pas', () => {
  const [haut] = piece();
  poser('fridge', 2, 1.5);
  poser('elec_prise', 2, -0.206);
  poser('rug', 2, 0.7, { d: 1.4 });
  M.commit();
  assert.deepEqual(lire(haut).meubles, []);
});
test('les ouvertures d’un mur coupé en deux par une cloison d’à côté', () => {
  const [haut, , bas] = piece();
  M.addWall({ x: 1, y: -0.1 }, { x: 1, y: -3 });
  M.commit();
  M.addOpeningAt({ x: 0.5, y: -0.1 }, 'window', { w: 0.5 });
  M.addOpeningAt({ x: 2.5, y: -0.1 }, 'door', { w: 0.8 });
  M.addOpeningAt({ x: 1, y: 3.1 }, 'window');
  M.commit();
  const f = lire(haut), [a, b] = f.ouvertures;
  presque(f.len, 4);
  assert.equal(f.murs.length, 2);
  presque(a.x0, 0.25);
  presque(b.x1, 2.9);
  assert.deepEqual([a.y0, b.y0, b.y1], [0.9, 0, 2.04]);
  // vu de la pièce, le mur du bas se lit dans l'autre sens
  const [c] = lire(bas).ouvertures;
  presque((c.x0 + c.x1) / 2, 3);
});
test('le plafond suit un toit en pente', () => {
  const [haut, droite] = piece();
  haut.h = 1.2;
  poser('rampant', 2, 0.86, { w: 4, d: 1.72, h: 1.3, elev: 1.2 });
  M.commit();
  const f = lire(droite), p = f.plafond;
  assert.equal(f.h, 2.5);
  presque(p[0][1], 1.2);
  presque(p[0][2], 1.72);
  presque(p[0][3], 2.5);
  assert.deepEqual(p[1].slice(1), [2.5, 3, 2.5]);
  presque(lire(haut).h, 1.2);
});
test('au-dessus d’un muret on voit jusqu’au plafond ; dehors, le mur s’arrête à sa hauteur', () => {
  const [haut] = piece();
  haut.h = 1;
  M.commit();
  assert.equal(lire(haut).h, 2.5);
  const w = M.addWall({ x: 10, y: 0 }, { x: 10, y: 2 }, { h: 1 });
  M.commit();
  assert.deepEqual(['L', 'R'].map((s) => F.lire(w.id, s)).map((f) => [f.nom, f.h]).sort(), [['Dehors, mur à droite du plan', 1], ['Dehors, mur à gauche du plan', 1]]);
});

test('les murs nus sont laissés de côté, et deux murs du même côté ont un numéro', () => {
  // un L : deux murs à droite du plan
  const pts = [[0, 0], [4, 0], [4, 2], [2, 2], [2, 4], [0, 4]];
  pts.forEach((p, i) => M.addWall({ x: p[0], y: p[1] }, { x: pts[(i + 1) % 6][0], y: pts[(i + 1) % 6][1] }, { t: 0.2 }));
  M.commit();
  M.addOpeningAt({ x: 4, y: 1 }, 'window');
  M.addOpeningAt({ x: 2, y: 3 }, 'window');
  M.commit();
  const [p] = F.pieces();
  assert.match(p.nom, /^Pièce de /);
  assert.deepEqual(p.faces.map((f) => f.nom), ['Pièce sans nom, mur à droite du plan', 'Pièce sans nom, mur à droite du plan (2)']);
  M.level.rooms.push({ x: 1, y: 1, name: 'Balcon', ext: true });
  M.commit();
  assert.deepEqual(F.pieces(), []);
});
test('un mur prolongé au-dessus d’un muret n’est donné qu’une fois', () => {
  piece();
  M.addWall({ x: 2, y: -0.1 }, { x: 2, y: 1 }, { h: 1 });
  M.commit();
  M.addOpeningAt({ x: 1, y: -0.1 }, 'window', { w: 0.5 });
  M.commit();
  const faces = F.pieces()[0].faces.filter((f) => /en haut/.test(f.nom));
  assert.equal(faces.length, 1);
  presque(faces[0].len, 4);
});

test('les cotes : en bas ce qui est au sol, en haut le reste, l’électricité à l’axe', () => {
  const [haut] = piece();
  poser('kbase', 0.3, 0.3, { w: 0.6, d: 0.6, h: 0.9 });
  poser('khigh', 1, 0.18, { w: 0.8, d: 0.35, h: 0.7, elev: 1.45 });
  poser('elec_prise', 2, 0.006);
  M.addOpeningAt({ x: 3, y: -0.1 }, 'window', { w: 1, sill: 0.9, h: 1.25 });
  M.commit();
  const c = F.cotes(lire(haut)), proche = (l, voulu) => {
    assert.equal(l.length, voulu.length, JSON.stringify(l));
    l.forEach((v, k) => presque(v, voulu[k]));
  };
  proche(c.sol, [0, 0.6, 4]);
  proche(c.haut, [0, 0.6, 1.4, 2.5, 3.5, 4]);
  proche(c.elec, [0, 2, 4]);
  proche(c.baies, [0, 0.9, 2.15, 2.5]);
  proche(c.meubles, [0, 0.9, 1.45, 2.15, 2.5]);
  // un mur nu n'a que sa longueur et sa hauteur
  M.level.furniture = [];
  M.level.openings = [];
  M.commit();
  assert.deepEqual(F.cotes(lire(haut)), { sol: null, haut: null, elec: null, eau: null, baies: null, meubles: null });
});
test('deux bords presque au même endroit ne font qu’une cote', () => {
  const [haut] = piece();
  poser('kbase', 1.3, 0.3, { w: 0.6, d: 0.6 });
  poser('kbase', 1.91, 0.3, { w: 0.6, d: 0.6 });
  M.commit();
  assert.equal(F.cotes(lire(haut)).sol.length, 5);
});

test('ranger les dessins sur des feuilles', () => {
  const b = (w, h) => ({ w, h });
  assert.deepEqual(F.ranger([b(60, 40), b(50, 40), b(30, 30), b(90, 50)], 100, 100, 10), [
    [{ k: 0, x: 0, y: 0 }, { k: 1, x: 0, y: 50 }, { k: 2, x: 70, y: 0 }],
    [{ k: 3, x: 0, y: 0 }],
  ]);
  assert.equal(F.ranger([b(60, 40), b(101, 10)], 100, 100), null);
  assert.equal(F.ranger([b(10, 101)], 100, 100), null);
  assert.deepEqual(F.ranger([], 100, 100), []);
});
