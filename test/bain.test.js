// Meubles de salle de bain réglables : vasques, caisson, pose, miroir, colonne.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { M, C, Lib, neuf } = require('./outils.js');
const T = globalThis.THREE;

beforeEach(neuf);
const tous = C.list().filter((d) => d.sym === 'meubleVasque');
const regle = (k) => C.get('vanity').params.find((p) => p.k === k), calcule = (label) => C.get('vanity').params.find((p) => p.label === label);
const meuble = (type, opt, plus) => {
  const { w, d, h, elev } = C.get(type);
  return { type, w, d, h, elev, opt, ...plus };
};
const cadre = (f) => new T.Box3().setFromObject(C.build(f));
const pieces = (f) => {
  let n = 0;
  C.build(f).traverse((m) => (n += m.isMesh ? 1 : 0));
  return n;
};
const mesures = (f) => C.get(f.type).mesures(C.opt(f), f);
const proche = (a, b, dit) => assert.ok(Math.abs(a - b) < 0.02, dit + ' : ' + a + ' au lieu de ' + b);

test('les meubles vasques du catalogue se règlent, y compris ceux composés d’avance', () => {
  assert.ok(tous.length >= 24, tous.length + ' modèles');
  for (const id of ['g_meuble_vasque_moulee_80_et_miroir', 'g_meuble_140_a_deux_vasques_et_miroirs_ronds', 'g_meuble_vasque_95_avec_colonne', 'g_plan_de_toilette_bois_100_vasque_noire']) assert.equal(C.get(id).sym, 'meubleVasque', id);
});

test('au premier réglage, un meuble garde sa largeur, sa profondeur et la hauteur de son plan', () => {
  for (const d of tous) {
    assert.equal(pieces(meuble(d.id, {})), pieces(meuble(d.id)), d.name);
    const b = cadre(meuble(d.id, { vasques: 0, miroir: 'sans', colonne: 'sans', poignees: 'sans' }));
    proche(b.max.x - b.min.x, d.w, d.name);
    proche(b.max.z - b.min.z, d.d, d.name);
    proche(b.max.y, d.h, d.name);
  }
});

test('tous les réglages se construisent et se dessinent, même sur un meuble minuscule', () => {
  const vus = [], ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => vus.push(...a.filter((x) => typeof x === 'number'))), set: (o, k, v) => ((o[k] = v), true) });
  const essai = (opt) => {
    for (const taille of [{}, { w: 0.02, d: 0.02, h: 0.02 }, { w: 3 }]) {
      const f = meuble('vanity', opt, taille), b = cadre(f);
      assert.ok([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite), JSON.stringify(f));
      C.draw2d(ctx, f, 0.01);
      assert.ok(vus.every(Number.isFinite), JSON.stringify(f));
      vus.length = 0;
    }
  };
  const contenus = Object.keys(regle('int').cases.contenus), valeurs = (k) => regle(k).options.map(([v]) => v);
  for (const vasque of valeurs('vasque')) for (const robinet of valeurs('robinet')) for (const vasques of [0, 1, 3]) essai({ vasque, robinet, vasques, plan: 'corps' });
  for (const miroir of valeurs('miroir')) for (const colonne of valeurs('colonne')) for (const ouvert of [false, true]) for (const vasques of [0, 2]) essai({ miroir, colonne, ouvert, vasques });
  for (const pose of valeurs('pose')) for (const metal of valeurs('metal')) essai({ pose, metal, cols: 6, int: contenus, ouvert: true });
});

test('la vasque se décale sans sortir du plan, et chaque vasque a sa part', () => {
  const m = (opt) => mesures(meuble('vanity', opt, { w: 1.2 }));
  assert.equal(m({ dec: 0.2 }).xv[0], 0.2);
  const bout = m({ dec: 5 });
  assert.ok(bout.xv[0] > 0.2 && bout.xv[0] + bout.bw / 2 <= 0.6);
  assert.deepEqual(m({ vasques: 2 }).xv.map((x) => Math.round(x * 100)), [-30, 30]);
  assert.ok(m({ vasques: 3, lv: 1.4 }).bw < 0.4);
  assert.deepEqual(m({ vasques: 0 }).xv, []);
  assert.deepEqual(calcule('Largeur des vasques').set({}, 60), { lv: 0.6 });
  assert.equal(calcule('Largeur des vasques').get(C.opt(meuble('vanity', { lv: 0.6 })), meuble('vanity', {}, { w: 1.2 })), 60);
});

test('avec des pieds ou un socle, un meuble accroché descend au sol et son plan reste à la même hauteur', () => {
  const f = M.addFurniture('lm_sensea_remix_meuble_vasque_75', 1, 1), haut = f.h + f.elev;
  regle('pose').effet(f, 'mur');
  assert.ok(f.elev > 0);
  regle('pose').effet(f, 'socle');
  assert.deepEqual([f.elev, f.h], [0, haut]);
  regle('pose').effet(f, 'pieds');
  assert.equal(f.h, haut);
  // suspendu à cette hauteur, il laisse le vide sous lui ; posé, il touche le sol
  assert.ok(cadre(meuble('vanity', { pose: 'mur' })).min.y > 0.2);
  proche(cadre(meuble('vanity', { pose: 'socle' })).min.y, 0, 'socle');
  proche(cadre(meuble('vanity', { corps: 0.3, pose: 'mur' })).min.y, 0.85 - 0.025 - 0.3, 'caisson');
  assert.deepEqual(calcule('Hauteur du caisson').set({}, 30), { corps: 0.3 });
  assert.equal(calcule('Hauteur du caisson').get(C.opt(meuble('vanity', { corps: 0.3 })), meuble('vanity')), 30);
});

test('la colonne s’ajoute à côté du meuble, qui ne bouge pas', () => {
  for (const rot of [0, 90]) {
    const f = M.addFurniture('vanity', 2, 3);
    f.rot = rot;
    let avant = 'sans';
    const cote = (v) => {
      f.opt = { colonne: v };
      regle('colonne').effet(f, v, avant);
      avant = v;
      const m = mesures(f), c = (m.xa + m.xb) / 2; // milieu du plan, qui doit rester en place
      proche(m.l, 0.8, v);
      proche(f.x + (rot ? 0 : c), 2, v);
      proche(f.y + (rot ? c : 0), 3, v);
    };
    for (const v of ['d', 'g', 'sans', 'g', 'd', 'sans']) cote(v);
    assert.equal(f.w, 0.8);
  }
});

test('le contenu se choisit colonne par colonne', () => {
  const X = regle('int').cases, f = meuble('vanity', { cols: 3, int: ['t', '-'] }, { w: 1.5 }), q = C.opt(f);
  assert.deepEqual(X.mots(q, 3), ['t', '-', 'p']);
  assert.deepEqual(mesures(f).mots, ['t', '-', 'p']);
  assert.deepEqual(X.largeurs(q, f).map((l) => Math.round(l * 100)), [50, 50, 50]);
  assert.equal(X.zones(), 1);
  assert.deepEqual(X.modeles(), []);
  assert.match(X.avis(), /tabouret/);
  assert.deepEqual(calcule('Colonnes du caisson').set({}, 2), { cols: 2 });
  assert.equal(calcule('Colonnes du caisson').get(q, f), 3);
  // ouverts, les tiroirs sortent du meuble
  assert.ok(cadre(meuble('vanity', { int: ['d', 'd'], ouvert: true })).max.z > 0.24 + 0.25);
});

test('la couleur des pieds ne s’affiche que s’il y a des pieds', () => {
  assert.deepEqual(C.couleurs(meuble('vanity'), C.get('vanity')), ['Corps', 'Pieds']);
  assert.deepEqual(C.couleurs(meuble('vanity', { pose: 'mur' }), C.get('vanity')), ['Corps']);
  assert.deepEqual(C.couleurs(meuble('g_meuble_double_vasque'), C.get('g_meuble_double_vasque')), ['Meuble']);
});

test('des réglages abîmés sont ignorés, et un meuble réglé se garde dans « Mes meubles »', () => {
  assert.deepEqual(C.opt(meuble('vanity', { vasque: 'x', vasques: 'deux', int: 'd', dec: NaN })), C.opt(meuble('vanity')));
  assert.deepEqual(C.opt(meuble('vanity', { int: ['constructor', 4, 't'] })).int, ['d', 'd', 't']);
  const opt = { vasques: 2, vasque: 'rect', miroir: 'arm', int: ['t', 'p'] };
  Lib.put({ id: 'u_b', name: 'Le mien', base: 'vanity', w: 1.2, d: 0.5, h: 0.86, color: '#ffffff', color2: '#222222', opt });
  const fichier = Lib.exportJSON(Lib.list());
  Lib.remove('u_b');
  Lib.importJSON(fichier);
  assert.deepEqual(Lib.list()[0].opt, opt);
  const { w, d, h } = C.get('u_b');
  assert.equal(pieces({ type: 'u_b', w, d, h }), pieces({ type: 'vanity', w, d, h, opt }));
});
