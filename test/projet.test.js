// Historique, enregistrement, ouverture d'un fichier, étages, sélection et image à décalquer.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { M, stockage, neuf, rectangle, presque } = require('./outils.js');

beforeEach(neuf);
const CLE = 'simu3d.projet.v1';

test('annuler et rétablir', () => {
  assert.equal(M.canUndo(), false);
  M.undo();
  rectangle(4, 3);
  M.commit();
  M.commit(); // rien n'a changé : pas d'étape de plus
  M.undo();
  assert.equal(M.walls.length, 0);
  assert.equal(M.canUndo(), false);
  M.redo();
  assert.equal(M.walls.length, 4);
  assert.equal(M.canRedo(), false);
  M.redo();
  M.undo();
  M.addWall({ x: 0, y: 0 }, { x: 1, y: 0 });
  M.commit();
  assert.equal(M.canRedo(), false, 'une modification efface ce qui était à rétablir');
});

test('un glisser en cours ne fait pas d’étape', () => {
  const f = M.addFurniture('box', 1, 1);
  M.commit();
  f.x = 2;
  let vu = null;
  M.on('change', (e) => (vu = e));
  M.touch();
  assert.equal(vu.transient, true);
  M.undo();
  assert.equal(M.furniture.length, 0);
});

test('l’historique garde 150 étapes', () => {
  for (let i = 0; i < 160; i++) {
    M.state.name = 'n' + i;
    M.commit();
  }
  let n = 0;
  while (M.canUndo()) {
    M.undo();
    n++;
  }
  assert.equal(n, 149);
});

test('annuler l’ajout d’un étage revient au niveau d’avant', () => {
  let signal = 0;
  M.on('level', () => signal++);
  M.addLevel('empty');
  signal = 0;
  M.undo();
  assert.equal(M.state.cur, 0);
  assert.equal(signal, 1);
});

// ------------------------------------------------------------------ enregistrement
test('fermer puis rouvrir retrouve le plan et l’image à décalquer', () => {
  rectangle(4, 3);
  M.state.name = 'Chez moi';
  M.commit();
  M.setBg({ src: 'data:image/png;base64,AA', x: 0, y: 0, mpp: 0.01 });
  M.state = M.blank();
  assert.equal(M.restore(), true);
  assert.equal(M.state.name, 'Chez moi');
  assert.equal(M.walls.length, 4);
  assert.equal(M.bg.mpp, 0.01);
  assert.equal(M.bgImg.url, 'data:image/png;base64,AA');
});

test('un enregistrement absent ou illisible n’est pas repris', () => {
  for (const v of [null, '{coupé', 'null', '{"state":{}}']) {
    stockage.clear();
    if (v) stockage.setItem(CLE, v);
    assert.equal(M.restore(), false);
  }
});

test('stockage plein : le plan passe avant l’image à décalquer', () => {
  stockage.refuse = (k, v) => v.length > 5000;
  M.setBg({ src: 'x'.repeat(9000), x: 0, y: 0, mpp: 1 });
  const o = JSON.parse(stockage.getItem(CLE));
  assert.ok(o.state);
  assert.equal(o.bgs, undefined);
  stockage.refuse = () => true;
  M.state.name = 'toujours là';
  M.commit(); // rien ne peut être écrit : l'application continue
  assert.equal(M.state.name, 'toujours là');
});

test('un plan enregistré puis rouvert est identique', () => {
  rectangle(4, 3);
  M.addOpening(M.walls[0], 'door', 2);
  M.addFurniture('box', 1, 1);
  M.addLevel('all');
  const texte = M.exportJSON();
  neuf();
  M.importJSON(texte);
  assert.equal(M.exportJSON(), texte);
});

test('un vieux fichier sans réglages ni noms se complète', () => {
  M.importJSON(JSON.stringify({ levels: [{ walls: [] }], cur: 7 }));
  assert.equal(M.state.cur, 0);
  assert.equal(M.level.name, 'Niveau');
  assert.equal(M.level.height, 2.5);
  assert.deepEqual(M.state.custom, []);
  M.load({ levels: [] });
  assert.equal(M.state.levels.length, 1);
});

test('un fichier qui n’est pas un plan est refusé', () => {
  for (const t of ['null', '{}', '[]', '{coupé']) assert.throws(() => M.importJSON(t));
});

test('un plan abîmé est refusé sans toucher au plan ouvert', () => {
  rectangle(4, 3);
  M.state.name = 'Mon plan';
  M.commit();
  const avant = M.exportJSON(), garde = stockage.getItem(CLE);
  const abime = { state: { levels: [{ walls: [{ id: 'x', a: { x: 0, y: 0 } }] }] } };
  assert.throws(() => M.importJSON(JSON.stringify(abime)));
  assert.equal(M.exportJSON(), avant);
  assert.equal(stockage.getItem(CLE), garde);
  M.undo(); // l'historique a survécu lui aussi
  assert.equal(M.walls.length, 0);
});

// ------------------------------------------------------------------ étages
test('un étage reprend tous les murs, les murs extérieurs, ou aucun', () => {
  for (const [mode, n] of [['all', 7], ['ext', 6], ['empty', 0]]) {
    neuf();
    rectangle(4, 3);
    M.addWall({ x: 2, y: 0 }, { x: 2, y: 3 });
    M.commit();
    M.addLevel(mode);
    assert.equal(M.state.cur, 1);
    assert.equal(M.level.name, 'Étage 1');
    assert.equal(M.walls.length, n, mode);
    assert.equal(M.state.levels[0].walls.length, 7);
  }
});

test('la hauteur des niveaux s’empile avec les planchers', () => {
  M.addLevel('empty');
  M.addLevel('empty');
  assert.equal(M.levelBase(0), 0);
  presque(M.levelBase(2), 5.4);
  M.setLevel(0);
  rectangle(4, 3);
  M.walls[0].h = 1;
  M.setLevelHeight(3);
  assert.deepEqual(M.walls.map((w) => w.h), [1, 3, 3, 3], 'un muret garde sa hauteur');
  presque(M.levelBase(1), 3.2);
});

test('changer d’étage et en supprimer un', () => {
  M.addLevel('empty');
  M.setBg({ src: 'a', x: 0, y: 0, mpp: 1 });
  M.setLevel(1);
  M.setLevel(-3);
  assert.equal(M.state.cur, 0);
  M.setLevel(9);
  assert.equal(M.state.cur, 1);
  M.removeLevel(0);
  assert.equal(M.state.cur, 0);
  assert.equal(M.bg.src, 'a', 'on regarde toujours le même étage');
  M.removeLevel(0);
  assert.equal(M.state.levels.length, 1, 'le dernier niveau ne se supprime pas');
  assert.deepEqual(M.derivedOf(5).rooms, []);
});

test('supprimer un étage du dessous garde l’étage affiché', () => {
  M.addLevel('empty');
  M.addLevel('empty');
  M.addLevel('empty');
  M.setLevel(2);
  const id = M.level.id;
  M.removeLevel(0);
  assert.equal(M.level.id, id);
  M.removeLevel(2);
  assert.equal(M.level.id, id);
});

test('retirer l’image à décalquer', () => {
  M.setBg({ src: 'a', x: 0, y: 0, mpp: 1 });
  M.setBg(null);
  assert.equal(M.bg, null);
  assert.equal(M.bgImg, null);
  M.load(M.state, { [M.level.id]: null });
  assert.equal(M.bgImg, null);
});

// ------------------------------------------------------------------ sélection
test('supprimer la sélection, quelle qu’elle soit', () => {
  assert.equal(M.removeSel(), false);
  const [haut] = rectangle(4, 3);
  const o = M.addOpening(haut, 'door', 1), o2 = M.addOpening(haut, 'window', 3), f = M.addFurniture('box', 2, 2);
  M.commit();
  M.select({ kind: 'opening', id: o.id });
  assert.equal(M.removeSel(), true);
  assert.deepEqual(M.openings.map((x) => x.id), [o2.id]);
  M.select({ kind: 'furniture', id: f.id });
  M.removeSel();
  assert.equal(M.furniture.length, 0);
  M.select({ kind: 'room', x: 1, y: 1 });
  assert.equal(M.removeSel(), false);
  M.select({ kind: 'wall', id: haut.id });
  M.removeSel();
  assert.equal(M.walls.length, 3);
  assert.equal(M.openings.length, 0, 'la fenêtre part avec son mur');
  M.select();
  assert.equal(M.sel, null);
});

test('dupliquer un meuble ou une ouverture', () => {
  M.duplicateSel();
  const [haut] = rectangle(6, 3);
  const o = M.addOpening(haut, 'door', 1), f = M.addFurniture('box', 2, 2);
  M.commit();
  M.select({ kind: 'furniture', id: f.id });
  M.duplicateSel();
  assert.equal(M.furniture.length, 2);
  assert.notEqual(M.sel.id, f.id);
  presque(M.furnById(M.sel.id).x, 2.3);
  M.select({ kind: 'opening', id: o.id });
  M.duplicateSel();
  presque(M.openingById(M.sel.id).pos, 1 + o.w + 0.2);
  for (const s of [{ kind: 'wall', id: haut.id }, { kind: 'furniture', id: 'absent' }, { kind: 'opening', id: 'absent' }]) {
    M.sel = s;
    M.duplicateSel();
  }
  assert.equal(M.furniture.length + M.openings.length, 4);
});

test('la sélection s’efface si son objet disparaît, et suit une pièce', () => {
  rectangle(4, 3);
  M.addFurniture('box', 1, 1);
  M.commit();
  const o = M.addOpening(M.walls[0], 'door', 2);
  M.commit();
  M.select({ kind: 'opening', id: o.id });
  M.undo();
  assert.equal(M.sel, null);
  M.select({ kind: 'wall', id: M.walls[0].id });
  M.commit();
  assert.ok(M.sel);
  M.select({ kind: 'room', x: 0.5, y: 0.5 });
  M.commit();
  presque(M.sel.x, 2);
  M.select({ kind: 'furniture', id: M.furniture[0].id });
  M.undo();
  assert.equal(M.sel, null);
  M.sel = { kind: 'room', x: 50, y: 50 };
  M.commit();
  assert.equal(M.sel, null);
});
