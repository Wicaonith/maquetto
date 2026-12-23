// Rubrique Plomberie : symboles, pose, quantités et vue de face.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { S3D, M, C, neuf, rectangle, presque } = require('./outils.js');
const { meuble, dessinable, cadre } = require('./meubles.js');

beforeEach(neuf);
const EAU = C.list().filter((d) => d.reseau === 'eau');
const poser = (type, x, y, o) => Object.assign(M.addFurniture(type, x, y), { x, y, rot: 0 }, o);

test('chaque symbole se dessine, et l’objet reste dans ses dimensions', () => {
  assert.ok(EAU.length > 15);
  for (const d of EAU) {
    dessinable(meuble(d.id, undefined, { rot: 90, x: 0, y: 0 }));
    const b = cadre(meuble(d.id));
    assert.ok(b.max.x - b.min.x < d.w + 0.01 && b.max.y < d.h + 0.015 && b.min.y > -0.005 && b.max.z < d.d / 2 + 0.01, d.id);
    assert.deepEqual(S3D.Filtres.pieces(d), ['eau'], d.name);
    assert.ok(d.sigle && !!d.wall !== !!d.auSol, d.id);
  }
});
test('une évacuation se dessine devant les arrivées du même endroit', () => {
  const y = (type) => C.centrePoint(meuble(type), 0.001).y;
  assert.ok(y('eau_evac32') - y('eau_deux') > 1.9 * C.rayonPoint(0.001));
  assert.equal(y('eau_siphon'), 0);
});
test('elle se pose dos au mur, à sa hauteur, sans gêner l’évier', () => {
  rectangle(4, 4);
  const p = M.addFurniture('eau_deux', 2, 0.2), s = M.snapFurniture(p, p.x, p.y, {});
  Object.assign(p, { x: s.x, y: s.y, rot: s.rot });
  presque(p.y, 0.1 + p.d / 2);
  presque(p.elev + p.h / 2, 0.6);
  M.addFurniture('ksink', 2, 0.1 + 0.31);
  M.commit();
  assert.equal(S3D.Chevauchements.chercher().size, 0);
  assert.deepEqual(S3D.Inventaire.lister()[0].pieces.flatMap((x) => x.lignes).length, 1);
});
test('les quantités ne mélangent pas l’eau et l’électricité', () => {
  poser('eau_deux', 1, 1);
  poser('eau_deux', 2, 1);
  poser('eau_siphon', 1, 2);
  poser('elec_prise', 3, 1);
  const vu = (quoi) => S3D.Inventaire.reseau(quoi, [0]).map((l) => [l.type, l.hauteur, l.n]);
  assert.deepEqual(vu('eau'), [['eau_deux', 60, 2], ['eau_siphon', 1, 1]]);
  assert.deepEqual(vu('elec'), [['elec_prise', 30, 1]]);
});
test('de face, l’eau et l’électricité ont chacune leur ligne de cotes', () => {
  const [haut] = rectangle(4.2, 3.2, -0.1, -0.1);
  poser('eau_evac40', 1, 0.025);
  poser('eau_sol40', 2, 0.1);
  poser('elec_prise', 3, 0.006);
  M.commit();
  const F = S3D.Face, f = F.lire(haut.id, 'L').meubles.length ? F.lire(haut.id, 'L') : F.lire(haut.id, 'R'), c = F.cotes(f);
  assert.deepEqual([c.eau.length, c.elec.length, c.sol], [4, 3, null]);
  presque(c.eau[1], 1);
  assert.deepEqual(f.meubles.map((m) => [m.sigle, m.auSol]), [['Ø 40', false], ['Ø 40', true], ['', false]]);
  assert.equal(F.cotes(F.filtrer(f, { eau: false })).eau, null);
  assert.equal(F.filtrer(f, { eau: false }).meubles.length, 1);
});
