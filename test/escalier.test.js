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

// ------------------------------------------------------------------ trémie et garde-corps
const ouverture = (f) => C.get(f.type).ouverture(C.opt(f), f);
const milieu = ([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

test('la trémie d’un escalier droit est fermée sauf du côté où l’on arrive', () => {
  const o = ouverture(meuble('stairs'));
  assert.deepEqual(o.opt, { forme: 'rect' });
  assert.equal(o.gardes.length, 3);
  assert.ok(o.gardes.every((g) => milieu(g)[1] > -1.5 + 1e-6), 'rien sur le bord du fond');
});

test('la trémie d’un L suit sa forme et s’ouvre au bout de la deuxième volée', () => {
  for (const sens of ['droite', 'gauche']) {
    const f = meuble('stairsL', { forme: 'L', sens }), o = ouverture(f), x = sens === 'droite' ? 1.22 : -1.22;
    assert.deepEqual(o.opt, { forme: 'L', sens, larg: 0.9 });
    assert.equal(o.gardes.length, 5, sens);
    assert.ok(!o.gardes.some((g) => Math.abs(milieu(g)[0] - x) < 1e-6), sens);
  }
});

test('la trémie d’un U laisse passer au bout de la deuxième volée seulement', () => {
  const f = meuble('stairsU'), o = ouverture(f), devant = o.gardes.filter((g) => Math.abs(milieu(g)[1] - 1.22) < 1e-6);
  assert.equal(o.gardes.length, 4);
  assert.equal(devant.length, 1);
  assert.ok(Math.abs(Math.abs(devant[0][1][0] - devant[0][0][0]) - (1.9 - 0.9)) < 1e-6);
  // dernière marche dans le virage : on ne sait pas par où sortir, tout est fermé
  assert.equal(ouverture({ ...f, opt: { forme: 'U', avant: 40 } }).gardes.length, 4);
});

test('la trémie d’un colimaçon est ronde, ouverte au-dessus de la dernière marche', () => {
  const o = ouverture(meuble('stairsSpiral'));
  assert.deepEqual(o.opt, { forme: 'rond' });
  assert.ok(o.gardes.length >= 28 && o.gardes.length < 32, o.gardes.length + ' bords');
});

test('les garde-corps se posent autour du trou, côté plancher', () => {
  const t = C.get('tremie');
  for (const [type, opt] of [['stairs'], ['stairsL', { forme: 'L', sens: 'gauche' }], ['stairsU'], ['stairsSpiral']]) {
    const f = meuble(type, opt, { x: 1, y: 2, rot: 30 }), o = ouverture(f), trou = t.contourPlan({ ...f, type: 'tremie', opt: o.opt });
    assert.equal(o.poses.length, o.gardes.length);
    for (const p of o.poses) {
      assert.ok(!require('./outils.js').U.inPoly(p, trou), type);
      assert.ok(p.w > 0.05 && Number.isFinite(p.rot), type);
    }
  }
});

test('une trémie se règle : rectangle, en L ou ronde', () => {
  const t = C.get('tremie'), f = { ...meuble('tremie'), x: 0, y: 0, rot: 0 };
  assert.deepEqual(t.contourPlan(f), M.furnCorners(f));
  assert.equal(t.contour({ ...f, opt: { forme: 'rond' } }).length, 32);
  const l = { ...f, w: 2, d: 2, opt: { forme: 'L', larg: 0.5 } };
  assert.equal(t.creux(l, 0.5, 0.5), true);
  assert.equal(t.creux(l, -0.8, 0.5), false);
  for (const opt of [undefined, { forme: 'L', sens: 'gauche' }, { forme: 'rond' }]) dessinable({ ...meuble('tremie'), opt });
});

test('reposer la trémie remplace celle de l’escalier, sans doublon', () => {
  const f = { ...meuble('stairsL'), id: 'e1', x: 1, y: 2, rot: 0 }, d = C.get('stairsL'), haut = { furniture: [] };
  // une trémie posée avant que les trémies gardent leur escalier, et un meuble qui n'a rien à voir
  haut.furniture.push({ id: 'v', type: 'tremie', x: 1, y: 2, rot: 0, w: 2.44, d: 2.44 }, { id: 'lit', type: 'bed', x: 1, y: 2 });
  assert.deepEqual(d.poserTremie(f, haut), { remplace: true, gardes: 5 });
  assert.deepEqual(d.poserTremie(f, haut), { remplace: true, gardes: 5 });
  assert.equal(haut.furniture.filter((x) => x.type === 'tremie').length, 1);
  assert.equal(haut.furniture.filter((x) => x.type === 'railing').length, 5);
  assert.ok(haut.furniture.some((x) => x.id === 'lit'));
  // l'escalier a bougé : la trémie suit
  f.x = 3;
  d.poserTremie(f, haut);
  assert.deepEqual(haut.furniture.filter((x) => x.type === 'tremie').map((x) => x.x), [3]);
  assert.deepEqual(d.poserTremie({ ...f, id: 'e2', x: 6 }, { furniture: [] }), { remplace: false, gardes: 5 });
});
