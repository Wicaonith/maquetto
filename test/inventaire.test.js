// Liste des meubles par pièce.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { S3D, M, Lib, neuf, rectangle } = require('./outils.js');
const I = S3D.Inventaire;

beforeEach(neuf);

test('un plan vide donne une liste vide', () => {
  assert.deepEqual(I.lister(), []);
  assert.equal(I.nombre([]), 0);
});

test('les meubles sont rangés par pièce, les mêmes sur une seule ligne', () => {
  rectangle(4, 4);
  rectangle(3, 3, 10, 0);
  M.commit();
  M.ensureSeed(M.roomAt({ x: 2, y: 2 })).name = 'Cuisine';
  for (const [t, x, o] of [['chair', 1], ['chair', 2], ['chair', 3, { w: 0.5 }], ['fridge', 2], ['pouf', 11], ['pouf', 20], ['stairs', 2], ['tremie', 2], ['box', 2]]) M.addFurniture(t, x, 2, o);
  M.furniture[4].name = 'Mon pouf';
  M.commit();
  const l = I.lister();
  assert.deepEqual(l.map((n) => [n.niveau, n.pieces.map((p) => [p.nom, p.lignes.map((x) => [x.nom, x.w, x.n])])]), [['Rez-de-chaussée', [
    ['Cuisine', [['Chaise', 0.45, 2], ['Chaise', 0.5, 1], ['Réfrigérateur', 0.6, 1]]],
    ['Pièce de 7,84 m²', [['Mon pouf', 0.5, 1]]],
    [I.HORS, [['Pouf', 0.5, 1]]],
  ]]]);
  assert.equal(I.nombre(l), 6);
});

test('un meuble sur mesure fait d’un bloc compte, un étage sans meuble est sauté', () => {
  Lib.put({ id: 'u_bloc', name: 'Coffre', base: 'box', w: 1, d: 1, h: 1, color: '#ffffff' });
  M.addLevel('empty');
  M.addFurniture('u_bloc', 0, 0);
  M.commit();
  assert.deepEqual(I.lister().map((n) => [n.niveau, n.pieces[0].lignes[0].nom]), [['Étage 1', 'Coffre']]);
});

test('le texte se colle dans un tableur', () => {
  const l = [{ niveau: 'Rez', pieces: [{ nom: 'Salon; bureau', lignes: [{ nom: '=1+1', w: 1.255, d: 0.4, h: 2, n: 2 }, { nom: 'Table "ronde"', w: 1, d: 1, h: 1, n: 1 }] }] }];
  const [entete, a, b] = I.texte(l, ';').split('\r\n');
  assert.equal(entete, 'Niveau;Pièce;Meuble;Largeur (cm);Profondeur (cm);Hauteur (cm);Quantité');
  assert.equal(a, 'Rez;"Salon; bureau";\'=1+1;125,5;40;200;2');
  assert.equal(b, 'Rez;"Salon; bureau";"Table ""ronde""";100;100;100;1');
  assert.equal(I.texte(l, '\t').split('\r\n')[1].split('\t')[1], 'Salon; bureau');
});
