// Plan à l'échelle : choix de la feuille et fichier PDF.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { S3D, neuf } = require('./outils.js');
const P = S3D.Impression, M = S3D.Model;

test('la feuille se met dans le sens où le plan tient', () => {
  assert.deepEqual(P.feuille('A4', 50, 10, 6), { w: 297, h: 210 });
  assert.deepEqual(P.feuille('A4', 50, 6, 10), { w: 210, h: 297 });
  assert.deepEqual(P.feuille('A4', 50, 3, 3), { w: 297, h: 210 });
  assert.equal(P.feuille('A4', 50, 14, 6), null);
  assert.deepEqual(P.feuille('A3', 50, 14, 6), { w: 420, h: 297 });
});

test('les échelles proposées conviennent à tous les niveaux', () => {
  assert.deepEqual(P.echelles('A4', [{ w: 10, h: 6 }]), [50, 75, 100, 200]);
  assert.deepEqual(P.echelles('A4', [{ w: 10, h: 6 }, { w: 20, h: 12 }]), [100, 200]);
  assert.deepEqual(P.echelles('A4', [{ w: 200, h: 6 }]), []);
});

test('les plans proposés suivent ce que contient chaque niveau', () => {
  const lire = (niveaux) => P.plans(niveaux).map((p) => p.id + (p.coche ? '+' : '') + ' ' + p.niveaux.join());
  neuf();
  assert.deepEqual(lire([0]), ['murs+ 0']); // des notes seulement
  M.addWall({ x: 0, y: 0 }, { x: 4, y: 0 });
  assert.deepEqual(lire([0]), ['murs+ 0']);
  M.addFurniture('elec_prise', 1, 1);
  assert.deepEqual(lire([0]), ['murs 0', 'elec+ 0']);
  M.addLevel(true);
  M.addFurniture('wardrobe', 2, 2);
  M.addFurniture('eau_deux', 1, 1);
  assert.deepEqual(lire([0, 1]), ['complet+ 0,1', 'murs 0', 'elec 0', 'eau 1', 'technique+ 0,1']);
  assert.deepEqual(lire([1]), ['complet+ 1', 'eau+ 1']);
  // un escalier se voit avec les murs
  M.addFurniture('railing', 3, 3);
  assert.deepEqual(lire([1]), ['complet+ 1', 'murs 1', 'eau+ 1']);
});

test('le PDF a une page par image, à la taille de la feuille', () => {
  const pages = [{ jpeg: Uint8Array.of(255, 216, 1, 2, 3), px: 20, py: 10, w: 297, h: 210 }, { jpeg: Uint8Array.of(255, 216, 9), px: 5, py: 7, w: 297, h: 420 }];
  const octets = P.pdf(pages), s = Buffer.from(octets).toString('latin1');
  assert.ok(s.startsWith('%PDF-1.4\n') && s.endsWith('%%EOF\n'));
  assert.ok(s.includes('/Count 2 /Kids [3 0 R 6 0 R]'));
  assert.ok(s.includes('/MediaBox [0 0 841.890 595.276]') && s.includes('/MediaBox [0 0 841.890 1190.551]'));
  // chaque adresse de la table mène à son objet, et la table est là où le fichier l'annonce
  const table = +s.match(/startxref\n(\d+)/)[1], adresses = [...s.slice(table).matchAll(/^(\d{10}) 00000 n /gm)].map((m) => +m[1]);
  assert.ok(s.slice(table).startsWith('xref\n0 9\n'));
  assert.equal(adresses.length, 8);
  adresses.forEach((a, i) => assert.ok(s.slice(a).startsWith(i + 1 + ' 0 obj\n'), 'objet ' + (i + 1)));
  // l'image est recopiée telle quelle
  const debut = s.indexOf('stream\n', adresses[4]) + 7;
  assert.deepEqual([...octets.slice(debut, debut + 5)], [255, 216, 1, 2, 3]);
});
