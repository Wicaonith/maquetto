// Bureaux réglables : forme, pieds, caissons, tiroirs, ce qui est posé dessus.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { M, C, Lib, neuf } = require('./outils.js');
const T = globalThis.THREE;

beforeEach(neuf);
const tous = C.list().filter((d) => d.sym === 'bureau'), IKEA = 'ik_malm_bureau_140_65', ANGLE = 'g_bureau_d_angle';
const regle = (k) => C.get('desk').params.find((p) => p.k === k), valeurs = (k) => regle(k).options.map(([v]) => v);
const meuble = (type, opt, plus) => {
  const { w, d, h } = C.get(type);
  return { type, w, d, h, opt, ...plus };
};
const cadre = (f) => new T.Box3().setFromObject(C.build(f));
const pieces = (f) => {
  let n = 0;
  C.build(f).traverse((m) => (n += m.isMesh ? 1 : 0));
  return n;
};
const mesures = (f) => C.get(f.type).mesures(C.opt(f), f);
const proche = (a, b, dit) => assert.ok(Math.abs(a - b) < 0.012, dit + ' : ' + a + ' au lieu de ' + b);

test('au premier réglage, un bureau garde sa place, sa taille et ses tiroirs', () => {
  assert.ok(tous.length >= 35, tous.length + ' modèles');
  for (const d of tous) {
    assert.equal(pieces(meuble(d.id, {})), pieces(meuble(d.id)), d.name);
    const f = meuble(d.id, { ep: 0.03, haut: 'sans', ecrans: 'sans', lampe: false }), b = cadre(f), q = C.opt(f), nom = d.name.match(/(\d+) tiroirs/);
    [[b.min.x, -d.w / 2], [b.max.x, d.w / 2], [b.min.y, 0], [b.max.y, d.h], [b.min.z, -d.d / 2]].forEach(([a, x]) => proche(a, x, d.name));
    assert.ok(b.max.z > d.d / 2 - 0.012 && b.max.z < d.d / 2 + 0.03, d.name + ' : ' + b.max.z);
    if (nom) assert.equal(q.plats || q.nt * ((q.cg === 'tiroirs') + (q.cd === 'tiroirs')), +nom[1], d.name);
  }
});

test('tous les réglages se construisent et se dessinent, même sur un bureau minuscule', () => {
  const vus = [], ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => vus.push(...a.filter((x) => typeof x === 'number'))), set: (o, k, v) => ((o[k] = v), true) });
  const essai = (opt) => {
    for (const taille of [{}, { d: 1.4 }, { w: 0.02, d: 0.02, h: 0.02 }]) {
      const f = meuble(IKEA, opt, taille), b = cadre(f);
      assert.ok([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite), JSON.stringify(f));
      C.draw2d(ctx, f, 0.01);
      assert.ok(vus.every(Number.isFinite), JSON.stringify(f));
      vus.length = 0;
    }
  };
  for (const forme of valeurs('forme')) {
    for (const pieds of valeurs('pieds')) essai({ forme, pieds, voile: true, recul: true });
    for (const cg of valeurs('cg')) for (const cd of valeurs('cd')) for (const ouvert of [false, true]) essai({ forme, cg, cd, ouvert, plats: 2, lc: ouvert ? 0.8 : 0.4 });
    for (const haut of valeurs('haut')) for (const ecrans of valeurs('ecrans')) essai({ forme, haut, ecrans, lampe: true });
  }
  for (const poignees of valeurs('poignees')) essai({ poignees, cd: 'porte', plats: 1 });
});

test('passer un bureau en angle l’allonge vers la pièce, son dos reste contre le mur', () => {
  for (const [rot, axe] of [[0, 'y'], [90, 'x'], [180, 'y']]) {
    const f = M.addFurniture(IKEA, 3, 3), change = (v) => {
      const avant = C.opt(f).forme;
      f.opt = { ...f.opt, forme: v };
      regle('forme').effet(f, v, avant);
    };
    f.rot = rot;
    const mur = M.furnCorners(f)[0][axe];
    change('g');
    assert.deepEqual([f.w, f.d, mesures(f).pr], [1.4, 1.35, 0.65]);
    proche(M.furnCorners(f)[0][axe], mur, 'angle à ' + rot);
    change('d');
    assert.equal(f.d, 1.35);
    change('droit');
    assert.equal(f.d, 0.65);
    proche(M.furnCorners(f)[0][axe], mur, 'droit à ' + rot);
  }
});

test('le retour est du côté choisi, et se règle', () => {
  const l = C.get(ANGLE).params, prof = l.find((p) => p.label === 'Profondeur du plateau'), larg = l.find((p) => p.label === 'Largeur du retour'), f = meuble(ANGLE);
  assert.deepEqual([prof.get(C.opt(f), f), larg.get(C.opt(f), f), prof.set({}, 60), larg.set({}, 70)], [55, 55, { prof: 0.6 }, { lr: 0.7 }]);
  const creux = (opt, x, y) => C.get(ANGLE).creux(meuble(ANGLE, opt), x, y, C.get(ANGLE));
  assert.deepEqual([creux({}, 0.5, 0.5), creux({}, -0.5, 0.5), creux({}, 0.5, -0.5)], [true, false, false]);
  assert.deepEqual([creux({ forme: 'd' }, 0.5, 0.5), creux({ forme: 'd' }, -0.5, 0.5), creux({ forme: 'droit' }, 0.5, 0.5)], [false, true, false]);
});

test('les caissons laissent la place des jambes, et celui du retour regarde la chaise', () => {
  const m = mesures(meuble(IKEA, { cg: 'tiroirs', cd: 'porte', lc: 0.4 }));
  proche(m.xb - m.xa, 1.4 - 0.82, 'place des jambes');
  for (const [forme, cote] of [['g', -1], ['d', 1]]) {
    const f = (ouvert) => meuble(ANGLE, { forme, [forme === 'g' ? 'cg' : 'cd']: 'tiroirs', ouvert }), k = mesures(f(false)).caissons[0];
    assert.ok(k.retour && k.x * cote > 0 && k.z > 0);
    // ouvert, il ne dépasse ni du côté du mur ni devant
    const b = cadre(f(true));
    assert.ok(b.max.x < 0.77 && b.min.x > -0.77 && b.max.z < 0.72, [b.min.x, b.max.x, b.max.z].join());
  }
});

test('ouverts, les tiroirs avancent ; écrans et étagères s’ajoutent au-dessus du plateau', () => {
  const b = (opt) => cadre(meuble(IKEA, opt)), haut = (opt) => Math.round((b(opt).max.y - 0.73) * 100);
  assert.ok(b({ plats: 2, ouvert: true }).max.z > 0.325 + 0.4);
  assert.ok(b({ cd: 'tiroirs', ouvert: true }).max.z > 0.325 + 0.4);
  assert.ok(b({ cd: 'porte', ouvert: true }).max.z > 0.325 + 0.3);
  assert.equal(haut({ pieds: 't' }), 0);
  assert.ok(haut({ ecrans: '1' }) > 35 && haut({ ecrans: '1', haut: 'rehausse' }) > haut({ ecrans: '1' }));
  assert.ok(haut({ haut: 'etageres' }) > haut({ haut: 'etagere' }));
  assert.ok(b({ pieds: 'mural' }).min.y > 0.6);
});

test('des réglages abîmés sont ignorés, et un bureau réglé se garde dans « Mes meubles »', () => {
  assert.deepEqual(C.opt(meuble('desk', { forme: 'rond', cg: 4, nt: 'dix', ep: NaN, ouvert: 'oui' })).forme, 'droit');
  assert.deepEqual(C.couleurs({ type: 'desk' }, C.get('desk')), ['Plateau', 'Caisson']);
  const opt = { forme: 'd', prof: 0.65, cg: 'tiroirs', nt: 4, ecrans: '2' };
  Lib.put({ id: 'u_b', name: 'Le mien', base: 'desk', w: 1.6, d: 1.4, h: 0.75, color: '#ffffff', color2: '#222222', opt });
  const fichier = Lib.exportJSON(Lib.list());
  Lib.remove('u_b');
  Lib.importJSON(fichier);
  assert.deepEqual(Lib.list()[0].opt, opt);
  const { w, d, h } = C.get('u_b');
  assert.equal(pieces({ type: 'u_b', w, d, h }), pieces({ type: 'desk', w, d, h, opt }));
});
