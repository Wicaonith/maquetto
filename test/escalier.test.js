// Escaliers réglables : droit, en L, en U, en colimaçon.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { M, C, neuf } = require('./outils.js');
const { meuble, cadre, pieces, reglage, valeurs, dessinable, MINUSCULE, garde } = require('./meubles.js');

beforeEach(neuf);
const plan = (f) => C.get(f.type).plan(C.opt(f), f);
const formes = valeurs('stairs', 'forme');

test('un escalier déjà posé garde son dessin d’origine', () => {
  for (const id of ['stairs', 'stairsOpen']) {
    const d = C.get(id), f = meuble(id);
    assert.ok(d.intact(C.opt(f)), id);
    assert.equal(pieces(meuble(id, {})), pieces(f));
    assert.equal(d.creux(f, 0, 0, d), false);
  }
  assert.ok(!C.get('stairsL').intact(C.opt(meuble('stairsL'))));
});

test('toutes les formes se construisent, se dessinent et tiennent dans leur emprise', () => {
  for (const forme of formes) for (const sens of valeurs('stairs', 'sens')) for (const tournant of valeurs('stairs', 'tournant')) for (const rampe of valeurs('stairs', 'rampe'))
    for (const ajoure of [false, true]) for (const taille of [{}, { w: 3, d: 2.5, h: 3 }, MINUSCULE]) {
      const f = meuble('stairs', { forme, sens, tournant, rampe, ajoure, garde: rampe !== 'non' }, taille), nom = JSON.stringify(f), b = dessinable(f, nom);
      if (taille === MINUSCULE) continue;
      assert.ok(b.min.x > -f.w / 2 - 0.02 && b.max.x < f.w / 2 + 0.02 && b.min.z > -f.d / 2 - 0.02 && b.max.z < f.d / 2 + 0.02, nom);
      assert.ok(b.min.y > -0.001 && b.max.y < f.h + 0.95, nom);
    }
});

test('les marches montent d’une hauteur égale jusqu’à l’étage', () => {
  for (const forme of formes) for (const tournant of ['palier', 'marches']) {
    const f = meuble('stairs', { forme, tournant }, { h: 2.88 }), p = plan(f);
    assert.equal(p.marches.length, p.n, forme);
    assert.equal(p.n, 16);
    p.marches.forEach((m, i) => assert.ok(Math.abs(m.y - ((i + 1) * 2.88) / 16) < 1e-9));
  }
});

test('un escalier en L tourne à droite ou à gauche', () => {
  const droite = plan(meuble('stairsL')), gauche = plan(meuble('stairsL', { forme: 'L', sens: 'gauche' }));
  const fin = (p) => p.marches[p.marches.length - 1].milieu;
  assert.ok(fin(droite)[0] > 0.5 && fin(gauche)[0] < -0.5);
  assert.ok(droite.marches[0].milieu[1] > 0.5 && droite.marches[0].milieu[0] < 0);
});

test('les réglages calculés se lisent et se changent', () => {
  const f = meuble('stairsL'), q = C.opt(f), avant = reglage('stairsL', 'Marches avant le virage');
  assert.equal(reglage('stairsL', 'Marches').get(q, f), 15);
  assert.equal(avant.get(q, f), 7);
  assert.deepEqual(avant.set(q, 3.4), { avant: 3 });
  assert.equal(plan({ ...f, opt: { forme: 'L', avant: 3 } }).avant, 3);
  assert.equal(plan({ ...f, opt: { forme: 'L', avant: 99 } }).avant, 14);
  assert.equal(reglage('stairsL', 'Largeur des marches').get(q, f), 90);
  assert.equal(C.get('stairsL').plan({ ...q, larg: 3 }, f).volees[0].e, 2.44 * 0.95);
  assert.equal(C.get('stairsU').plan({ ...C.opt(meuble('stairsU')), larg: 0.1 }, meuble('stairsU')).volees[0].e, 0.2);
  assert.equal(plan(meuble('stairs', { marches: 99 })).n, 40);
});

test('changer de forme donne une emprise qui va', () => {
  const f = M.addFurniture('stairs', 1, 1), changer = (v) => {
    const avant = C.opt(f).forme;
    f.opt = { ...f.opt, forme: v };
    reglage('stairs', 'forme').effet(f, v, avant);
    return [f.w, f.d];
  };
  assert.deepEqual(changer('colimacon'), [1.6, 1.6]);
  assert.deepEqual(changer('L'), [2.44, 2.44]);
  assert.deepEqual(changer('U'), [1.9, 2.44]);
  f.w = 3;
  assert.deepEqual(changer('U'), [3, 2.44]);
  assert.deepEqual(changer('droit'), [0.9, 3.3]);
});

test('un clic dans le creux d’un L passe au travers', () => {
  const d = C.get('stairsL'), f = meuble('stairsL');
  assert.equal(d.creux(f, 0.8, 0.8, d), true);
  assert.equal(d.creux(f, -1, 0.8, d), false);
  const c = C.get('stairsSpiral'), s = meuble('stairsSpiral');
  assert.equal(c.creux(s, 0.78, 0.78, c), true);
  assert.equal(c.creux(s, 0.2, 0.3, c), false);
});

test('les réglages d’un escalier survivent à « Mes meubles »', () => {
  garde('stairs', { forme: 'U', sens: 'gauche', tournant: 'marches', rampe: 'deux', ajoure: true });
  garde('stairsSpiral', { rotation: 450, garde: false });
});

test('le panneau ne montre que les réglages de la forme choisie', () => {
  const vus = (opt) => C.get('stairs').params.filter((p) => !p.cache && (!p.si || p.si(C.opt({ type: 'stairs', opt })))).map((p) => p.k || p.label);
  assert.deepEqual(vus({}), ['forme', 'Marches', 'ajoure', 'rampe']);
  assert.ok(vus({ forme: 'U' }).includes('Marches avant le virage') && vus({ forme: 'colimacon' }).includes('rotation'));
});

test('les limons s’arrêtent au sol, même sous un escalier raide', () => {
  for (const id of ['stairs', 'stairsOpen']) for (const d of [3, 1.2, 0.3]) {
    const b = cadre(meuble(id, undefined, { d }));
    assert.ok(b.min.y > -0.001 && b.min.z > -d / 2 - 0.02, id + ' ' + d);
  }
});
