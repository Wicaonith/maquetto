// « Mes groupes » : ranger, reposer, et reprendre d'un fichier.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { S3D, M, C, Lib, stockage, signaler, neuf, presque } = require('./outils.js');
const G = S3D.Groupes, CLE = 'maquetto.groupes.v1';

beforeEach(() => {
  neuf();
  signaler('storage', { key: CLE });
});
// une table et sa chaise, loin de l'origine
function duo() {
  const l = [M.addFurniture('table4', 5, 5), M.addFurniture('chair', 5, 6, { rot: 180 })];
  M.commit();
  return l;
}

test('un groupe rangé se repose ailleurs, groupé', () => {
  assert.equal(G.ajouter('Repas', duo()), true);
  const [g] = G.list(), t = G.taille(g);
  assert.deepEqual([g.nom, g.meubles.length, G.get(g.id), G.get('absent')], ['Repas', 2, g, null]);
  presque(t.w, 1.6);
  presque(t.d, 0.45 + 1 + 0.25);
  presque(t.h, 0.88);
  M.load(M.blank());
  M.poserEnsemble(g, { x: 1, y: 1 }, true);
  const b = M.furnBox(M.furniture);
  presque((b.x0 + b.x1) / 2, 1);
  presque((b.y0 + b.y1) / 2, 1);
  assert.equal(M.estGroupe(M.selFurn()), true);
  presque(M.furniture[1].y - M.furniture[0].y, 1);
});

test('la liste est gardée, renommée, vidée', () => {
  G.ajouter('A', duo());
  const { id } = G.list()[0];
  assert.equal(G.renommer(id, 'B'), true);
  signaler('storage', { key: 'autre' });
  signaler('storage', { key: CLE });
  assert.equal(G.get(id).nom, 'B');
  G.retirer(id);
  assert.equal(JSON.parse(stockage.getItem(CLE)).length, 0);
  stockage.refuse = () => true;
  assert.equal(G.ajouter('C', duo()), false);
  assert.equal(G.list().length, 1, 'gardé en mémoire');
  stockage.refuse = () => false;
  for (const v of ['{coupé', '{}']) {
    stockage.setItem(CLE, v);
    signaler('storage', { key: CLE });
    assert.deepEqual(G.list(), []);
  }
});

test('un meuble sur mesure reste connu de son groupe', () => {
  Lib.put({ id: 'u_coffre', name: 'Coffre', base: 'box', w: 1, d: 1, h: 1, color: '#ffffff' });
  G.ajouter('Coffres', [M.addFurniture('u_coffre', 0, 0), M.addFurniture('u_coffre', 2, 0)]);
  assert.equal(G.list()[0].custom.length, 1);
  Lib.remove('u_coffre');
  M.load(M.blank());
  assert.equal(C.get('u_coffre').name, 'Coffre');
  M.poserEnsemble(G.list()[0], { x: 0, y: 0 }, true);
  assert.equal(M.state.custom[0].name, 'Coffre', 'le plan reste complet');
  assert.notEqual(M.state.custom[0], G.list()[0].custom[0]);
});

test('un escalier rangé avec sa trémie la garde', () => {
  const e = M.addFurniture('stairs', 2, 2), t = M.addFurniture('tremie', 2, 2, { escalier: e.id });
  G.ajouter('Escalier', [e, t]);
  M.poserEnsemble(G.list()[0], { x: 0, y: 0 }, true);
  const [e2, t2] = M.selFurn();
  assert.equal(t2.escalier, e2.id);
});

test('les groupes d’un fichier sont vérifiés, et jamais doublés', () => {
  G.ajouter('Repas', duo());
  const [g] = G.list(), copie = JSON.parse(JSON.stringify(g));
  assert.equal(G.importer([copie]), 0);
  copie.nom = 'Autre';
  assert.equal(G.importer([copie, null, {}, { meubles: [null, { type: 'inconnu' }] }]), 1);
  assert.notEqual(G.list()[1].id, g.id);
  assert.equal(G.importer(undefined), 0);
  // un fichier trafiqué : valeurs ramenées dans leurs bornes, champs inconnus jetés
  assert.equal(G.importer([{ id: '../x', meubles: [{ id: '<b>', type: 'dresser', x: 1e9, y: 'a', rot: 5, w: -4, h: 1, color: 'red', color2: '#AABBCC', name: 'x'.repeat(200), lock: true, opt: { pose: 'sol', z: 1 }, mal: 1 }] }]), 1);
  const x = G.list()[2], f = x.meubles[0];
  assert.match(x.id, /^grp_\w+$/);
  assert.match(f.id, /^\w+$/);
  assert.deepEqual([x.nom, f.x, f.y, f.w, f.color, f.color2, f.name.length, f.lock, f.opt, f.mal], ['Groupe', 50, 0, 0.01, undefined, '#aabbcc', 80, true, { pose: 'sol' }, undefined]);
});
