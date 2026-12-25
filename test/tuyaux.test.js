// Tuyaux : leur tracé, leur diamètre, et ce qui les distingue d'un meuble.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { S3D, M, C, neuf, rectangle, presque } = require('./outils.js');
const { meuble, cadre, dessinable, reglage, valeurs, MINUSCULE, garde } = require('./meubles.js');

beforeEach(neuf);
const TUYAUX = C.list().filter((d) => d.tuyau && !d.enterre), ENTERRES = C.list().filter((d) => d.enterre);
const taille = (f) => [f.w, f.d, f.h];

test('chaque tuyau se construit dans tous ses tracés, sans sortir de sa boîte', () => {
  assert.ok(TUYAUX.length >= 10);
  for (const d of TUYAUX) {
    assert.deepEqual(S3D.Filtres.pieces(d), ['eau'], d.name);
    dessinable(meuble(d.id, d.vignette.opt, d.vignette));
    for (const trace of valeurs(d.id, 'trace')) for (const sens of ['droite', 'gauche']) for (const vers of ['haut', 'bas']) {
      const f = meuble(d.id, { trace, sens, vers }, { rot: 0, x: 0, y: 0, color: undefined }), marge = C.opt(f).diam * 0.0001 + 0.003;
      reglage(d.id, 'trace').effet(f, trace, C.opt(meuble(d.id)).trace);
      const b = dessinable(f);
      for (const [k, t] of [['x', f.w], ['z', f.d]]) assert.ok(b.min[k] > -t / 2 - marge && b.max[k] < t / 2 + marge, d.id + ' ' + trace + ' ' + k);
      assert.ok(b.min.y > -marge && b.max.y < f.h + marge, d.id + ' ' + trace);
      dessinable({ ...f, ...MINUSCULE });
    }
  }
});
test('changer de tracé garde la longueur, changer de diamètre garde le dos au mur', () => {
  const f = meuble('tuyau_evac', undefined, { rot: 0, x: 1, y: 1, w: 1.8 }), regler = (k, v) => {
    const avant = C.opt(f)[k];
    f.opt = { ...f.opt, [k]: v };
    reglage('tuyau_evac', k).effet(f, String(v), avant);
  };
  regler('trace', 'montant');
  assert.deepEqual(taille(f), [0.04, 0.04, 1.8]);
  regler('trace', 'equerre');
  assert.deepEqual(taille(f), [1.8, 0.04, 0.6]);
  regler('diam', 100);
  assert.deepEqual(taille(f), [1.8, 0.1, 0.6]);
  presque(f.y - f.d / 2, 0.98);
  regler('trace', 'angle');
  assert.deepEqual(taille(f), [1.8, 0.6, 0.1]);
  presque(f.y - f.d / 2, 0.98);
  presque(C.get('tuyau_evac').longueur(f), 1.75 + 0.55);
});
test('un tuyau traverse murs et meubles sans alerte et n’est pas dans la liste des meubles', () => {
  rectangle(4, 3);
  M.addFurniture('tuyau_froid', 2, 0.1);
  M.addFurniture('sofa3', 2, 0.6);
  M.commit();
  assert.deepEqual([...S3D.Chevauchements.chercher()], []);
  assert.deepEqual(S3D.Inventaire.lister()[0].pieces.flatMap((p) => p.lignes.map((l) => l.nom)), [C.get('sofa3').name]);
});
test('les quantités donnent des mètres, un total par diamètre', () => {
  M.addFurniture('tuyau_froid', 1, 1, { w: 1.5 });
  M.addFurniture('tuyau_froid', 1, 2, { w: 0.7 });
  M.addFurniture('tuyau_froid', 1, 2, { w: 2, opt: { diam: 20 } });
  M.addFurniture('eau_froide', 1, 2);
  const l = S3D.Inventaire.reseau('eau', [0]);
  assert.deepEqual(l.map((x) => [x.nom, x.n, x.long && Math.round(x.long * 100)]), [['Arrivée d’eau froide', 1, undefined], ['Tuyau d’eau froide, 16 mm', 2, 220], ['Tuyau d’eau froide, 20 mm', 1, 200]]);
  assert.deepEqual(S3D.Inventaire.reseau('elec', [0]), []);
});
test('de face, il se masque avec la plomberie et ne se cote pas comme un meuble', () => {
  const [haut] = rectangle(4.2, 3.2, -0.1, -0.1);
  M.addFurniture('tuyau_cuivre', 2, 0.01);
  M.commit();
  const F = S3D.Face, f = ['L', 'R'].map((s) => F.lire(haut.id, s)).find((x) => x.meubles.length);
  assert.equal(F.cotes(f).sol, null);
  assert.equal(F.filtrer(f, { eau: false }).meubles.length, 0);
  assert.equal(F.filtrer(f, { meubles: false }).meubles.length, 1);
});
test('les réglages d’un tuyau survivent à « Mes meubles »', () => garde('tuyau_chaud', { trace: 'equerre', sens: 'gauche', vers: 'bas', diam: 22 }));
test('ajuster l’échelle du plan allonge aussi les tuyaux', () => {
  M.addWall({ x: 0, y: 0 }, { x: 4, y: 0 });
  const f = M.addFurniture('tuyau_gaz', 1, 1);
  M.rescale(2);
  presque(f.w, 2);
  assert.ok(cadre(f).max.x < 1.01);
});

test('une évacuation enterrée descend avec sa pente, dans tous ses tracés', () => {
  assert.equal(ENTERRES.length, 3);
  for (const d of ENTERRES) for (const trace of valeurs(d.id, 'trace')) for (const sens of ['droite', 'gauche']) {
    const f = meuble(d.id, { trace, sens, prof: 0.5, pente: 2 }, { rot: 0, x: 0, y: 0 });
    reglage(d.id, 'trace').effet(f, trace, 'droit');
    const b = dessinable(f), fin = reglage(d.id, 'Profondeur à l’arrivée').get(C.opt(f), f) / 100, r = C.opt(f).diam / 2000;
    assert.ok(fin > 0.53 && Math.abs(b.min.y + fin + r) < 0.02, d.id + ' ' + trace + ' : ' + b.min.y);
    assert.ok(Math.abs(b.max.y + 0.5 - r) < 0.02, d.id + ' ' + trace + ' : ' + b.max.y);
    dessinable({ ...f, ...MINUSCULE });
  }
});
test('choisir la profondeur à l’arrivée règle la pente, jamais à l’envers', () => {
  const f = meuble('enterre_usees', undefined, { w: 5 }), p = reglage('enterre_usees', 'Profondeur à l’arrivée'), q = () => C.opt(f);
  assert.equal(p.get(q(), f), 70);
  f.opt = p.set(q(), 85, f);
  assert.deepEqual([q().pente, p.get(q(), f)], [5, 85]);
  assert.deepEqual(p.set(q(), 20, f), { pente: 0 });
});
test('un tuyau enterré ne se voit pas de face, et se compte en mètres', () => {
  const [haut] = rectangle(4.2, 3.2, -0.1, -0.1);
  M.addFurniture('enterre_pluie', 2, 0.01);
  M.commit();
  assert.deepEqual(['L', 'R'].flatMap((s) => S3D.Face.lire(haut.id, s).meubles), []);
  assert.deepEqual(S3D.Inventaire.reseau('eau', [0]).map((l) => [l.nom, Math.round(l.long * 100)]), [['Évacuation enterrée, eaux de pluie, 100 mm', 200]]);
});
test('un clic loin du tuyau, dans l’angle d’un coude, passe au travers', () => {
  const f = meuble('enterre_usees', { trace: 'angle' }, { w: 2, d: 2 }), { creux } = C.get('enterre_usees');
  assert.ok(creux(f, -0.5, 0.5) && !creux(f, -0.5, -0.95) && !creux(f, 0.95, 0.5));
});
