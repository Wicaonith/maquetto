// Copies automatiques des plans, dans Documents : un fichier par jour d'utilisation.
'use strict';
const fs = require('fs'), path = require('path');
const NOM = /^Copie_(\d{4}-\d{2})-\d{2}\.maquetto-plans\.json$/, JOURS = 10, MOIS = 12;

/**
 * Les dix dernières, et la dernière de chaque mois sur un an : une perte qu'on remarque tard se rattrape encore.
 * @param {string[]} noms @returns {Set<string>}
 */
function aGarder(noms) {
  const l = noms.filter((n) => NOM.test(n)).sort().reverse(), mois = new Map();
  for (const n of l) {
    const am = /** @type {RegExpMatchArray} */ (n.match(NOM))[1]; // l'année et le mois
    if (!mois.has(am)) mois.set(am, n);
  }
  return new Set(l.slice(0, JOURS).concat([...mois.values()].slice(0, MOIS)));
}

/**
 * Écrit la copie du jour. Rien n'est écrit si la dernière copie contient déjà la même chose.
 * @param {string} dossier @param {unknown} texte ce que la page envoie : le texte de « Mes plans » @param {Date} [maintenant]
 * @returns {{ok: boolean, dossier: string, date: number}} date de la dernière copie
 */
function ecrire(dossier, texte, maintenant = new Date()) {
  if (typeof texte !== 'string' || !texte.startsWith('{"app":"maquetto-plans"')) throw new Error('Copie illisible');
  fs.mkdirSync(dossier, { recursive: true });
  const lister = () => fs.readdirSync(dossier).filter((n) => NOM.test(n)).sort();
  const avant = lister().pop();
  if (avant && fs.readFileSync(path.join(dossier, avant), 'utf8') === texte) return { ok: true, dossier, date: fs.statSync(path.join(dossier, avant)).mtimeMs };
  const deux = (/** @type {number} */ n) => String(n).padStart(2, '0');
  const nom = 'Copie_' + maintenant.getFullYear() + '-' + deux(maintenant.getMonth() + 1) + '-' + deux(maintenant.getDate()) + '.maquetto-plans.json';
  // à côté, puis renommé : une coupure ne laisse pas une copie à moitié écrite à la place de la bonne
  const provisoire = path.join(dossier, nom + '.tmp');
  fs.writeFileSync(provisoire, texte);
  fs.renameSync(provisoire, path.join(dossier, nom));
  const noms = lister(), garder = aGarder(noms);
  for (const n of noms) if (!garder.has(n)) fs.rmSync(path.join(dossier, n), { force: true });
  return { ok: true, dossier, date: maintenant.getTime() };
}

module.exports = { ecrire, aGarder };
