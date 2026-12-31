// Hauteur de pose : ce que la flèche de la vue 3D peut régler, et ce qui l'attire.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { S3D, M, C, neuf } = require('./outils.js');
const H = S3D.Hauteur;

beforeEach(neuf);
const pose = (type, x, y, plus) => M.addFurniture(type, x, y, plus);

test('ce qui est au sol, enterré ou un trou ne monte pas', () => {
  assert.equal(H.reglable(pose('g_ecran_27_pouces', 0, 0)), true);
  assert.equal(H.reglable(pose('tremie', 0, 0)), false);
  const fixe = C.list().filter((d) => d.enterre || d.auSol);
  assert.ok(fixe.length > 0 && fixe.every((d) => !H.reglable({ type: d.id })));
  assert.equal(H.reglable({ type: 'disparu' }), true);
});

test('la hauteur avance de 5 en 5 cm, entre le sol et le plafond', () => {
  const f = pose('tablelamp', 0, 0, { h: 0.4, elev: 0 }), y = (v, libre) => H.aimanter(f, v, [], libre).elev;
  assert.deepEqual([y(0.32), y(0.33), y(-1), y(0.333, true)], [0.3, 0.35, 0, 0.333]);
  assert.deepEqual([y(9), y(2.09), y(9, true)], [2.1, 2.1, 2.1]);
  f.elev = 3; // déjà au-dessus du plafond : il peut y rester
  assert.equal(H.maxi(f), 3);
});

test('le dessus d’un meuble proche attire, un tapis ou un meuble loin n’attire pas', () => {
  pose('table4', 0, 0, { w: 1.4, d: 0.8, h: 0.73 });
  pose('table4', 5, 0, { h: 0.6 });
  pose('rug', 0, 0);
  const f = pose('tablelamp', 0, 0, { h: 0.4, elev: 0 }), appuis = H.appuis(f);
  assert.deepEqual(appuis.map((a) => a.y), [0.73]);
  const r = H.aimanter(f, 0.76, appuis);
  assert.equal(r.elev, 0.73);
  assert.equal(H.nom(r.appui), C.get('table4').name);
  assert.deepEqual(H.aimanter(f, 0.76, appuis, true), { elev: 0.76, appui: null });
  assert.equal(H.aimanter(f, 0.8, appuis).elev, 0.8);
  // entre deux dessus, le plus proche
  const deux = [{ f: appuis[0].f, y: 0.73 }, { f, y: 0.75 }];
  assert.equal(H.aimanter(f, 0.75, deux).elev, 0.75);
});

test('une prise se règle par son milieu, et les noms se lisent', () => {
  const p = pose('elec_prise', 0, 0), r = H.aimanter(p, 1.1 - p.h / 2 + 0.01, []);
  p.elev = r.elev;
  assert.ok(Math.abs(H.lire(p) - 1.1) < 0.001);
  assert.deepEqual([H.nom({ type: 'disparu' }), H.nom({ type: 'table4', name: 'La mienne' })], ['Meuble', 'La mienne']);
  assert.equal(H.lire({ type: 'table4' }), 0);
});
