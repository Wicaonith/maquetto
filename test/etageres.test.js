// Étagères murales : planche et équerres, crémaillère, tablette d'angle ronde.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { C, neuf, presque } = require('./outils.js');
const { meuble, cadre, pieces, reglage, valeurs, dessinable, MINUSCULE, garde } = require('./meubles.js');

beforeEach(neuf);
const PLANCHES = ['shelfwall', 'ik_lack_etagere_murale_110', 'ik_bergshult_etagere_murale_120', 'lm_spaceo_etagere_murale_60'];

test('une planche déjà posée ne change pas', () => {
  for (const id of PLANCHES) {
    assert.equal(pieces(meuble(id)), 1, id);
    const d = C.get(id), b = cadre(meuble(id));
    presque(b.max.y, d.h);
    presque(b.min.y, 0);
    assert.deepEqual(C.couleurs(meuble(id), d), ['Planche']);
  }
});
test('les équerres sont sous la planche, contre le mur, plus nombreuses quand elle s’allonge', () => {
  for (const id of PLANCHES) {
    const d = C.get(id), f = meuble(id, { equerres: 'metal' }), b = cadre(f);
    assert.ok(b.min.y < -0.05 && b.max.y < d.h + 0.001, id);
    presque(b.min.z, -d.d / 2);
    assert.deepEqual(C.couleurs(f, d), ['Planche', 'Équerres']);
  }
  const n = (w) => (pieces(meuble('shelfwall', { equerres: 'metal' }, { w })) - 1) / 2;
  assert.deepEqual([n(0.6), n(1.5), n(2.4)], [2, 3, 4]);
  assert.ok(pieces(meuble('shelfwall', { equerres: 'console' })) > pieces(meuble('shelfwall', { equerres: 'metal' })));
});
test('la crémaillère tient dans ses dimensions et compte ses tablettes', () => {
  const nt = reglage('cremaillere', 'Tablettes'), nm = reglage('cremaillere', 'Montants'), lire = (p, plus) => p.get(C.opt(meuble('cremaillere')), meuble('cremaillere', undefined, plus));
  assert.deepEqual([lire(nt), lire(nt, { h: 1 }), lire(nm), lire(nm, { w: 0.8 })], [5, 3, 3, 2]);
  assert.deepEqual([nt.set({}, 4), nm.set({}, 2)], [{ nt: 4 }, { nm: 2 }]);
  for (const opt of [{}, { nt: 2 }, { nt: 10, nm: 2 }]) for (const dessus of valeurs('cremaillere', 'dessus')) {
    const d = C.get('cremaillere'), b = cadre(meuble('cremaillere', { ...opt, dessus }));
    presque(b.max.x - b.min.x, d.w, 'largeur', 0.01);
    assert.ok(b.min.y > -0.001 && b.max.y < d.h + 0.001 && b.min.z > -d.d / 2 - 0.001 && b.max.z < d.d / 2 + 0.01, JSON.stringify([opt, dessus, b]));
  }
});
test('la tablette ronde a son angle droit dans le coin des murs', () => {
  const d = C.get('etagere_ronde');
  assert.equal(C.list().filter((x) => x.sym === d.sym).length, 2, 'le symbole n’est pas celui d’un autre meuble');
  for (const [cote, s] of [['gauche', -1], ['droite', 1]]) {
    const f = meuble('etagere_ronde', { cote }), b = cadre(f);
    presque(b.max.x - b.min.x, 0.3);
    presque(b.max.y, 0.025);
    // dans le coin on la touche, à l'opposé on passe à côté
    assert.deepEqual([d.creux(f, s * 0.14, -0.14, d), d.creux(f, -s * 0.14, 0.14, d)], [false, true]);
  }
  const n = (id, plus) => pieces(meuble(id, {}, plus));
  assert.deepEqual([n('etagere_ronde'), n('etagere_ronde3'), n('etagere_ronde3', { h: 1.2 })], [1, 3, 5]);
  presque(cadre(meuble('etagere_ronde3')).max.y, 0.65);
});
test('tout se construit et se dessine, même minuscule, et se garde dans « Mes meubles »', () => {
  for (const taille of [{}, { w: 3, d: 0.6 }, MINUSCULE]) {
    for (const equerres of valeurs('shelfwall', 'equerres')) for (const dessus of valeurs('shelfwall', 'dessus')) dessinable(meuble('shelfwall', { equerres, dessus }, taille));
    for (const dessus of valeurs('cremaillere', 'dessus')) dessinable(meuble('cremaillere', { dessus, nt: 3, nm: 2 }, taille));
    for (const cote of valeurs('etagere_ronde', 'cote')) for (const dessus of valeurs('etagere_ronde', 'dessus')) for (const nt of [0, 1, 4]) dessinable(meuble('etagere_ronde3', { cote, dessus, nt }, taille));
    dessinable(meuble('equerre', undefined, taille));
  }
  garde('cremaillere', { nt: 4, dessus: 'objets' });
  garde('shelfwall', { equerres: 'console' });
});
