// Lits réglables : matelas, encombrement, dessous, linge.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { M, C, Lib, neuf } = require('./outils.js');
const T = globalThis.THREE;

beforeEach(neuf);
const tous = C.list().filter((d) => d.sym === 'lit');
const regle = (k) => C.get('bed160').params.find((p) => p.k === k), valeurs = (k) => regle(k).options.map(([v]) => v);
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
const proche = (a, b, dit) => assert.ok(Math.abs(a - b) < 0.031, dit + ' : ' + a + ' au lieu de ' + b);
// choisit un réglage comme le fait le panneau
const choisir = (f, k, v) => {
  const avant = C.opt(f)[k];
  f.opt = { ...f.opt, [k]: v };
  regle(k).effet(f, String(v), avant);
};

test('le matelas de chaque modèle est celui de son nom', () => {
  assert.ok(tous.length >= 36, tous.length + ' modèles');
  for (const d of tous) {
    const nom = d.name.match(/(\d+)\s*×\s*(\d+)$/), m = mesures(meuble(d.id));
    if (nom) assert.deepEqual([Math.round(m.mw * 100), Math.round(m.md * 100)], [+nom[1], +nom[2]], d.name);
  }
});

test('au premier réglage, un lit garde sa place et sa taille', () => {
  for (const d of tous) {
    assert.equal(pieces(meuble(d.id, {})), pieces(meuble(d.id)), d.name);
    const b = cadre(meuble(d.id, { ep: 0.18, chevets: C.opt({ type: d.id }).chevets }));
    proche(b.max.x - b.min.x, d.w, d.name);
    proche(b.max.z - b.min.z, d.d, d.name);
    proche(b.min.y, 0, d.name);
    if (d.h > 0.7) proche(b.max.y, d.h, d.name);
  }
});

test('tous les réglages se construisent et se dessinent, même sur un lit minuscule', () => {
  const vus = [], ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => vus.push(...a.filter((x) => typeof x === 'number'))), set: (o, k, v) => ((o[k] = v), true) });
  const essai = (opt) => {
    for (const taille of [{}, { w: 0.02, d: 0.02, h: 0.02 }]) {
      const f = meuble('bed160', opt, taille), b = cadre(f);
      assert.ok([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite), JSON.stringify(f));
      C.draw2d(ctx, f, 0.01);
      assert.ok(vus.every(Number.isFinite), JSON.stringify(f));
      vus.length = 0;
    }
  };
  for (const sous of valeurs('sous')) for (const cote of valeurs('cote')) for (const ouvert of [false, true]) for (const sens of ['g', 'd']) essai({ sous, cote, ouvert, sens, nt: 3 });
  for (const tete of valeurs('tete')) for (const pied of valeurs('pied')) for (const chevets of valeurs('chevets')) essai({ tete, pied, chevets, ctete: 'couette' });
  for (const linge of valeurs('linge')) for (const plaid of valeurs('plaid')) for (const barriere of valeurs('barriere')) essai({ linge, plaid, barriere, oreillers: 2, deco: 5, haut: 1.1, ep: 0.4 });
});

test('changer de matelas ajuste le lit, dont la tête reste contre son mur', () => {
  for (const rot of [0, 90, 180]) {
    const f = M.addFurniture('bed160', 3, 3);
    f.rot = rot;
    const mur = () => M.furnCorners(f)[0], tient = (dit) => {
      const p = mur(), axe = rot === 90 ? 'x' : 'y'; // l'axe perpendiculaire au mur
      proche(p[axe], depart[axe], dit + ' à ' + rot + '°');
    }, depart = mur();
    choisir(f, 'larg', 1.4);
    proche(f.w, 1.5, 'cadre de 140');
    assert.equal(mesures(f).mw, 1.4);
    choisir(f, 'long', 1.9);
    assert.equal(mesures(f).md, 1.9);
    tient('longueur');
    choisir(f, 'tete', 'niches');
    assert.equal(mesures(f).md, 1.9);
    proche(f.d, 2.18, 'tête à rangements');
    tient('tête');
    choisir(f, 'pied', 'haut');
    assert.equal(mesures(f).md, 1.9);
    choisir(f, 'larg', 0);
    assert.equal(mesures(f).mw, 1.4);
  }
});

test('des chevets élargissent le lit, les enlever lui rend sa largeur', () => {
  for (const larg of [0, 1.4]) {
    const f = M.addFurniture('bed160', 3, 3);
    if (larg) choisir(f, 'larg', larg);
    const w = f.w, mw = mesures(f).mw;
    choisir(f, 'chevets', 'mur');
    proche(f.w, w + 0.9, 'avec chevets');
    assert.equal(mesures(f).mw, mw);
    choisir(f, 'chevets', 'sol');
    proche(f.w, w + 0.9, 'autres chevets');
    choisir(f, 'chevets', 'sans');
    proche(f.w, w, 'sans chevets');
    assert.equal(mesures(f).mw, mw);
  }
});

test('sans tête, la hauteur du meuble est celle du couchage', () => {
  const f = M.addFurniture('bed160', 3, 3);
  choisir(f, 'tete', 'sans');
  assert.equal(f.h, 0.62);
  choisir(f, 'tete', 'capitonne');
  assert.equal(f.h, 1);
});

test('tiroirs, lit gigogne et coffre prennent leur place quand on les ouvre', () => {
  const b = (opt) => cadre(meuble('bed160', { ouvert: true, ...opt }));
  assert.ok(b({ sous: 'tiroirs', cote: 'd' }).max.x > 0.85 + 0.4 && b({ sous: 'tiroirs', cote: 'd' }).min.x > -0.9);
  assert.ok(b({ sous: 'tiroirs', cote: 'g' }).min.x < -0.85 - 0.4);
  assert.ok(b({ sous: 'tiroirs', cote: 'p' }).max.z > 1.05 + 0.4);
  assert.ok(b({ sous: 'gigogne', sens: 'd' }).max.x > 0.85 + 0.85);
  assert.ok(b({ sous: 'gigogne', sens: 'g' }).min.x < -0.85 - 0.85);
  assert.ok(b({ sous: 'coffre' }).max.y > 1.15);
  // sur pieds, il n'y a rien à ouvrir
  assert.ok(b({}).max.x < 0.9);
});

test('on clique au travers du vide devant les chevets', () => {
  const creux = (opt, x, y) => C.get('bed160').creux(meuble('bed160', opt, { w: 2.6 }), x, y, C.get('bed160'));
  assert.equal(creux({ chevets: 'sol' }, 1.2, 0.5), true);
  assert.equal(creux({ chevets: 'sol' }, 1.2, -0.8), false);
  assert.equal(creux({ chevets: 'sol' }, 0, 0.5), false);
  assert.equal(creux({}, 1.2, 0.5), false);
});

test('les couleurs du lit à chevets restent dans leur ordre', () => {
  const l = (id) => C.couleurs(meuble(id), C.get(id));
  assert.deepEqual(l('bed160'), ['Couette', 'Cadre']);
  assert.deepEqual(l('bt_ricciano_lit_coffre_a_chevets_160_200'), ['Cadre', 'Couette']);
});

test('des réglages abîmés sont ignorés, et un lit réglé se garde dans « Mes meubles »', () => {
  assert.deepEqual(C.opt(meuble('bed160', { larg: 1.55, sous: 'x', oreillers: 'deux', haut: NaN })), C.opt(meuble('bed160')));
  const opt = { sous: 'coffre', tete: 'capitonne', larg: 1.4, deco: 2 };
  Lib.put({ id: 'u_l', name: 'Le mien', base: 'bed160', w: 1.5, d: 2.1, h: 1.1, color: '#ffffff', color2: '#222222', opt });
  const fichier = Lib.exportJSON(Lib.list());
  Lib.remove('u_l');
  Lib.importJSON(fichier);
  assert.deepEqual(Lib.list()[0].opt, opt);
  const { w, d, h } = C.get('u_l');
  assert.equal(pieces({ type: 'u_l', w, d, h }), pieces({ type: 'bed160', w, d, h, opt }));
});
