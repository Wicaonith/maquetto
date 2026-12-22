// Meubles qui se chevauchent ou entrent dans un mur.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { S3D, M, C, Lib, neuf, rectangle } = require('./outils.js');
const Ch = S3D.Chevauchements;

beforeEach(neuf);
const pose = (type, x, y, plus) => M.addFurniture(type, x, y, plus);
// les meubles signalés, par type : { type: [types chevauchés, 'MUR'] }
function vus() {
  M.commit();
  const type = (id) => M.furnById(id).type;
  return Object.fromEntries([...Ch.chercher()].map(([id, c]) => [type(id), c.avec.map(type).concat(c.mur ? 'MUR' : [])]));
}

test('de combien deux formes s’enfoncent l’une dans l’autre', () => {
  const carre = (x, y, c = 1) => [{ x, y }, { x: x + c, y }, { x: x + c, y: y + c }, { x, y: y + c }];
  assert.equal(Ch.enfoncement(carre(0, 0), carre(2, 0)), 0);
  assert.equal(Ch.enfoncement(carre(0, 0), carre(1, 0)), 0);
  assert.ok(Math.abs(Ch.enfoncement(carre(0, 0), carre(0.8, 0.5)) - 0.2) < 1e-9);
});

test('deux meubles l’un dans l’autre sont signalés tous les deux', () => {
  pose('wardrobe', 0, 0);
  pose('fridge', 0.9, 0);
  assert.deepEqual(vus(), { wardrobe: ['fridge'], fridge: ['wardrobe'] });
});

test('deux meubles côte à côte, ou à 2 cm près, ne le sont pas', () => {
  pose('kbase', 0, 0);
  pose('fridge', 0.6, 0);
  pose('washer', 1.18, 0);
  assert.deepEqual(vus(), {});
});

test('ce qui tient dessous, dans l’angle ou au-dessus ne gêne pas', () => {
  pose('table4', 0, 0);
  pose('chair', 0, 0.45, { rot: 180 });
  pose('tablelamp', 0.4, 0, { elev: 0.75 });
  pose('rug', 0, 0);
  pose('sofaL', 5, 0);
  pose('coffeeRound', 4.6, 0.55, { w: 0.6, d: 0.6 });
  pose('khigh', 10, 0);
  pose('kbase', 10, 0);
  assert.deepEqual(vus(), {});
});

test('un meuble tourné compte avec sa vraie place', () => {
  pose('sideboard', 0, 0);
  const f = pose('kbase', 0.95, 0.55, { rot: 45 });
  assert.deepEqual(vus(), {});
  f.y = 0.35;
  assert.deepEqual(vus(), { sideboard: ['kbase'], kbase: ['sideboard'] });
});

test('un meuble qui entre dans un mur est signalé, pas celui qui est posé contre', () => {
  rectangle(4, 4);
  const f = pose('fridge', 2, 0.1 + 0.325);
  assert.deepEqual(vus(), {});
  f.y -= 0.06;
  assert.deepEqual(vus(), { fridge: ['MUR'] });
});

test('une ouverture laisse passer, son mur au-dessus et au-dessous non', () => {
  const [haut] = rectangle(4, 4);
  M.addOpening(haut, 'window', 3.3, { w: 0.6 });
  M.addOpening(haut, 'passage', 2, { w: 1, h: 2.1 });
  const f = pose('fridge', 2, 0);
  assert.deepEqual(vus(), {});
  f.h = 2.3;
  assert.deepEqual(vus(), { fridge: ['MUR'] });
  M.openings.length = 0;
  M.addOpening(haut, 'window', 2, { w: 1, sill: 0.9, h: 1.25 });
  f.h = 0.85;
  assert.deepEqual(vus(), { fridge: ['MUR'] });
  f.elev = 1;
  assert.deepEqual(vus(), {});
});

test('un muret ne gêne pas ce qui est accroché au-dessus', () => {
  M.addWall({ x: 0, y: 0 }, { x: 3, y: 0 }, { t: 0.2, h: 1 });
  pose('khigh', 1.5, 0);
  assert.deepEqual(vus(), {});
});

test('les blocs de construction ne comptent pas, sauf dans un meuble sur mesure', () => {
  pose('box', 0, 0);
  pose('fridge', 0, 0);
  pose('stairs', 0, 0);
  assert.deepEqual(vus(), {});
  Lib.put({ id: 'u_bloc', name: 'Coffre', base: 'box', w: 1, d: 1, h: 1, color: '#ffffff' });
  pose('u_bloc', 0, 0);
  assert.deepEqual(vus(), { fridge: ['u_bloc'], u_bloc: ['fridge'] });
});

test('le résultat gardé se refait après un changement', () => {
  pose('wardrobe', 0, 0);
  const f = pose('fridge', 0.9, 0);
  M.commit();
  assert.equal(Ch.actuels().size, 2);
  assert.equal(Ch.actuels(), Ch.actuels());
  f.x = 3;
  M.commit();
  assert.equal(Ch.actuels().size, 0);
});

test('l’étage demandé est celui qui est lu', () => {
  pose('wardrobe', 0, 0);
  pose('fridge', 0.9, 0);
  M.commit();
  M.addLevel('empty');
  assert.equal(Ch.chercher().size, 0);
  assert.equal(Ch.chercher(0).size, 2);
});

test('tous les meubles du catalogue se comparent, même en grand nombre', () => {
  const liste = C.list().filter((d) => !d.hole).slice(0, 420);
  for (const d of liste) {
    M.furniture.length = 0;
    pose(d.id, 0, 0);
    pose('pouf', 0, 0);
    assert.ok(Ch.chercher().size <= 2, d.id);
  }
});
