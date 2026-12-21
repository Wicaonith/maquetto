// Ce que partagent les tests des meubles : en poser un, le mesurer, le dessiner, le ranger dans « Mes meubles ».
'use strict';
const assert = require('node:assert/strict');
const { C, Lib } = require('./outils.js');
const T = globalThis.THREE;

// un meuble du plan, à la taille de son modèle ; `opt` : ses réglages, `plus` : le reste (une autre taille…)
const meuble = (type, opt, plus) => {
  const { w, d, h, elev } = C.get(type);
  return { type, w, d, h, elev, opt, ...plus };
};
// place qu'il prend en 3D
const cadre = (f) => new T.Box3().setFromObject(C.build(f));
// nombre de pièces du dessin
const pieces = (f) => {
  let n = 0;
  C.build(f).traverse((m) => (n += m.isMesh ? 1 : 0));
  return n;
};
const mesures = (f) => C.get(f.type).mesures(C.opt(f), f);

// réglage d'un modèle, par sa clé, ou par son libellé quand il est calculé ; valeurs d'une liste de choix
const reglage = (type, k) => C.get(type).params.find((p) => p.k === k && !p.cache) || C.get(type).params.find((p) => p.label === k);
const valeurs = (type, k) => reglage(type, k).options.map(([v]) => v);

// vérifie que le meuble se construit et se dessine sans nombre impossible ; rend son cadre
function dessinable(f, nom = JSON.stringify(f)) {
  const b = cadre(f), vus = [];
  // une trémie n'a rien à montrer en 3D : son cadre est vide
  if (!C.get(f.type).hole) assert.ok([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite), 'en 3D : ' + nom);
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => vus.push(...a.filter((x) => typeof x === 'number'))), set: (o, k, v) => ((o[k] = v), true) });
  C.draw2d(ctx, f, 0.01);
  assert.ok(vus.every(Number.isFinite), 'sur le plan : ' + nom);
  return b;
}
const MINUSCULE = { w: 0.02, d: 0.02, h: 0.02 };

// vérifie que des réglages survivent à « Mes meubles », à l'export et à l'import
function garde(base, opt) {
  const { w, d, h } = C.get(base);
  Lib.put({ id: 'u_essai', name: 'Le mien', base, w, d, h, color: '#ffffff', color2: '#222222', opt });
  const fichier = Lib.exportJSON(Lib.list());
  Lib.remove('u_essai');
  Lib.importJSON(fichier);
  assert.deepEqual(Lib.list()[0].opt, opt);
  assert.equal(pieces(meuble('u_essai')), pieces(meuble(base, opt)));
}

module.exports = { meuble, cadre, pieces, mesures, reglage, valeurs, dessinable, MINUSCULE, garde };
