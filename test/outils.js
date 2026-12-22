// Charge les scripts de la page sous Node, avec un faux navigateur et le vrai catalogue.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const racine = path.join(__dirname, '..');

// ---- stockage du navigateur ; `refuse` simule un stockage plein ou bloqué
const memoire = new Map();
const stockage = {
  refuse: () => false,
  getItem: (k) => (memoire.has(k) ? memoire.get(k) : null),
  setItem(k, v) {
    if (stockage.refuse(k, String(v))) throw new Error('stockage plein');
    memoire.set(k, String(v));
  },
  removeItem: (k) => memoire.delete(k),
  clear() {
    memoire.clear();
    stockage.refuse = () => false;
  },
};
const ecouteurs = {};
const poser = (nom, value) => Object.defineProperty(globalThis, nom, { value, configurable: true, writable: true });
poser('window', globalThis);
poser('localStorage', stockage);
poser('addEventListener', (nom, f) => (ecouteurs[nom] = ecouteurs[nom] || []).push(f));
poser('Image', class {
  set src(v) {
    this.url = v;
    if (this.onload) this.onload();
  }
});

vm.runInThisContext(fs.readFileSync(path.join(racine, 'vendor/three.bundle.js'), 'utf8'), { filename: 'three.bundle.js' });
// les mêmes scripts que la page, dans le même ordre, jusqu'à l'éditeur : la suite a besoin d'un vrai navigateur
const scripts = [...fs.readFileSync(path.join(racine, 'index.html'), 'utf8').matchAll(/<script src="(js\/[^"]+)"/g)].map((m) => m[1]);
for (const f of scripts.slice(0, scripts.indexOf('js/editor2d.js'))) require('../' + f);
const S3D = globalThis.S3D, U = S3D.U, M = S3D.Model;

// un plan vide, sans historique ni bibliothèque
function neuf() {
  stockage.clear();
  signaler('storage', { key: 'simu3d.biblio.v1' });
  M.load(M.blank());
}
const signaler = (nom, e) => (ecouteurs[nom] || []).forEach((f) => f(e));

// contour fermé de murs passant par les points donnés, en mètres
function contour(points, opts) {
  return points.map((p, i) => {
    const q = points[(i + 1) % points.length];
    return M.addWall({ x: p[0], y: p[1] }, { x: q[0], y: q[1] }, Object.assign({ t: 0.2 }, opts));
  });
}
// pièce rectangulaire dont les murs ont leur axe de (x, y) à (x + w, y + h)
const rectangle = (w, h, x = 0, y = 0, opts) => contour([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], opts);
// position réelle du centre d'une ouverture
const position = (o) => {
  const w = M.wallById(o.wall);
  return U.add(w.a, U.mul(M.wallDir(w), o.pos));
};
const presque = (reel, attendu, message, ecart = 0.002) => {
  if (!(Math.abs(reel - attendu) <= ecart)) throw new Error((message ? message + ' : ' : '') + reel + ' au lieu de ' + attendu);
};

module.exports = { S3D, U, M, C: S3D.Catalog, Lib: S3D.Lib, stockage, signaler, neuf, contour, rectangle, position, presque };
