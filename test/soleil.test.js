// Le soleil : place dans le ciel, pièces éclairées, toit.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { S3D, U, M, neuf, rectangle, contour, presque } = require('./outils.js');
const So = S3D.Soleil;

beforeEach(neuf);
const aire = (triangles) => triangles.reduce((s, t) => s + Math.abs(U.area(t.map((p) => ({ x: p.x, y: p.z })))), 0);

test('la hauteur du soleil à midi suit les saisons', () => {
  // au plus haut : 90 - latitude + déclinaison
  const auPlusHaut = (jour, v) => Math.max(...Array.from({ length: 1440 }, (_, m) => So.position(jour, m, v).hauteur));
  presque(auPlusHaut('2026-06-21'), 90 - 48.86 + 23.44, 'juin à Paris', 0.05);
  presque(auPlusHaut('2026-12-21'), 90 - 48.86 - 23.44, 'décembre à Paris', 0.05);
  presque(auPlusHaut('2026-12-21', So.VILLES.saint_denis), 90 + 20.88 - 23.44, 'décembre à La Réunion', 0.1);
});
test('il est au sud à midi, à l’est le matin, et sous l’horizon la nuit', () => {
  const p = (h, jour = '2026-03-21') => So.position(jour, h * 60);
  presque(p(12.99).azimut, 180, 'midi solaire en mars, 12 h 58 à la montre', 1);
  assert.equal(So.cote(p(8).azimut), 'à l’est');
  assert.equal(So.cote(p(18).azimut), 'à l’ouest');
  assert.equal(So.cote(350), 'au nord');
  assert.ok(p(1).hauteur < -30);
});
test('lever et coucher à l’heure de la montre', () => {
  // almanach de Paris, à deux minutes près : 21 juin 5 h 47 et 21 h 58, 21 décembre 8 h 41 et 16 h 56
  for (const [jour, lever, coucher] of [['2026-06-21', 347, 1318], ['2026-12-21', 521, 1016]]) {
    const j = So.journee(jour);
    presque(j.lever, lever, jour + ' lever', 3);
    presque(j.coucher, coucher, jour + ' coucher', 3);
  }
  assert.equal(So.heure(347), '5\u00a0h\u00a047');
  assert.equal(So.heure(1205), '20\u00a0h\u00a005');
});
test('l’heure change le dernier dimanche de mars et d’octobre', () => {
  const lever = (j) => So.journee(j).lever;
  assert.ok(lever('2026-03-29') - lever('2026-03-28') > 50);
  assert.ok(lever('2026-10-25') - lever('2026-10-24') < -50);
  const sansEte = So.VILLES.fort_de_france;
  assert.ok(Math.abs(So.journee('2026-03-29', sansEte).lever - So.journee('2026-03-28', sansEte).lever) < 3);
});
test('la direction suit le nord du plan', () => {
  const sud = { hauteur: 0, azimut: 180 }, d = So.direction(sud, 0);
  presque(d.z, 1); // nord en haut : le sud est en bas du plan
  presque(So.direction(sud, 90).x, -1); // nord à droite : le sud est à gauche
  M.state.settings.nord = 180;
  presque(So.direction(sud).z, -1);
  presque(So.direction({ hauteur: 90, azimut: 0 }).y, 1);
});
test('la ville du plan, ou Paris', () => {
  assert.equal(So.ville().nom, 'Paris');
  M.state.settings.ville = 'brest';
  assert.equal(So.ville().nom, 'Brest');
});

test('une pièce plein sud a du soleil à midi, une pièce au nord n’en a pas en hiver', () => {
  rectangle(4, 4);
  M.addWall({ x: 0, y: 2 }, { x: 4, y: 2 }, { t: 0.1 });
  M.commit();
  M.addOpeningAt({ x: 2, y: 4 }, 'window');
  M.addOpeningAt({ x: 2, y: 0 }, 'bay');
  M.addOpeningAt({ x: 2, y: 2 }, 'window'); // entre les deux pièces : ne compte pas
  M.addOpeningAt({ x: 0, y: 1 }, 'door'); // porte pleine
  M.level.rooms.push({ x: 2, y: 3, name: 'Sud' });
  M.commit();
  const p = So.pieces('2026-12-21').sort((a, b) => b.periodes.length - a.periodes.length);
  assert.deepEqual(p.map((x) => x.nom), ['Sud', 'Pièce sans nom']);
  assert.equal(p[0].periodes.length, 1);
  assert.ok(p[0].periodes[0][0] < 600 && p[0].periodes[0][1] > 960);
  assert.deepEqual(p[1].periodes, []);
  // en juin, le nord a le soleil tôt le matin et tard le soir
  assert.equal(So.pieces('2026-06-21').find((x) => x.nom !== 'Sud').periodes.length, 2);
});
test('une porte-fenêtre sur un balcon compte, un mur isolé non', () => {
  rectangle(4, 4);
  rectangle(4, 2, 0, 4);
  M.addWall({ x: 10, y: 0 }, { x: 14, y: 0 });
  M.commit();
  M.addOpeningAt({ x: 2, y: 4 }, 'door', { glass: true });
  M.addOpeningAt({ x: 12, y: 0 }, 'window');
  M.level.rooms.push({ x: 2, y: 2, name: 'Séjour' }, { x: 2, y: 5, name: 'Balcon', ext: true });
  M.commit();
  assert.deepEqual(So.pieces('2026-12-21').map((x) => x.nom), ['Séjour']);
});

test('les plafonds arrêtent le soleil, sauf au-dessus d’un balcon et d’une trémie', () => {
  rectangle(4, 4);
  rectangle(4, 2, 0, 4);
  M.level.rooms.push({ x: 2, y: 5, ext: true });
  M.commit();
  presque(aire(So.toit(0)), 16);
  assert.ok(So.toit(0).flat().every((p) => p.y === 2.5));
  M.addLevel('outer');
  M.addFurniture('tremie', 2, 2, { w: 1, d: 2 });
  M.commit();
  presque(aire(So.toit(0)), 14);
  // l'étage : son plafond entier, et son plancher percé
  const etage = So.toit(1), plancher = etage.filter((t) => t[0].y < 0);
  presque(aire(plancher), 22);
  presque(aire(etage), 46);
});
test('un îlot fermé dans une pièce est couvert une seule fois', () => {
  rectangle(6, 6);
  contour([[2, 2], [4, 2], [4, 4], [2, 4]]);
  M.commit();
  presque(aire(So.toit(0)), 36);
});
test('sous un toit, la fenêtre laisse passer le soleil', () => {
  rectangle(4, 4);
  const pente = M.addFurniture('rampant', 2, 1, { w: 4, d: 2, h: 1.3 });
  Object.assign(pente, { x: 2, y: 1, rot: 0, elev: 1.2 });
  const v = M.addFurniture('velux', 2, 1);
  Object.assign(v, { x: 2, y: 1, rot: 0, w: 1, d: 1, h: 0.65, elev: 1.5 });
  M.level.rooms.push({ x: 2, y: 3, name: 'Chambre' });
  M.commit();
  const t = So.toit(0);
  presque(aire(t), 16 - 0.89 * (1 - 0.11 / Math.hypot(1, 0.65)));
  const bas = Math.min(...t.flat().map((p) => p.y));
  presque(bas, 1.2);
  // la pente descend vers le haut du plan, donc vers le nord : seul un soleil assez haut y entre
  const heures = (j) => So.pieces(j).find((x) => x.nom === 'Chambre').periodes.reduce((s, [a, b]) => s + b - a, 0);
  assert.ok(heures('2026-06-21') > 600);
  assert.ok(heures('2026-12-21') < 60);
  M.state.settings.nord = 180;
  assert.ok(heures('2026-12-21') > 400);
  M.level.furniture = [Object.assign(v, { x: 50 })];
  M.commit();
  assert.deepEqual(So.pieces('2026-06-21'), []);
});
