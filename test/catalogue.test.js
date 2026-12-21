// Chaque modèle du catalogue se construit, se dessine et tient dans les dimensions annoncées.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { C, Lib } = require('./outils.js');
const relais = require('../lib/claude-relais.js');
const T = globalThis.THREE;

const pose = (d) => ({ type: d.id, w: d.w, d: d.d, h: d.h });
const cadre = (d) => new T.Box3().setFromObject(C.build(pose(d)));
const ENSEIGNES = { conforama: /^cf_/, but: /^bt_/, leroymerlin: /^lm_/, castorama: /^ca_/, sport: /^sport$/ };
const enseigne = (d) => Object.keys(ENSEIGNES).find((e) => ENSEIGNES[e].test(d.cat));

test('chaque modèle a une rubrique, des dimensions et un symbole de plan', () => {
  const rubriques = new Set(C.cats.map((c) => c.id));
  for (const d of C.list()) {
    assert.ok(rubriques.has(d.cat), d.id);
    assert.ok(d.name && d.w > 0 && d.d > 0 && d.h > 0, d.id);
    assert.equal(typeof C.atelier.SYM[d.sym], 'function', d.id + ' : ' + d.sym);
  }
  for (const e of Object.keys(ENSEIGNES)) assert.ok(C.list().filter((d) => enseigne(d) === e).length > 15, e);
  for (const c of C.cats) if (c.id !== 'perso') assert.ok(C.list().some((d) => d.cat === c.id), 'rubrique vide : ' + c.id);
});

test('les modèles retirés ne sont plus proposés, mais les plans et les meubles qui s’en servent restent entiers', () => {
  const retires = C.retires(), proposes = new Set(C.list().map((d) => d.id));
  assert.equal(retires.length, 44);
  for (const d of retires) {
    assert.ok(!proposes.has(d.id) && C.get(d.id) === d, d.id);
    assert.equal(typeof C.atelier.SYM[d.sym], 'function', d.id);
  }
  Lib.importJSON(Lib.exportJSON([{ id: 'u_piano', name: 'Mon piano', base: 'm_piano', w: 0.9, d: 0.6, h: 0.9 }]));
  const mien = C.get('u_piano');
  assert.equal(mien.base, 'm_piano');
  assert.equal(mien.build, C.get('m_piano').build);
  assert.ok(C.customs().some((d) => d.id === 'u_piano'));
});

test('deux modèles ne peuvent pas porter le même identifiant', () => {
  const d = C.list()[0];
  assert.throws(() => C.atelier.def(d.id, 'Doublon', d.cat, 1, 1, 1), /deux fois/);
});

test('chaque modèle se construit en 3D et se dessine sur le plan', () => {
  const appels = [];
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => appels.push(...a.filter((x) => typeof x === 'number'))), set: (o, k, v) => ((o[k] = v), true) });
  for (const d of C.list().concat(C.retires())) {
    const b = cadre(d);
    if (!d.hole) assert.ok([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite), d.id);
    C.draw2d(ctx, pose(d), 0.01);
    assert.ok(appels.every(Number.isFinite), 'symbole de ' + d.id);
    appels.length = 0;
  }
});

test('l’import par photo propose les nouvelles silhouettes, dans la limite du relais', () => {
  const bases = C.photoBases(), ids = new Set(bases.map((d) => d.id));
  assert.ok(bases.length <= 150, bases.length + ' formes');
  // la liste entière doit passer le contrôle de l'application et du serveur, sinon aucune photo n'est analysée
  for (const d of bases) assert.ok(relais.check({ image: 'A'.repeat(400), bases: [{ id: d.id, name: d.name }] }), 'forme refusée : ' + d.id);
  assert.ok(relais.check({ image: 'A'.repeat(400), bases: bases.map((d) => ({ id: d.id, name: d.name })) }));
  assert.equal(bases.filter((d) => d.id.startsWith('g_')).length, 45, 'une forme choisie n’existe plus');
  assert.ok(ids.has('sofa3') && ids.has('g_piano_droit') && !ids.has('g_canape_4_places') && !ids.has('tremie'));
});

test('les modèles des enseignes, de sport et des rubriques générales remplissent leurs dimensions, sans en déborder', () => {
  // ce qui dépasse exprès du dessus : filet de ping-pong, vasque, baignoire ou lave-mains et leur robinet, évier, plan à langer, écrans et étagères d'un bureau
  const dessus = { pingpong: 0.16, vanity: 0.23, bath: 0.17, toilet: 0.13, evier2: 0.32, doubleVasque: 0.23, quart: 0.15, ilot: 0.12, cuisine: 0.27, meubleVasque: 0.23, commode: 0.12, bureau: 0.96 };
  for (const d of C.list().filter((x) => (enseigne(x) && !x.id.startsWith('m_')) || x.id.startsWith('g_'))) {
    const b = cadre(d), vu = (n) => d.name + ' : ' + n.map((x) => Math.round(x * 1000) / 10).join(' × ');
    const t = [b.max.x - b.min.x, b.max.z - b.min.z, b.max.y], miroir = (d.params || []).some((p) => p.k === 'miroir' && p.def !== 'sans');
    assert.ok(t[0] <= d.w + 0.03 && t[1] <= d.d + 0.05 && t[2] <= d.h + 0.02 + (miroir ? 1.25 : dessus[d.sym] || 0), 'déborde — ' + vu(t));
    assert.ok(t[0] >= d.w * 0.9 && t[1] >= d.d * 0.9 && t[2] >= d.h * 0.95, 'trop petit — ' + vu(t));
    assert.ok(Math.abs(b.min.y) < 0.01, 'pas au sol — ' + d.name);
  }
});
