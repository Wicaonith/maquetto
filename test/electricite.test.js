// Rubrique Électricité : symboles, pose au mur et au plafond.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { S3D, M, C, neuf, rectangle, presque } = require('./outils.js');
const { meuble, dessinable, cadre } = require('./meubles.js');

beforeEach(neuf);
const ELEC = C.list().filter((d) => d.reseau === 'elec');

test('chaque symbole se dessine, et l’objet reste dans ses dimensions', () => {
  assert.ok(ELEC.length > 15);
  for (const d of ELEC) {
    dessinable(meuble(d.id, undefined, { rot: 90, x: 0, y: 0 }));
    const b = cadre(meuble(d.id));
    assert.ok(b.max.x - b.min.x < d.w + 0.01 && b.max.y < d.h + 0.01 && b.min.y > -0.005, d.id);
    assert.deepEqual(S3D.Filtres.pieces(d), ['elec'], d.name);
  }
});

test('une prise se pose dos au mur, à 30 cm du sol, sans gêner personne', () => {
  rectangle(4, 4);
  const p = M.addFurniture('elec_prise', 2, 0.2), s = M.snapFurniture(p, p.x, p.y, {});
  Object.assign(p, { x: s.x, y: s.y, rot: s.rot });
  presque(p.y, 0.1 + p.d / 2);
  presque(p.elev + p.h / 2, 0.3);
  M.addFurniture('kbase', 2, 0.1 + 0.31);
  M.commit();
  assert.equal(S3D.Chevauchements.chercher().size, 0);
});

test('un point lumineux se pose au plafond et le suit', () => {
  M.setLevelHeight(2.7);
  const l = M.addFurniture('elec_dcl', 1, 1), p = M.addFurniture('elec_prise', 1, 1), inconnu = M.addFurniture('pouf', 1, 1);
  inconnu.type = 'disparu';
  presque(l.elev + l.h, 2.7);
  M.setLevelHeight(2.4);
  presque(l.elev + l.h, 2.4);
  presque(p.elev + p.h / 2, 0.3);
});
