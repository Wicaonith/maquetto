// Y a-t-il une version plus récente ? Demande à GitHub le numéro de la dernière, et n'envoie rien d'autre.
'use strict';
const DEPOT = 'Wicaonith/maquetto';
/** @type {{[systeme: string]: string}} le fichier à télécharger */
const FICHIERS = { win32: 'Maquetto.exe', darwin: 'Maquetto-mac.zip' };

/** @param {?string} [v] @returns {?number[]} les trois nombres d'une version, ou null si elle est illisible */
const lire = (v) => {
  const m = /^v?(\d{1,6})\.(\d{1,6})\.(\d{1,6})$/.exec(v || '');
  return m && m.slice(1).map(Number);
};
/** Vrai si la version a est plus récente que b ; faux si l'une des deux est illisible. @param {?string} [a] @param {?string} [b] */
function plusRecente(a, b) {
  const p = lire(a), q = lire(b);
  if (!p || !q) return false;
  const i = [0, 1, 2].find((k) => p[k] !== q[k]);
  return i !== undefined && p[i] > q[i];
}

/**
 * @param {(url: string, options: RequestInit) => Promise<Response>} chercher fetch, ou ce qui en tient lieu
 * @param {string} actuelle version installée @param {string} systeme process.platform
 * @returns {Promise<?{version: string, fichier: string, notes: string}>} null s'il n'y a rien de neuf, ou pas de réponse
 */
async function verifier(chercher, actuelle, systeme) {
  try {
    const r = await chercher('https://api.github.com/repos/' + DEPOT + '/releases/latest', { headers: { accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(10000) });
    if (!r.ok) return null;
    const tag = String((await r.json()).tag_name);
    if (!plusRecente(tag, actuelle)) return null;
    // les adresses sont écrites ici, jamais prises dans la réponse
    const page = 'https://github.com/' + DEPOT + '/releases', v = /** @type {number[]} */ (lire(tag)).join('.');
    return { version: v, notes: page + '/tag/v' + v, fichier: FICHIERS[systeme] ? page + '/latest/download/' + FICHIERS[systeme] : page + '/latest' };
  } catch (e) {
    return null; // pas d'Internet : on réessaiera au prochain lancement
  }
}

module.exports = { verifier, plusRecente };
