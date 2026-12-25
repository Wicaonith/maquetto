// Papiers peints et soubassements : ce qu'on lit d'un plan, la découpe des moulures, et ce qu'ils deviennent quand le plan change.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { S3D, M, neuf, rectangle, presque } = require('./outils.js');
const H = S3D.Habillage, P = S3D.Peinture, BLANC = '#ffffff', ROSE = '#c99a90';

beforeEach(neuf);
const mur = (l, h) => [[[0, 0], [l, 0], [l, h], [0, h]]];
const aire = (polys) => (polys || []).reduce((s, p) => s + Math.abs(p.reduce((a, [x, y], i) => a + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) / 2, 0);
const dedans = (w) => (M.wallSideRoom(w.id, 'L') ? 'L' : 'R');
const mursDuHaut = () => M.walls.filter((w) => w.a.y === 0 && w.b.y === 0);

test('un papier illisible est ignoré, sa taille reste raisonnable', () => {
  for (const m of H.MOTIFS) assert.deepEqual(H.lirePapier(H.papier(m.id)), { m: m.id, c2: m.c2, k: 1 });
  assert.equal(H.lirePapier(undefined), null);
  assert.equal(H.lirePapier({ m: 'inconnu', c2: ROSE }), null);
  assert.equal(H.lirePapier({ m: 'pois', c2: 'url(x)' }), null);
  assert.equal(H.lirePapier({ m: 'pois', c2: ROSE, k: 99 }).k, 5);
  assert.equal(H.lirePapier({ m: 'pois', c2: ROSE, k: 'x' }).k, 1);
  assert.equal(H.revetement(BLANC, null), BLANC);
  assert.equal(H.revetement(BLANC, H.papier('pois')), 'pois|' + BLANC + '|' + H.motif('pois').c2 + '|1');
});

test('un soubassement illisible est ignoré, ses cotes sont complétées', () => {
  for (const [m] of H.MODELES) assert.deepEqual(H.lireSoubassement(H.soubassement(m, ROSE)), H.soubassement(m, ROSE));
  assert.equal(H.lireSoubassement(null), null);
  assert.equal(H.lireSoubassement({ m: 'marbre', c: ROSE }), null);
  assert.equal(H.lireSoubassement({ m: 'uni', c: 'rose' }), null);
  assert.deepEqual(H.lireSoubassement({ m: 'uni', c: ROSE, h: 99 }), { m: 'uni', c: ROSE, h: 6, g: 0, d: 0, l: 0.7, ph: 0.1, pc: ROSE });
  assert.equal(H.largeur('uni'), undefined);
});

test('le soubassement couvre le bas du mur, par-dessus le papier et douze parties peintes', () => {
  const zones = Array(P.MAX).fill({ f: 'bas', h: 0.5, c: '#111111' }), papier = H.revetement(BLANC, H.papier('rayures'));
  const r = P.repartir(mur(4, 2.5), papier, zones, 4, 2.5, H.fond(H.soubassement('uni', ROSE), 4));
  assert.deepEqual([...r.keys()].sort(), [ROSE, papier].sort());
  presque(aire(r.get(ROSE)), 3.8);
  presque(aire(r.get(papier)), 6.2);
  assert.deepEqual(H.fond(H.soubassement('plinthe', ROSE), 4), []);
  assert.deepEqual(H.fond(null, 4), []);
  assert.notEqual(H.fond(H.soubassement('lames', ROSE), 4)[0].c, ROSE, 'l’espace entre les lames est plus foncé');
});

test('une partie peinte peut porter un papier peint', () => {
  const r = P.repartir(mur(4, 2), BLANC, [{ f: 'gauche', l: 1, c: ROSE, ...H.papier('pois') }], 4, 2);
  presque(aire(r.get(H.revetement(ROSE, H.papier('pois')))), 2);
});

const boite = (l) => [0, 1].flatMap((k) => [Math.min(...l.flatMap((r) => r.poly.map((p) => p[k]))), Math.max(...l.flatMap((r) => r.poly.map((p) => p[k])))]);
test('moulures et plinthe s’arrêtent aux portes', () => {
  const porte = { x0: 1.5, x1: 2.4, y0: 0, y1: 2.1 };
  for (const [m] of H.MODELES) {
    const l = H.reliefs(H.soubassement(m, ROSE), 4, [porte]);
    assert.ok(l.length > 1, m);
    for (const { poly } of l) {
      const [a, b] = [Math.min(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[0]))];
      assert.ok(b <= 1.5 + 1e-6 || a >= 2.4 - 1e-6, m + ' : rien devant la porte');
    }
    const [x0, x1, y0, y1] = boite(l);
    presque(x0, 0, m);
    presque(x1, 4, m);
    presque(y0, 0, m);
    presque(y1, m === 'plinthe' ? 0.1 : 0.95, m);
  }
  assert.equal(H.reliefs({ ...H.soubassement('plinthe', ROSE), ph: 0 }, 4, []).length, 0);
});

test('les panneaux tiennent sous une fenêtre, et entre elle et les coins', () => {
  const s = H.soubassement('panneaux', ROSE), cadres = (trous) => H.reliefs(s, 3, trous).filter((r) => r.ep === 0.01);
  assert.equal(cadres([]).length, 16, 'quatre panneaux de quatre côtés');
  const basse = cadres([{ x0: 1, x1: 2, y0: 0.7, y1: 2 }]), sous = basse.filter((r) => r.poly.every(([x]) => x > 1 && x < 2));
  assert.equal(sous.length, 4);
  assert.ok(boite(sous)[3] < 0.7);
  assert.equal(cadres([{ x0: 1, x1: 2, y0: 0.2, y1: 2 }]).filter((r) => r.poly.every(([x]) => x > 1 && x < 2)).length, 0, 'pas la place');
  assert.equal(cadres([{ x0: 1, x1: 2, y0: 1.2, y1: 2 }]).length, 16, 'une fenêtre au-dessus ne change rien');
  const deux = cadres([{ x0: 2, x1: 2.4, y0: 0, y1: 2 }, { x0: 0.5, x1: 0.9, y0: 0, y1: 2 }]);
  assert.ok(deux.every((r) => r.poly.every(([x]) => x < 0.5 || (x > 0.9 && x < 2) || x > 2.4)), 'deux portes, dans le désordre');
  assert.equal(H.reliefs(s, 0.15, []).filter((r) => r.ep === 0.01).length, 0, 'mur trop étroit');
});

test('en pente, tout suit l’escalier', () => {
  const s = { ...H.soubassement('panneaux', ROSE), g: 0.2, d: 1.4 }, l = H.reliefs(s, 2, []);
  for (const { poly } of l) for (const [x, y] of poly) {
    const bas = 0.2 + 0.6 * x;
    assert.ok(y >= bas - 1e-6 && y <= bas + 0.95 + 1e-6);
  }
  presque(H.fond(s, 2)[0].d, 2.35);
});

test('garder et retirer découpent un polygone', () => {
  const [carre] = mur(2, 2);
  presque(aire([P.garder(carre, 0.5, 1, 1)]), 0.5);
  assert.equal(P.garder(carre, 3, 4, 1), null);
  presque(aire(P.retirer(carre, { x0: 0.5, x1: 1, y0: 0.5, y1: 1 })), 3.75);
  assert.deepEqual(P.retirer(carre, { x0: 5, x1: 6, y0: 0, y1: 1 }), [carre]);
});

test('papier et soubassement suivent un mur coupé, recollé ou retourné', () => {
  rectangle(4, 3);
  M.commit();
  const [haut] = mursDuHaut(), cote = dedans(haut);
  M.setWallHabit(haut.id, cote, 'papier', H.papier('rayures'));
  M.setWallHabit(haut.id, cote, 'soubas', H.soubassement('uni', ROSE));
  M.addWall({ x: 1.5, y: 0 }, { x: 1.5, y: -2 });
  M.commit();
  assert.equal(mursDuHaut().length, 2);
  for (const w of mursDuHaut()) assert.ok(w['papier' + cote] && w['soubas' + cote]);
  M.setWallHabit(mursDuHaut()[0].id, cote, 'papier', null);
  assert.ok(mursDuHaut().every((w) => !('papier' + cote in w)));
  M.addLevel('all');
  assert.ok(M.walls.every((w) => M.HABILLAGE.every((k) => !w[k + 'L'] && !w[k + 'R'])), 'un étage a des murs nus');
});

test('les portes se comptent depuis le coin gauche du mur, même sur un autre morceau', () => {
  rectangle(4, 3);
  M.addWall({ x: 1.5, y: 0 }, { x: 1.5, y: -2 });
  M.commit();
  const murs = mursDuHaut(), droite = murs.find((w) => Math.max(w.a.x, w.b.x) === 4), o = M.addOpening(droite, 'door', 1);
  M.commit();
  const centre = droite.a.x + M.wallDir(droite).x * o.pos;
  for (const w of murs) {
    const cote = dedans(w), [t] = M.wallTrous(w.id, cote, 0), u = M.wallDir(w).x * (cote === 'L' ? 1 : -1);
    presque((t.x0 + t.x1) / 2, u > 0 ? centre - 0.1 : 3.9 - centre);
    presque(t.y1, o.sill + o.h);
  }
  const dehors = dedans(droite) === 'L' ? 'R' : 'L';
  assert.equal(M.wallTrous(droite.id, dehors, 0).length, 1);
});

test('la comparaison signale un papier peint ajouté', () => {
  rectangle(4, 3);
  M.commit();
  const copie = () => JSON.parse(JSON.stringify(M.state)), avant = copie(), [haut] = mursDuHaut();
  M.setWallHabit(haut.id, dedans(haut), 'papier', H.papier('pois'));
  assert.match(JSON.stringify(S3D.Comparaison.comparer({ state: avant }, { state: copie() })), /peinture/);
});
