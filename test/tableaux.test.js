// Tableau blanc et tableau en liège : dimensions, contenu, rubriques.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { S3D, C, neuf, presque } = require('./outils.js');
const { meuble, cadre, pieces, valeurs, dessinable, MINUSCULE, garde } = require('./meubles.js');

beforeEach(neuf);
const BLANC = ['g_tableau_blanc_veleda_horizontal', 'g_tableau_blanc_veleda_vertical'], LIEGE = ['g_tableau_en_liege_horizontal', 'g_tableau_en_liege_vertical'];

test('chaque tableau existe couché et debout, et se trouve en déco et en bureau', () => {
  for (const [couche, debout] of [BLANC, LIEGE]) {
    assert.ok(C.get(couche).w > C.get(couche).h && C.get(debout).w < C.get(debout).h);
    for (const id of [couche, debout]) assert.deepEqual([S3D.Filtres.pieces(C.get(id)), C.get(id).wall], [['deco', 'bureau'], true]);
  }
});
test('quel que soit son contenu, il tient dans ses dimensions', () => {
  for (const id of [...BLANC, ...LIEGE]) for (const contenu of valeurs(id, 'contenu')) for (const taille of [{}, { w: 2.4, h: 1.2 }, { w: 0.3, h: 0.3 }]) {
    const f = meuble(id, { contenu }, taille), b = dessinable(f), quoi = JSON.stringify(f);
    presque(b.max.x - b.min.x, f.w, quoi, 0.003);
    presque(b.max.y - b.min.y, f.h, quoi, 0.003);
    presque(b.min.z, -f.d / 2, quoi);
    assert.ok(b.max.z < f.d / 2 + 0.012, quoi);
  }
  for (const id of [BLANC[0], LIEGE[0]]) for (const contenu of valeurs(id, 'contenu')) dessinable(meuble(id, { contenu }, MINUSCULE));
});
test('le contenu se choisit et se garde', () => {
  const n = (id, contenu) => pieces(meuble(id, { contenu }));
  assert.ok(n(BLANC[0], 'ecrit') > n(BLANC[0], 'vide') && n(BLANC[0], 'planning') > n(BLANC[0], 'ecrit'));
  assert.ok(n(LIEGE[0], 'notes') > n(LIEGE[0], 'vide'));
  assert.equal(pieces(meuble(LIEGE[1])), n(LIEGE[1], 'notes'));
  assert.ok(cadre(meuble(BLANC[0])));
  garde(BLANC[0], { contenu: 'planning' });
});
