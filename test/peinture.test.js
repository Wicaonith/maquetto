// Les parties de mur peintes : la découpe d'une face, et ce qu'elle devient quand le plan change.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { S3D, M, neuf, rectangle, presque } = require('./outils.js');
const P = S3D.Peinture, BLANC = '#ffffff', BLEU = '#0000ff', ROUGE = '#ff0000';

beforeEach(neuf);
const mur = (l, h) => [[[0, 0], [l, 0], [l, h]], [[0, 0], [l, h], [0, h]]];
const aire = (polys) => (polys || []).reduce((s, p) => s + p.reduce((a, [x, y], i) => a + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0) / 2, 0);
const cadre = (polys) => [0, 1].flatMap((k) => [Math.min(...polys.flat().map((p) => p[k])), Math.max(...polys.flat().map((p) => p[k]))]);

test('chaque forme peint la bonne partie d’un mur de 4 m × 2,5 m', () => {
  const cas = [
    [{ f: 'bas', h: 1 }, [0, 4, 0, 1]], [{ f: 'haut', h: 0.5 }, [0, 4, 2, 2.5]],
    [{ f: 'gauche', l: 1.5 }, [0, 1.5, 0, 2.5]], [{ f: 'droite', l: 1.5 }, [2.5, 4, 0, 2.5]],
    [{ f: 'bande', y: 1, h: 0.3 }, [0, 4, 1, 1.3]], [{ f: 'bande', y: 0, h: 0.3 }, [0, 4, 0, 0.3]],
    [{ f: 'rect', x: 0.5, y: 0.4, l: 2, h: 1 }, [0.5, 2.5, 0.4, 1.4]],
  ];
  for (const [z, attendu] of cas) {
    const r = P.repartir(mur(4, 2.5), BLANC, [{ ...z, c: BLEU }], 4, 2.5), vu = cadre(r.get(BLEU)), nom = JSON.stringify(z);
    attendu.forEach((v, k) => presque(vu[k], v, nom));
    presque(aire(r.get(BLEU)), (attendu[1] - attendu[0]) * (attendu[3] - attendu[2]), nom);
    presque(aire(r.get(BLEU)) + aire(r.get(BLANC)), 10, nom + ', rien ne manque');
  }
});

test('la diagonale peint dessous, et ses deux hauteurs sont du bon côté', () => {
  const r = P.repartir(mur(4, 2.5), BLANC, [{ f: 'diag', g: 0.5, d: 2, c: BLEU }], 4, 2.5);
  presque(aire(r.get(BLEU)), 5);
  const haut = (x) => Math.max(...r.get(BLEU).flat().filter((p) => Math.abs(p[0] - x) < 1e-6).map((p) => p[1]));
  presque(haut(0), 0.5);
  presque(haut(4), 2);
});

test('la dernière partie ajoutée recouvre les autres', () => {
  const r = P.repartir(mur(4, 2), BLANC, [{ f: 'bas', h: 1, c: BLEU }, { f: 'gauche', l: 1, c: ROUGE }], 4, 2);
  presque(aire(r.get(ROUGE)), 2);
  presque(aire(r.get(BLEU)), 3);
  presque(aire(r.get(BLANC)), 3);
  const tout = P.repartir(mur(4, 2), BLANC, [{ f: 'bas', h: 5, c: BLEU }], 4, 2);
  assert.deepEqual([...tout.keys()], [BLEU], 'une partie plus grande que le mur le couvre entièrement');
  assert.deepEqual([...P.repartir(mur(4, 2), BLANC, undefined, 4, 2).keys()], [BLANC]);
});

test('la forme proposée couvre la moitié du mur, les parties illisibles sont ignorées', () => {
  assert.deepEqual(P.nouvelle('gauche', 3.39, 2.5, BLEU), { f: 'gauche', c: BLEU, l: 1.7 });
  assert.deepEqual(P.nouvelle('bas', 3.39, 2.5, BLEU), { f: 'bas', c: BLEU, h: 1.25 });
  for (const f of P.FORMES) assert.equal(P.lire([P.nouvelle(f.id, 4, 2.5, BLEU)]).length, 1, f.id);
  assert.deepEqual(P.lire([null, { f: 'rond', c: BLEU }, { f: 'bas', h: 1, c: 'url(x)' }, { f: 'bas', h: 'x', c: BLEU }]), []);
  assert.deepEqual(P.lire('x'), []);
  assert.equal(P.lire(Array(50).fill({ f: 'bas', h: 1, c: BLEU })).length, P.MAX);
});

const mursDuHaut = () => M.walls.filter((w) => w.a.y === 0 && w.b.y === 0);
test('un mur coupé par une cloison de l’autre côté reste un seul mur à peindre', () => {
  rectangle(4, 3);
  M.commit();
  const [haut] = mursDuHaut(), cote = M.wallSideRoom(haut.id, 'L') ? 'L' : 'R';
  M.setWallHabit(haut.id, cote, 'zones', [{ f: 'gauche', l: 1, c: BLEU }]);
  M.addWall({ x: 1.5, y: 0 }, { x: 1.5, y: -2 }); // cloison dehors : le mur du haut devient deux murs
  M.commit();
  const murs = mursDuHaut();
  assert.equal(murs.length, 2);
  // la face intérieure va de 0,1 à 3,9 ; chaque morceau connaît l'étendue entière
  for (const w of murs) {
    const f = M.wallFace(w.id, cote), sens = cote === 'L' ? 1 : -1, coins = [f.x0, f.x0 + f.len].map((x) => w.a.x + M.wallDir(w).x * x * sens).sort();
    presque(f.len, 3.8);
    presque(coins[0], 0.1);
    presque(coins[1], 3.9);
    assert.deepEqual(w['zones' + cote], [{ f: 'gauche', l: 1, c: BLEU }]);
  }
  M.setWallHabit(murs[1].id, cote, 'zones', [{ f: 'bas', h: 1, c: ROUGE }]);
  for (const w of mursDuHaut()) assert.equal(w['zones' + cote][0].c, ROUGE);
  M.setWallHabit(murs[0].id, cote, 'zones', []);
  for (const w of mursDuHaut()) assert.ok(!('zones' + cote in w));
});

test('des murs alignés mais dessinés en sens contraire sont peints du même côté', () => {
  for (const [a, b] of [[[0, 0], [2, 0]], [[4, 0], [2, 0]], [[4, 0], [4, 3]], [[4, 3], [0, 3]], [[0, 3], [0, 0]]]) M.addWall({ x: a[0], y: a[1] }, { x: b[0], y: b[1] });
  M.commit();
  const [un, deux] = mursDuHaut(), dedans = (w) => (M.wallSideRoom(w.id, 'L') ? 'L' : 'R');
  assert.notEqual(dedans(un), dedans(deux));
  M.setWallHabit(un.id, dedans(un), 'zones', [{ f: 'bas', h: 1, c: BLEU }]);
  assert.equal(deux['zones' + dedans(deux)].length, 1);
  assert.ok(!deux['zones' + (dedans(deux) === 'L' ? 'R' : 'L')]);
});

test('le côté extérieur se peint mur par mur, sur toute sa face', () => {
  const [haut] = rectangle(4, 3);
  M.commit();
  const dehors = M.wallSideRoom(haut.id, 'L') ? 'R' : 'L';
  presque(M.wallFace(haut.id, dehors).len, 4.2);
  M.setWallHabit(haut.id, dehors, 'zones', [{ f: 'bas', h: 1, c: BLEU }]);
  assert.equal(M.walls.filter((w) => w['zones' + dehors]).length, 1);
});

test('peindre pareil toute la pièce, puis monter un étage aux murs nus', () => {
  rectangle(4, 3);
  M.commit();
  const piece = M.derived.rooms[0];
  M.setRoomHabit(piece, 'zones', [{ f: 'bas', h: 1, c: BLEU }]);
  M.ensureSeed(piece).ceilColor = ROUGE;
  M.commit();
  for (const w of M.walls) assert.equal(['zonesL', 'zonesR'].filter((k) => w[k]).length, 1);
  M.importJSON(M.exportJSON());
  assert.equal(M.roomStyle(M.derived.rooms[0]).ceilColor, ROUGE);
  assert.equal(M.walls.filter((w) => w.zonesL || w.zonesR).length, 4);
  M.addLevel('all');
  assert.equal(M.walls.length, 4);
  assert.ok(M.walls.every((w) => !w.zonesL && !w.zonesR));
  // l'étage est affiché, un mur du rez-de-chaussée se mesure quand même : 3,8 m dedans, 4,2 m dehors
  const bas = M.state.levels[0].walls.find((w) => w.a.y === 0 && w.b.y === 0);
  presque(M.wallFace(bas.id, 'L', 0).len + M.wallFace(bas.id, 'R', 0).len, 8);
});

test('un muret qui bute sur le mur ne le coupe pas, une cloison entière si', () => {
  rectangle(4, 3);
  const muret = M.addWall({ x: 2.5, y: 0 }, { x: 2.5, y: 1 }, { h: 1, t: 0.2 });
  M.addWall({ x: 1.2, y: 0 }, { x: 1.2, y: 1 }, { h: 1, t: 0.2 });
  M.commit();
  const cote = (w) => (M.wallSideRoom(w.id, 'L') ? 'L' : 'R'), murs = mursDuHaut();
  assert.equal(murs.length, 3);
  for (const w of murs) presque(M.wallFace(w.id, cote(w)).len, 3.8);
  M.setWallHabit(murs[1].id, cote(murs[1]), 'zones', [{ f: 'bande', y: 1.2, h: 0.5, c: BLEU }]);
  assert.ok(mursDuHaut().every((w) => w['zones' + cote(w)].length === 1));
  muret.h = 2.5;
  M.commit();
  presque(Math.max(...mursDuHaut().map((w) => M.wallFace(w.id, cote(w)).len)), 2.3);
});
