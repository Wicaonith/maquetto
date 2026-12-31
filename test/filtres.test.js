// Filtres du catalogue : la pièce et l'enseigne de chaque modèle, la recherche par mots, le compte affiché dans les listes.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { S3D, C } = require('./outils.js');
const F = S3D.Filtres, liste = C.list();
const nomme = (nom) => liste.find((d) => d.name === nom) || assert.fail('introuvable : ' + nom);
const trouve = (f) => liste.filter((d) => F.convient(d, f));

test('chaque modèle a au moins une pièce connue et une enseigne', () => {
  const connues = new Set(F.PIECES.map((p) => p[0]));
  for (const d of liste) {
    const p = F.pieces(d);
    assert.ok(p.length && p.every((x) => connues.has(x)), d.name + ' : ' + p);
    assert.ok(F.enseigne(d), d.name);
  }
  for (const [id] of F.PIECES) assert.ok(trouve({ piece: id }).length, 'pièce vide : ' + id);
});

test('le nom du meuble précise sa rubrique', () => {
  const attendu = {
    'Table de chevet': ['chambre'], 'Bureau assis-debout': ['chambre', 'bureau'], 'NATURALE buffet 140': ['cuisine', 'salon'], 'ADA table ronde 120': ['cuisine'],
    'SENSEA NATURAL armoire de toilette 90': ['sdb'], 'NATERIAL LYRA table extensible 180': ['jardin'], 'HEMNES banc à chaussures 85': ['entree'], 'TÄRNÖ chaise de balcon': ['jardin'],
    'MAMMUT chaise enfant': ['enfant'], Sansevieria: ['deco'], 'KALLAX 77 × 147 debout': ['rangement'], 'Tapis de yoga 173 × 61': ['sport'], 'Étagère ouverte': ['structure'],
    'Écran 27 pouces': ['bureau'], 'Vidéoprojecteur au plafond': ['bureau', 'salon'], 'Presse à cuisses': ['sport'], 'Banc de musculation incliné': ['sport'],
  };
  for (const nom of Object.keys(attendu)) assert.deepEqual(F.pieces(nomme(nom)), attendu[nom], nom);
});

test('l’enseigne vient de la rubrique, ou de la marque écrite dans le nom', () => {
  assert.equal(F.enseigne(nomme('KIVIK canapé 3 places')), 'IKEA');
  assert.equal(F.enseigne(nomme('Canapé 3 places')), 'Sans marque');
  assert.equal(F.enseigne(nomme('Ballon de gym DOMYOS 65')), 'Decathlon');
  assert.equal(F.enseigne(nomme('Fauteuil de jeu Quersus VAOS.2.5 bleu saphir')), 'Quersus');
  assert.equal(F.enseigne(nomme('Tapis de yoga 173 × 61')), 'Sans marque');
});

test('un meuble sur mesure suit la forme dont il part, ou va partout', () => {
  assert.deepEqual(F.pieces({ custom: true, name: 'Le mien', base: 'sofa3' }), ['salon']);
  assert.deepEqual(F.pieces({ custom: true, name: 'Le mien', base: 'm_tv' }), ['salon']);
  assert.equal(F.pieces({ custom: true, name: 'Le mien', base: 'box' }).length, F.PIECES.length);
  assert.equal(F.pieces({ custom: true, name: 'Le mien', base: 'disparu' }).length, F.PIECES.length);
  assert.equal(F.enseigne({ custom: true, name: 'Le mien', base: 'box' }), 'Mes meubles');
});

test('la recherche et les deux filtres se combinent', () => {
  assert.equal(trouve({}).length, liste.length);
  assert.ok(trouve({ mots: '  Canapé BUT ' }).length > 5);
  assert.ok(trouve({ mots: 'canape but' }).every((d) => d.cat === 'bt_salon'));
  const r = trouve({ mots: 'table', piece: 'cuisine', enseigne: 'IKEA' });
  assert.ok(r.length > 5 && r.every((d) => d.cat === 'ik_repas'));
  assert.equal(trouve({ mots: 'zzz' }).length, 0);
});

test('les listes comptent ce qui reste, sans tenir compte de leur propre choix', () => {
  const f = { mots: '', piece: 'jardin', enseigne: 'IKEA' };
  const n = (champ, id) => F.choix(liste, f, champ).find((c) => c.id === id).n;
  assert.equal(n('piece', 'jardin'), trouve(f).length);
  assert.equal(n('enseigne', 'Leroy Merlin'), trouve({ piece: 'jardin', enseigne: 'Leroy Merlin' }).length);
  assert.equal(n('enseigne', 'BUT'), 0);
  assert.equal(n('piece', 'salon'), trouve({ piece: 'salon', enseigne: 'IKEA' }).length);
});
