// Meubles de salle de bain réglables : vasques, caisson, pose, miroir, colonne.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { M, C, neuf, presque } = require('./outils.js');
const { meuble, cadre, pieces, mesures, reglage, valeurs, dessinable, MINUSCULE, garde } = require('./meubles.js');

beforeEach(neuf);
const tous = C.list().filter((d) => d.sym === 'meubleVasque');
const regle = (k) => reglage('vanity', k);
const proche = (a, b, dit) => presque(a, b, dit, 0.02);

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
  const essai = (opt) => [{}, MINUSCULE, { w: 3 }].forEach((taille) => dessinable(meuble('vanity', opt, taille)));
  const contenus = Object.keys(regle('int').cases.contenus), de = (k) => valeurs('vanity', k);
  for (const vasque of de('vasque')) for (const robinet of de('robinet')) for (const vasques of [0, 1, 3]) essai({ vasque, robinet, vasques, plan: 'corps' });
  for (const miroir of de('miroir')) for (const colonne of de('colonne')) for (const ouvert of [false, true]) for (const vasques of [0, 2]) essai({ miroir, colonne, ouvert, vasques });
  for (const pose of de('pose')) for (const metal of de('metal')) essai({ pose, metal, cols: 6, int: contenus, ouvert: true });
});

test('la vasque se décale sans sortir du plan, et chaque vasque a sa part', () => {
  const m = (opt) => mesures(meuble('vanity', opt, { w: 1.2 }));
  assert.equal(m({ dec: 0.2 }).xv[0], 0.2);
  const bout = m({ dec: 5 });
  assert.ok(bout.xv[0] > 0.2 && bout.xv[0] + bout.bw / 2 <= 0.6);
  assert.deepEqual(m({ vasques: 2 }).xv.map((x) => Math.round(x * 100)), [-30, 30]);
  assert.ok(m({ vasques: 3, lv: 1.4 }).bw < 0.4);
  assert.deepEqual(m({ vasques: 0 }).xv, []);
  assert.deepEqual(regle('Largeur des vasques').set({}, 60), { lv: 0.6 });
  assert.equal(regle('Largeur des vasques').get(C.opt(meuble('vanity', { lv: 0.6 })), meuble('vanity', {}, { w: 1.2 })), 60);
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
  assert.deepEqual(regle('Hauteur du caisson').set({}, 30), { corps: 0.3 });
  assert.equal(regle('Hauteur du caisson').get(C.opt(meuble('vanity', { corps: 0.3 })), meuble('vanity')), 30);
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
  assert.match(X.avis(), /laisse de la place/);
  assert.deepEqual(regle('Colonnes du caisson').set({}, 2), { cols: 2 });
  assert.equal(regle('Colonnes du caisson').get(q, f), 3);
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
  garde('vanity', opt);
});
