// Notes sur le plan : ajout, changements, fichiers.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { M, neuf } = require('./outils.js');

beforeEach(neuf);

test('une note s’ajoute, se modifie et disparaît quand on vide son texte', () => {
  assert.equal(M.addNote({ x: 0, y: 0 }, '   '), null);
  const n = M.addNote({ x: 1.23456, y: 2 }, ' Gaine ici ', { x: 3, y: 4 });
  assert.deepEqual([n.x, n.texte, n.fx, n.fy, n.taille, n.fond], [1.235, 'Gaine ici', 3, 4, 'normale', M.FONDS_NOTE[0]]);
  assert.equal(M.addNote({ x: 0, y: 0 }, 'Sans flèche').fx, undefined);
  M.setNoteText(n, 'Autre\nligne');
  assert.equal(M.noteById(n.id).texte, 'Autre\nligne');
  M.setNoteText(n, ' ');
  assert.equal(M.noteById(n.id), undefined);
  assert.equal(M.level.notes.length, 1);
});

test('une note se duplique, se supprime, et la sélection suit', () => {
  const n = M.addNote({ x: 1, y: 1 }, 'A');
  M.commit();
  M.select({ kind: 'note', id: n.id });
  M.duplicateSel();
  assert.notEqual(M.sel.id, n.id);
  assert.deepEqual(M.level.notes.map((x) => [x.x, x.texte]), [[1, 'A'], [1.3, 'A']]);
  M.removeSel();
  assert.deepEqual([M.level.notes.length, M.sel], [1, null]);
  M.select({ kind: 'note', id: n.id });
  M.commit();
  assert.ok(M.sel);
  M.undo();
  M.undo();
  M.undo();
  assert.equal(M.sel, null);
});

test('les notes suivent le plan : fichier, échelle, étages', () => {
  const n = M.addNote({ x: 1, y: 2 }, 'A', { x: 3, y: 4 });
  M.addNote({ x: 1, y: 2 }, 'B');
  M.commit();
  const texte = M.exportJSON();
  neuf();
  M.importJSON(texte);
  assert.equal(M.exportJSON(), texte);
  M.rescale(2);
  const m = M.noteById(n.id);
  assert.deepEqual([m.x, m.y, m.fx, m.fy], [2, 4, 6, 8]);
  M.addLevel('all');
  assert.deepEqual(M.level.notes, []);
});

test('les notes d’un fichier sont vérifiées, et un vieux plan n’en a pas', () => {
  M.importJSON(JSON.stringify({ levels: [{ walls: [] }] }));
  assert.deepEqual(M.level.notes, []);
  const l = M.lireNotes([null, { texte: 1, x: 0, y: 0 }, { texte: ' ', x: 0, y: 0 }, { texte: 'a', x: 'b', y: 0 }, { id: '<b>', texte: 'x'.repeat(900), x: 1, y: 2, fx: 3, taille: 'toString', fond: 'url(x)', mal: 1 }]);
  assert.equal(l.length, 1);
  assert.match(l[0].id, /^\w+$/);
  assert.deepEqual([l[0].texte.length, l[0].taille, l[0].fond, l[0].fx, l[0].mal], [500, 'normale', '#fff3b8', undefined, undefined]);
  assert.equal(M.lireNotes([{ id: 'n1', texte: 'a', x: 0, y: 0, taille: 'grande', fond: '#DCEBFA' }])[0].fond, '#dcebfa');
});
