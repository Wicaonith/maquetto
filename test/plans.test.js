// « Mes plans » : enregistrement, ouverture, copies, fichiers et pannes du stockage.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { S3D, M, stockage, neuf, rectangle } = require('./outils.js');
const Plans = S3D.Plans, CLE = 'simu3d.projet.v1';

// un magasin en mémoire, qui peut tomber en panne
function faux(contenu = {}) {
  const fiches = new Map(), plans = new Map();
  const m = {
    panne: false, ecritures: 0, fiches, plans,
    lister: async () => [...fiches.values()],
    lire: async (id) => (plans.has(id) ? { id, texte: plans.get(id) } : undefined),
    ecrire: async (f, texte) => {
      if (m.panne) throw new Error('plein');
      fiches.set(f.id, structuredClone(f));
      if (texte != null) {
        plans.set(f.id, texte);
        m.ecritures++;
      }
    },
    effacer: async (id) => {
      fiches.delete(id);
      plans.delete(id);
    },
  };
  return Object.assign(m, contenu);
}
const noms = () => Plans.liste().map((f) => f.nom);
let horloge = 1000;
const vraie = Date.now;
beforeEach(() => {
  Date.now = () => (horloge += 10);
  Plans.apercu = () => 'image';
  M.planId = null;
  M.imagesManquantes = false;
  neuf();
});
// repart d'une application fermée : la liste en mémoire est celle du magasin
async function demarrer(m, repris) {
  for (const f of Plans.liste()) await Plans.supprimer(f.id).catch(() => {});
  await Plans.demarrer(m, repris);
}
const plan = (nom, m = 4) => {
  M.load(M.blank());
  M.state.name = nom;
  rectangle(m, 3);
  M.commit();
};
test.after(() => {
  Date.now = vraie;
});

const sansEditeur = Plans.apercu();
test('sans magasin, le plan reste gardé sur l’ordinateur', async () => {
  assert.equal(sansEditeur, '');
  assert.equal(Plans.disponible(), false);
  await Plans.sauver();
  assert.deepEqual([Plans.liste(), Plans.enregistre()], [[], true]);
  stockage.refuse = () => true;
  M.commit();
  assert.equal(M.garde, '');
  assert.equal(Plans.enregistre(), false);
});

test('le premier démarrage range le plan ouvert, avec sa fiche', async () => {
  const m = faux();
  plan('Chez moi');
  M.addFurniture('pouf', 1, 1);
  M.commit();
  await Plans.demarrer(m, true);
  assert.equal(Plans.disponible(), true);
  const [f] = Plans.liste();
  assert.deepEqual([f.id, f.nom, f.meubles, f.apercu], [M.planId, 'Chez moi', 1, 'image']);
  assert.ok(Math.abs(f.surface - 3.8 * 2.8) < 0.01);
  assert.equal(m.plans.get(M.planId), M.exportJSON());
});

test('un changement s’enregistre tout seul, une fois pour toutes', async (t) => {
  const m = faux();
  await demarrer(m, true);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const n = m.ecritures, { modif } = Plans.liste()[0];
  M.state.name = 'A';
  M.commit();
  M.state.name = 'B';
  M.commit();
  t.mock.timers.tick(1000);
  await Plans.sauver(); // passe après l'écriture lancée par la minuterie, et n'a plus rien à écrire
  assert.equal(m.ecritures, n + 1);
  assert.equal(JSON.parse(m.plans.get(M.planId)).state.name, 'B');
  assert.ok(Plans.liste()[0].modif > modif);
});

test('un nouveau plan n’efface pas l’ancien, et on passe de l’un à l’autre', async () => {
  await demarrer(faux(), true);
  await Plans.renommer(M.planId, 'Premier');
  const premier = M.planId;
  await Plans.nouveau(() => plan('Second'));
  assert.deepEqual(noms(), ['Second', 'Premier']);
  const { modif } = Plans.liste()[1];
  await Plans.ouvrir(premier);
  assert.deepEqual([M.planId, M.state.name, M.walls.length], [premier, 'Premier', 0]);
  assert.deepEqual(noms(), ['Premier', 'Second']);
  assert.equal(Plans.liste()[0].modif, modif, 'ouvrir n’est pas modifier');
  await Plans.ouvrir(premier); // déjà ouvert
  await assert.rejects(Plans.ouvrir('absent'), /introuvable/);
  assert.equal(M.planId, premier);
});

test('un plan qui ne se charge pas laisse le plan ouvert en place', async () => {
  await demarrer(faux(), true);
  plan('Le mien');
  const id = M.planId, texte = M.exportJSON();
  await assert.rejects(Plans.importer('{"state":{"levels":[{"walls":[{"id":"x"}]}]}}'));
  await assert.rejects(Plans.importer('null'));
  await assert.rejects(Plans.nouveau(() => {
    M.state = M.blank(); // comme le relevé d'un plan sur une image, qui échouerait en route
    throw new Error('raté');
  }), /raté/);
  assert.deepEqual([M.planId, M.exportJSON()], [id, texte]);
  assert.equal(Plans.liste().length, 1);
});

test('dupliquer, renommer, supprimer', async () => {
  const m = faux();
  await demarrer(m, true);
  await Plans.renommer(M.planId, 'A');
  const a = M.planId, b = await Plans.dupliquer(a);
  assert.deepEqual(noms(), ['A', 'A (copie)']);
  assert.equal(M.planId, a, 'l’original reste ouvert');
  await Plans.renommer(b, 'B');
  assert.equal(JSON.parse(m.plans.get(b)).state.name, 'B');
  await Plans.supprimer(a);
  assert.deepEqual([M.planId, M.state.name, noms()], [b, 'B', ['B']]);
  const c = await Plans.dupliquer(b);
  await Plans.supprimer(c);
  assert.deepEqual([M.planId, noms()], [b, ['B']]);
  await Plans.supprimer(b);
  assert.deepEqual([noms(), m.plans.size], [['Mon appartement'], 1]);
});

// ------------------------------------------------------------------ reprise
test('au démarrage, la plus récente des deux écritures gagne', async () => {
  const m = faux();
  await demarrer(m, true);
  await Plans.renommer(M.planId, 'Dans le magasin');
  const id = M.planId, vieux = JSON.stringify({ id, date: 5, state: Object.assign(M.blank(), { name: 'Vieux' }), bgs: {} });
  // localStorage en retard, puis vide, puis en avance
  stockage.setItem(CLE, vieux);
  assert.equal(M.restore(), true);
  await Plans.demarrer(m, true);
  assert.equal(M.state.name, 'Dans le magasin');
  M.planId = null;
  M.load(M.blank());
  await Plans.demarrer(m, false);
  assert.deepEqual([M.planId, M.state.name], [id, 'Dans le magasin']);
  stockage.setItem(CLE, vieux.replace('"date":5', '"date":' + (horloge + 1e6)));
  M.restore();
  await Plans.demarrer(m, true);
  assert.equal(M.state.name, 'Vieux');
  assert.equal(JSON.parse(m.plans.get(id)).state.name, 'Vieux');
});

test('un plan abîmé dans le magasin n’empêche pas de démarrer', async () => {
  const m = faux();
  m.fiches.set('x', { id: 'x', nom: 'Abîmé', date: 1e9 });
  m.plans.set('x', '{coupé');
  plan('Affiché');
  await Plans.demarrer(m, false);
  assert.equal(M.state.name, 'Affiché');
});

test('des images trop lourdes pour localStorage sont retrouvées dans le magasin', async () => {
  const m = faux();
  await demarrer(m, true);
  stockage.refuse = (k, v) => v.length > 5000;
  M.setBg({ src: 'x'.repeat(9000), x: 0, y: 0, mpp: 1 });
  assert.equal(M.garde, 'sansImages');
  await Plans.sauver();
  assert.equal(Plans.enregistre(), true);
  M.bgs = {};
  assert.equal(M.restore(), true);
  assert.deepEqual([M.bg, M.imagesManquantes, M.garde], [null, true, 'sansImages']);
  await Plans.demarrer(m, true);
  assert.equal(M.bg.src.length, 9000);
  assert.equal(M.imagesManquantes, false);
  // et si le magasin a perdu ce plan, on continue sans elles
  M.restore();
  m.plans.clear();
  m.fiches.clear();
  await Plans.demarrer(m, true);
  assert.equal(M.bg, null);
});

test('quand rien ne peut être écrit, on le sait', async () => {
  const m = faux();
  await demarrer(m, true);
  let vu = 0;
  M.on('enregistre', () => vu++);
  m.panne = true;
  stockage.refuse = () => true;
  M.commit();
  await Plans.sauver();
  assert.equal(Plans.enregistre(), false);
  assert.ok(vu >= 2);
  m.panne = false;
  await Plans.sauver();
  assert.equal(Plans.enregistre(), true);
});

// ------------------------------------------------------------------ fichiers
test('un plan part dans un fichier et revient', async () => {
  await demarrer(faux(), true);
  await Plans.renommer(M.planId, 'A');
  const texte = await Plans.fichier(M.planId);
  assert.equal(texte, M.exportJSON());
  assert.deepEqual(await Plans.importer(texte), { ajoutes: 1, connus: 0, refuses: 0 });
  assert.deepEqual(noms(), ['A', 'A']);
});

test('tous les plans partent dans un fichier, et reviennent sans doublon', async () => {
  await demarrer(faux(), true);
  await Plans.renommer(M.planId, 'A');
  await Plans.nouveau(() => plan('B'));
  const texte = await Plans.toutExporter(), b = M.planId;
  await Plans.supprimer(b);
  assert.deepEqual(await Plans.importer(texte), { ajoutes: 1, connus: 1, refuses: 0 });
  assert.deepEqual(noms(), ['B', 'A']);
  const abime = JSON.parse(texte);
  abime.plans = [{ state: { levels: [{ walls: [{ id: 'x' }] }] } }];
  assert.deepEqual(await Plans.importer(JSON.stringify(abime)), { ajoutes: 0, connus: 0, refuses: 1 });
});
