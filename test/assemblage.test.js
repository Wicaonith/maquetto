// Meubles composés de pièces, décrits par Claude.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { S3D, M, C, Lib, neuf, presque } = require('./outils.js');
const A = S3D.Assemblage, T = globalThis.THREE;

beforeEach(neuf);
const piece = (o) => ({ shape: 'bloc', x_cm: 50, y_cm: 40, z_cm: 25, width_cm: 100, depth_cm: 50, height_cm: 80, tilt_deg: 0, roll_deg: 0, color: '#aa0000', ...o });
const reponse = (pieces, o) => ({ width_cm: 100, depth_cm: 50, height_cm: 80, color: '#AA0000', color2: '#00aa00', pieces, ...o });
const cadre = (as, o) => new T.Box3().setFromObject(C.build({ type: 'x', w: as.dim[0], d: as.dim[1], h: as.dim[2], ...o }, { ...C.get('box'), ...A.definition(as) }));
const taille = (b) => b.getSize(new T.Vector3()).toArray();

test('les centimètres de Claude deviennent un meuble centré, posé au sol', () => {
  const as = A.depuisClaude(reponse([piece(), piece({ x_cm: 90, y_cm: 75, z_cm: 45, width_cm: 20, depth_cm: 10, height_cm: 10, color: '#00aa00' }), piece({ color: '#123456' })]));
  assert.deepEqual(as.dim, [1, 0.5, 0.8]);
  assert.deepEqual(as.liste[1], { f: 'bloc', x: 0.4, y: 0.75, z: 0.2, l: 0.2, p: 0.1, h: 0.1, i: 0, r: 0, c: 2 });
  assert.deepEqual(as.liste.map((q) => q.c), [1, 2, '#123456']);
  const b = cadre(as);
  presque(b.min.y, 0);
  presque(b.min.x, -0.5);
  presque(b.max.z, 0.25);
});

test('sans pièce utilisable, la forme du catalogue est gardée', () => {
  for (const p of [undefined, [], [null], [{ shape: 'dragon' }]]) assert.equal(A.depuisClaude(reponse(p)), null);
  assert.equal(A.depuisClaude(reponse([piece()], { width_cm: 0 })), null);
});

test('un relevé hors d’échelle est ramené aux dimensions, un petit débord est conservé', () => {
  // tout est décrit deux fois trop grand et décalé : le meuble construit fait quand même la taille annoncée
  const grand = A.depuisClaude(reponse([piece({ x_cm: 300, y_cm: 180, z_cm: 200, width_cm: 200, depth_cm: 100, height_cm: 160 })]));
  const vu = taille(cadre(grand, { w: 1, d: 0.5, h: 0.8 }));
  [1, 0.8, 0.5].forEach((v, k) => presque(vu[k], v));
  presque(cadre(grand, { w: 1, d: 0.5, h: 0.8 }).min.x, -0.5);
  const debord = A.depuisClaude(reponse([piece(), piece({ x_cm: -5, width_cm: 30 })]));
  assert.deepEqual(debord.dim, [1, 0.5, 0.8]);
  presque(cadre(debord).min.x, -0.7);
});

test('une pièce penchée : l’avant ou la gauche descend', () => {
  const plat = { l: 1, p: 1, h: 0.01, x: 0, y: 1, z: 0, f: 'bloc', c: 1 }, dim = [1, 1, 1];
  const coin = (o, sx, sz) => {
    const g = C.build({ type: 'x', w: 1, d: 1, h: 1 }, { ...C.get('box'), ...A.definition(A.lire({ dim, liste: [{ ...plat, i: 0, r: 0, ...o }] })) });
    g.updateMatrixWorld(true);
    return g.children[0].children[0].localToWorld(new T.Vector3(sx / 2, 0, sz / 2)).y;
  };
  assert.ok(coin({ i: 30 }, 0, 1) < 1 && coin({ i: 30 }, 0, -1) > 1);
  assert.ok(coin({ r: 30 }, 1, 0) > 1 && coin({ r: 30 }, -1, 0) < 1);
});

test('chaque forme de pièce remplit sa taille, même étirée', () => {
  for (const f of ['bloc', 'cylindre', 'cone', 'boule', 'coupe', 'niche', 'bombe']) {
    const as = A.lire({ dim: [0.4, 0.3, 0.5], liste: [{ f, x: 0, y: 0.25, z: 0, l: 0.4, p: 0.3, h: 0.5, i: 0, r: 0, c: 1 }] });
    const t = taille(cadre(as)), grand = taille(cadre(as, { w: 0.8, d: 0.6, h: 1 }));
    [0.4, 0.5, 0.3].forEach((v, k) => {
      presque(t[k], v, f, 0.025);
      presque(grand[k], 2 * v, f + ' étirée', 0.05);
    });
  }
});

test('un assemblage venu d’un fichier est assaini', () => {
  for (const o of [null, 5, {}, { liste: 'x' }, { liste: [] }, { liste: [null, { f: 'inconnue' }] }]) assert.equal(A.lire(o), null);
  const as = A.lire({ dim: 'x', liste: Array(500).fill({ f: 'bloc', x: 'a', y: -5, z: 1e9, l: NaN, p: 0, h: 99, i: 999, r: null, c: 'url(x)' }) });
  assert.equal(as.liste.length, 60);
  assert.deepEqual(as.liste[0], { f: 'bloc', x: 0, y: 0, z: 20, l: 0.1, p: 0.003, h: 10, i: 180, r: 0, c: 1 });
  assert.deepEqual(as.dim, [1, 1, 1]);
  assert.deepEqual(A.lire(JSON.parse(JSON.stringify(as))), as, 'relire ne change rien');
});

test('un meuble composé se garde, s’exporte et se pose comme les autres', () => {
  const pieces = A.depuisClaude(A.ARBRE), arbre = { id: 'u_arbre', name: 'Arbre', base: 'shelves', w: 0.5, d: 0.5, h: 1.06, elev: 0, color: '#e2d5b8', color2: '#cdb78d', pieces };
  Lib.put(arbre);
  assert.deepEqual(Lib.get('u_arbre').pieces, pieces);
  const f = M.addFurniture('u_arbre', 1, 1), d = C.get('u_arbre');
  assert.equal(d.sym, 'assemblage');
  assert.equal(d.wall, false);
  M.commit();
  const texte = M.exportJSON(), meubles = Lib.exportJSON([Lib.get('u_arbre')]);
  neuf();
  M.importJSON(texte);
  assert.equal(C.build(M.furnById(f.id)).children[0].children.length, pieces.liste.length);
  assert.equal(Lib.importJSON(meubles).added, 1);
  assert.equal(Lib.importJSON(meubles).known, 1);
  // même nom et mêmes dimensions, mais une pièce de moins : c'est un autre meuble
  assert.equal(Lib.importJSON(Lib.exportJSON([{ ...arbre, pieces: { ...pieces, liste: pieces.liste.slice(1) } }])).added, 1);
});

test('le plan 2D montre chaque pièce là où la 3D la place, les plus hautes par-dessus', () => {
  const as = A.lire({ dim: [1, 1, 1], liste: [
    { f: 'bloc', x: 0.1, y: 0.9, z: -0.1, l: 0.6, p: 0.2, h: 0.3, i: 25, r: 40, c: 2 },
    { f: 'cylindre', x: -0.3, y: 0.2, z: 0.2, l: 0.2, p: 0.3, h: 0.4, i: 0, r: 0, c: 1 },
    { f: 'bloc', x: 0.2, y: 0.3, z: 0.3, l: 0.2, p: 0.1, h: 0.1, i: 0, r: 0, c: '#0000ff' },
  ] });
  const f = { type: 'x', w: 2, d: 0.5, h: 1, color: '#ff0000' }, d = { ...C.get('box'), c1: '#111111', c2: '#00ff00', ...A.definition(as) }, traces = [];
  const ctx = { beginPath() {}, fill() {}, stroke() {},
    rect(x, y, l, p) { traces.push(['rect', x, x + l, y, y + p, this.fillStyle]); },
    ellipse(x, y, rx, ry) { traces.push(['ellipse', x - rx, x + rx, y - ry, y + ry, this.fillStyle]); } };
  C.atelier.SYM.assemblage(ctx, f, 0.01, d);
  assert.deepEqual(traces.map((t) => t[0]), ['rect', 'ellipse', 'rect'], 'du plus bas au plus haut');
  assert.deepEqual(traces.map((t) => t[5]), ['#0000ff', '#ff0000', '#00ff00'].map((c) => S3D.U.mix(c, '#ffffff', 0.42)));
  // le dessus des pièces : 0,35 pour le petit bloc, 0,4 pour le cylindre, le bloc penché est le plus haut
  const pieces = C.build(f, d);
  pieces.updateMatrixWorld(true);
  [2, 1, 0].forEach((n, k) => {
    const b = new T.Box3().setFromObject(pieces.children[0].children[n], true);
    [b.min.x, b.max.x, b.min.z, b.max.z].forEach((v, m) => presque(traces[k][m + 1], v, 'pièce ' + n, 0.02));
  });
});

test('la niche est creuse, son entrée est devant', () => {
  const as = A.lire({ dim: [0.4, 0.4, 0.4], liste: [{ f: 'niche', x: 0, y: 0.2, z: 0, l: 0.4, p: 0.4, h: 0.4, i: 0, r: 0, c: 1 }] });
  const g = C.build({ type: 'x', w: 0.4, d: 0.4, h: 0.4 }, { ...C.get('box'), ...A.definition(as) });
  g.updateMatrixWorld(true);
  const touche = (de, vers) => new T.Raycaster(new T.Vector3(...de), new T.Vector3(...vers)).intersectObject(g, true)[0].distance;
  presque(touche([0, 0.2, 1], [0, 0, -1]), 1.18, 'par l’entrée on touche le fond', 0.005);
  presque(touche([0.17, 0.2, 1], [0, 0, -1]), 0.8, 'à côté de l’entrée, la façade', 0.005);
  presque(touche([0, 0.38, 1], [0, 0, -1]), 0.8, 'au-dessus aussi', 0.005);
  for (const v of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) presque(touche([0, 0.2, 0], v), 0.18, 'paroi ' + v, 0.005);
});

test('une pièce transparente laisse voir dessous, en 3D comme sur le plan', () => {
  const capot = { f: 'bombe', x: 0, y: 0.1, z: 0, l: 0.4, p: 0.3, h: 0.1, i: 0, r: 0, c: '#dbe6ea' };
  const lue = (t) => A.lire({ dim: [0.4, 0.3, 0.2], liste: [{ ...capot, t }] }).liste[0];
  assert.deepEqual([0.8, 5, 0.01].map((t) => lue(t).t), [0.8, 0.95, 0.1]);
  for (const t of [undefined, 0, -1, 'x']) assert.ok(!('t' in lue(t)), 'opaque : ' + t);
  const as = A.lire({ dim: [0.4, 0.3, 0.2], liste: [{ ...capot, t: 0.8 }, { ...capot, f: 'bloc', y: 0.02, h: 0.04, c: 1 }] });
  const mailles = [];
  C.build({ type: 'x', w: 0.4, d: 0.3, h: 0.2 }, { ...C.get('box'), ...A.definition(as) }).traverse((o) => o.isMesh && mailles.push(o));
  assert.deepEqual(mailles.map((o) => [o.material.transparent, o.material.opacity, o.castShadow]), [[true, 0.2, false], [false, 1, true]]);
  const opacites = [], courbes = [], rien = () => {};
  const ctx = { globalAlpha: 0.5, beginPath: rien, stroke: rien, rect: rien, moveTo: rien, lineTo: rien, closePath: rien, quadraticCurveTo: (...c) => courbes.push(c), fill() { opacites.push(this.globalAlpha); } };
  C.atelier.SYM.assemblage(ctx, { type: 'x', w: 0.4, d: 0.3, h: 0.2 }, 0.01, { ...C.get('box'), ...A.definition(as) });
  assert.equal(courbes.length, 1, 'avant bombé');
  presque(opacites[0], 0.5, 'le bloc garde l’opacité en cours');
  presque(opacites[1], 0.1, 'le capot');
  assert.equal(ctx.globalAlpha, 0.5);
});
