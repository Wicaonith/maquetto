// Plusieurs meubles à la fois : sélection, déplacement, groupes, copier-coller.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { M, C, Lib, neuf, rectangle, presque } = require('./outils.js');

beforeEach(neuf);
// trois meubles : une table et deux chaises
function trio() {
  const l = [M.addFurniture('table4', 2, 2), M.addFurniture('chair', 1, 2), M.addFurniture('chair', 3, 2)];
  M.commit();
  return l;
}
const choisis = () => M.selFurn().map((f) => f.id);
const places = (l) => l.map((f) => [f.x, f.y, f.rot]);

test('la sélection prend un meuble, plusieurs, ou rien', () => {
  const [t, a, b] = trio();
  M.selectFurn([]);
  assert.equal(M.sel, null);
  M.selectFurn([t.id, t.id]);
  assert.deepEqual(M.sel, { kind: 'furniture', id: t.id });
  M.toggleFurn(a.id);
  assert.deepEqual(M.sel, { kind: 'multi', ids: [t.id, a.id] });
  M.toggleFurn(t.id);
  assert.deepEqual(M.sel, { kind: 'furniture', id: a.id });
  M.select({ kind: 'room', x: 0, y: 0 });
  M.toggleFurn(b.id);
  assert.deepEqual(choisis(), [b.id]);
  M.selectAll();
  assert.equal(M.sel.ids.length, 3);
});

test('un cadre prend les meubles dont le centre est dedans', () => {
  const [t, a, b] = trio();
  assert.deepEqual(M.furnInRect({ x: 2.5, y: 3 }, { x: 0, y: 1 }), [t.id, a.id]);
  M.selectFurn([a.id, b.id]);
  M.grouper();
  assert.deepEqual(M.furnInRect({ x: 0, y: 0 }, { x: 1.5, y: 3 }), [a.id, b.id], 'le groupe vient en entier');
});

test('la sélection suit ce qui disparaît', () => {
  const [t, a] = trio();
  M.duplicateSel();
  const c = M.addFurniture('pouf', 5, 5);
  M.commit();
  M.selectFurn([t.id, a.id, c.id]);
  M.undo();
  assert.deepEqual(M.sel, { kind: 'multi', ids: [t.id, a.id] });
  M.undo();
  assert.equal(M.sel, null);
});

test('déplacer plusieurs meubles garde leurs écarts', () => {
  rectangle(6, 6);
  const l = trio(), [t] = l;
  M.selectFurn(l.map((f) => f.id));
  M.tirer(M.prendre(t, { x: 2, y: 2 }), { x: 3.02, y: 2.51 }, {});
  assert.deepEqual(places(l), [[3, 2.5, 0], [2, 2.5, 0], [4, 2.5, 0]]);
  M.moveSel(-1, 0.25);
  assert.deepEqual(places(l), [[2, 2.75, 0], [1, 2.75, 0], [3, 2.75, 0]]);
});

test('un meuble mural seul se tourne dos au mur, pas au milieu d’une sélection', () => {
  rectangle(6, 6);
  const tv = M.addFurniture('tv', 3, 1), p = M.addFurniture('pouf', 3, 2);
  M.commit();
  M.selectFurn([tv.id, p.id]);
  M.tirer(M.prendre(tv, tv), { x: 0.2, y: 3 }, {});
  assert.equal(tv.rot, 0);
  M.selectFurn([tv.id]);
  M.tirer(M.prendre(tv, tv), { x: 0.2, y: 3 }, {});
  presque(((tv.rot % 360) + 360) % 360, 270);
});

test('tourner un seul meuble sur place, ou plusieurs d’un bloc', () => {
  M.rotateSel(90);
  const l = trio(), [t, a, b] = l;
  M.selectFurn([a.id]);
  M.rotateSel(-90);
  assert.deepEqual(places([a]), [[1, 2, 270]]);
  M.rotateSel(90);
  M.selectFurn(l.map((f) => f.id));
  M.rotateSel(90);
  assert.deepEqual(places(l), [[2, 2, 90], [2, 1, 90], [2, 3, 90]]);
  for (let i = 0; i < 3; i++) M.rotateSel(90);
  assert.deepEqual(places([t, a, b]), [[2, 2, 0], [1, 2, 0], [3, 2, 0]]);
});

test('grouper, puis défaire', () => {
  const [t, a, b] = trio();
  M.selectFurn([t.id]);
  assert.equal(M.grouper(), false);
  assert.equal(M.degrouper(), false);
  M.selectFurn([t.id, a.id]);
  assert.equal(M.estGroupe(M.selFurn()), false);
  assert.equal(M.grouper(), true);
  assert.equal(M.estGroupe(M.selFurn()), true);
  assert.deepEqual(M.groupe(a.id), [t.id, a.id]);
  assert.deepEqual(M.groupe(b.id), [b.id]);
  assert.deepEqual(M.groupe('absent'), ['absent']);
  M.selectFurn([b.id]);
  M.toggleFurn(t.id);
  assert.equal(M.sel.ids.length, 3, 'ajouter un meuble ajoute son groupe');
  M.toggleFurn(a.id);
  assert.deepEqual(choisis(), [b.id]);
  // un groupe réduit à un meuble disparaît
  M.selectFurn([a.id]);
  assert.equal(M.degrouper(), true);
  assert.ok(!t.groupe && !a.groupe);
});

test('regrouper reprend des meubles à un autre groupe', () => {
  const [t, a, b] = trio();
  M.selectFurn([t.id, a.id]);
  M.grouper();
  M.selectFurn([a.id, b.id]);
  M.grouper();
  assert.equal(t.groupe, undefined);
  assert.equal(a.groupe, b.groupe);
});

test('supprimer plusieurs meubles', () => {
  const [t, a, b] = trio();
  M.selectFurn([t.id, a.id, b.id]);
  M.grouper();
  M.selectFurn([t.id, a.id]);
  assert.equal(M.removeSel(), true);
  assert.deepEqual(M.furniture, [b]);
  assert.equal(b.groupe, undefined);
});

test('une copie de groupe est un autre groupe', () => {
  const [t, a] = trio();
  M.selectFurn([t.id, a.id]);
  M.grouper();
  M.duplicateSel();
  const c = M.selFurn();
  assert.equal(c.length, 2);
  assert.ok(c[0].groupe && c[0].groupe === c[1].groupe && c[0].groupe !== t.groupe);
  presque(c[0].x, 2.3);
});

test('une copie d’escalier garde sa trémie, une copie de la trémie seule s’en détache', () => {
  const e = M.addFurniture('stairs', 2, 2), t = M.addFurniture('tremie', 2, 2, { escalier: e.id });
  M.commit();
  M.selectFurn([e.id, t.id]);
  M.duplicateSel();
  const [e2, t2] = M.selFurn();
  assert.equal(t2.escalier, e2.id);
  M.selectFurn([t.id]);
  M.duplicateSel();
  assert.equal(M.selFurn()[0].escalier, undefined);
});

test('copier puis coller, à la souris, sur un autre niveau et dans un autre plan', () => {
  M.selectFurn([]);
  assert.equal(M.copySel(), 0);
  assert.equal(M.paste(null), 0);
  Lib.put({ id: 'u_coffre', name: 'Coffre', base: 'box', w: 1, d: 1, h: 1, color: '#ffffff' });
  const f = M.addFurniture('u_coffre', 1, 1), g = M.addFurniture('chair', 3, 1);
  M.commit();
  M.selectFurn([f.id, g.id]);
  assert.equal(M.copySel(), 2);
  M.paste(null);
  assert.deepEqual(M.selFurn().map((x) => [x.x, x.y]), [[1.3, 1.3], [3.3, 1.3]]);
  M.addLevel('empty');
  M.paste({ x: 5, y: 5 });
  const b = M.furnBox(M.selFurn());
  presque((b.x0 + b.x1) / 2, 5);
  presque((b.y0 + b.y1) / 2, 5);
  // un autre plan, où ce modèle n'existe pas
  Lib.remove('u_coffre');
  M.load(M.blank());
  assert.equal(C.get('u_coffre'), null);
  assert.equal(M.paste({ x: 0, y: 0 }), 2);
  assert.equal(C.get('u_coffre').name, 'Coffre');
  M.paste({ x: 0, y: 0 });
  assert.equal(M.state.custom.length, 1);
});

// ------------------------------------------------------------------ aligner et répartir
const bords = (f) => {
  const b = M.furnBox([f]);
  return [b.x0, b.y0, b.x1, b.y1].map((v) => Math.round(v * 1000) / 1000);
};
test('aligner sur un bord ou au milieu, selon la place réelle des meubles', () => {
  const a = M.addFurniture('box', 1, 1, { w: 1, d: 1 }), b = M.addFurniture('box', 3, 2, { w: 2, d: 0.5, rot: 90 });
  M.commit();
  M.selectFurn([a.id]);
  assert.equal(M.alignSel('x', -1), false);
  M.selectFurn([a.id, b.id]);
  M.alignSel('x', -1);
  assert.deepEqual([bords(a)[0], bords(b)[0]], [0.5, 0.5]);
  M.undo();
  const [a2, b2] = M.furniture;
  M.alignSel('x', 1);
  assert.deepEqual([bords(a2)[2], bords(b2)[2]], [3.25, 3.25]);
  M.alignSel('y', 0);
  presque(a2.y, b2.y);
  M.alignSel('y', -1);
  assert.equal(bords(a2)[1], bords(b2)[1]);
  M.alignSel('y', 1);
  assert.equal(bords(a2)[3], bords(b2)[3]);
});

test('répartir met le même écart, sans bouger les deux du bout', () => {
  const l = [[0, 1], [1.2, 0.6], [2, 0.4], [6, 1]].map(([x, w]) => M.addFurniture('box', x, 0, { w, d: 1 }));
  M.commit();
  M.selectFurn([l[0].id, l[1].id]);
  assert.equal(M.repartirSel('x'), false);
  M.selectFurn(l.map((f) => f.id));
  M.repartirSel('x');
  const b = l.map(bords), ecarts = [1, 2, 3].map((i) => b[i][0] - b[i - 1][2]);
  for (const e of ecarts) presque(e, 4 / 3);
  assert.deepEqual([l[0].x, l[3].x], [0, 6]);
  M.repartirSel('y');
  assert.deepEqual(l.map((f) => f.y), [0, 0, 0, 0]);
});

test('un groupe s’aligne d’un bloc avec les autres, ses meubles entre eux s’il est seul', () => {
  const [t, a, b] = trio();
  M.selectFurn([t.id, a.id]);
  M.grouper();
  b.y = 5;
  M.selectFurn([t.id, a.id, b.id]);
  assert.equal(M.nbBlocs(), 2);
  M.alignSel('y', 1);
  assert.equal(t.y - a.y, 0, 'l’écart dans le groupe ne change pas');
  M.selectFurn([t.id, a.id]);
  assert.equal(M.nbBlocs(), 2);
  M.alignSel('x', 0);
  presque(t.x, a.x);
});
