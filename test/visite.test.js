// Visite à pied : murs, portes, escaliers et étages.
'use strict';
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict');
const { S3D, M, neuf, rectangle } = require('./outils.js');
const Vi = S3D.Visite;

beforeEach(neuf);
const presque = (a, b, e = 0.02) => assert.ok(Math.abs(a - b) < e, a + ' au lieu de ' + b);
// marche en ligne droite, par petits pas comme à l'écran
function marcher(p, dx, dy) {
  let q = Object.assign({ h: 0 }, p);
  for (let i = 0; i < 100; i++) q = Vi.avancer(q, dx / 100, dy / 100);
  return q;
}

test('un mur arrête à 20 cm, et on glisse le long', () => {
  rectangle(4, 4);
  M.commit();
  const p = marcher({ x: 2, y: 2 }, 0, -5);
  presque(p.x, 2);
  presque(p.y, 0.3);
  const q = marcher({ x: 2, y: 0.5 }, 1, -1);
  presque(q.x, 3);
  presque(q.y, 0.3);
  // dans un coin, on s'arrête
  const c = marcher({ x: 2, y: 2 }, 5, 5);
  presque(c.x, 3.7);
  presque(c.y, 3.7);
});

test('d’un seul grand pas, on ne saute pas par-dessus un mur', () => {
  rectangle(4, 4);
  M.commit();
  presque(Vi.avancer({ x: 2, y: 2, h: 0 }, 0, -10).y, 0.3);
});

test('on passe par une porte, pas par une fenêtre ni par un trou trop étroit', () => {
  rectangle(4, 4);
  M.addOpeningAt({ x: 2, y: 0 }, 'door', { w: 0.8 });
  M.addOpeningAt({ x: 0, y: 2 }, 'window', { w: 1.2 });
  M.addOpeningAt({ x: 4, y: 2 }, 'passage', { w: 0.35 });
  M.commit();
  presque(marcher({ x: 2, y: 2 }, 0, -4).y, -2);
  presque(marcher({ x: 2, y: 2 }, -4, 0).x, 0.3);
  assert.ok(marcher({ x: 2, y: 2 }, 4, 0).x < 3.9); // le nu du mur est à 3,9
});

test('parti de l’intérieur d’un mur, on en sort', () => {
  rectangle(4, 4);
  M.commit();
  assert.ok(marcher({ x: 2, y: 0 }, 0, 2).y > 1.9);
});

// deux niveaux de 2,50 m, dalle de 20 cm, un escalier droit de 3 m qui descend vers le bas de l'écran
function deuxNiveaux(tremie) {
  rectangle(4, 8);
  const e = M.addFurniture('stairs', 2, 4, { w: 1, d: 3, h: 2.7, opt: { marches: 15 } });
  M.commit();
  M.addLevel('copy');
  M.level.furniture = [];
  if (tremie) M.addFurniture('tremie', 2, 4, { w: 1, d: 3 });
  M.commit();
  return e;
}

test('on monte l’escalier et on le redescend', () => {
  for (const tremie of [true, false]) {
    neuf();
    deuxNiveaux(tremie);
    // la première marche est d'un côté ou de l'autre : on essaie les deux
    const essais = [[6.5, -5], [1.5, 5]].map(([y, dy]) => [marcher({ x: 2, y }, 0, dy), dy]);
    const [haut, dy] = essais.find(([p]) => p.h > 2) || [];
    assert.ok(haut, 'personne n’est arrivé en haut');
    presque(haut.h, 2.7);
    assert.equal(Vi.niveau(haut.h), 1);
    const bas = marcher(haut, 0, -dy);
    presque(bas.h, 0);
    assert.equal(Vi.niveau(bas.h), 0);
    // par l'arrière, on passe sous les marches hautes, et on s'arrête quand elles arrivent à la tête
    const [dessous] = essais.find(([p]) => p.h < 2);
    assert.equal(dessous.h, 0);
    assert.ok(dessous.y > 3 && dessous.y < 5, 'arrêté à ' + dessous.y);
  }
});

test('à l’étage, on ne tombe ni dans la trémie ni dehors', () => {
  deuxNiveaux(true);
  M.addOpeningAt({ x: 0, y: 1 }, 'door', { w: 0.9 });
  M.commit();
  const bord = marcher({ x: 0.8, y: 4, h: 2.7 }, 1.2, 0);
  assert.ok(bord.x < 1.55 && bord.h === 2.7, JSON.stringify(bord));
  const seuil = marcher({ x: 1, y: 1, h: 2.7 }, -3, 0);
  assert.ok(seuil.x > -0.01 && seuil.h === 2.7, JSON.stringify(seuil));
  assert.equal(Vi.sol({ x: 20, y: 20 }, 2.7), null);
  assert.equal(Vi.sol({ x: 20, y: 20 }, 0), 0);
  // au-dessus du vide, on peut encore bouger
  presque(marcher({ x: 20, y: 20, h: 2.7 }, 1, 0).x, 21);
});

test('sous une pente, on se baisse', () => {
  rectangle(4.2, 4.2);
  M.addFurniture('rampant', 2.1, 1.1, { w: 4, d: 2, h: 1.2, elev: 1.3 });
  M.commit();
  presque(Vi.yeux({ x: 2, y: 3.5, h: 0 }), 1.62);
  presque(Vi.yeux({ x: 2, y: 0.35, h: 0 }), 1.3 + 1.2 * 0.125 - 0.12);
  M.level.furniture[0].elev = 0.1;
  M.commit();
  presque(Vi.yeux({ x: 2, y: 0.35, h: 0 }), 0.5);
});

test('un plan vide se parcourt aussi', () => {
  const p = marcher({ x: 0, y: 0 }, 3, 4);
  presque(p.x, 3);
  presque(p.y, 4);
  assert.equal(Vi.niveau(p.h), 0);
});
