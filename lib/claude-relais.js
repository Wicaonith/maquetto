// Appel à Claude pour l'import d'un meuble (photo) ou d'un plan (image).
// Commun au serveur en ligne (server.js) et à l'application de bureau (app/main.js).
'use strict';
const photo = require('../js/meuble-photo.js');
/** @import { Forme } from '../js/meuble-photo.js' */
/** @typedef {import('@anthropic-ai/sdk').Anthropic} Client un client du SDK de Claude */
/** @typedef {typeof import('@anthropic-ai/sdk').Anthropic} Sdk la classe du SDK, qui porte ses erreurs */
/** @typedef {{image: string, hint: string, bases: Forme[]}} Entree une demande contrôlée : la photo, la cote donnée, les formes proposées */

/** @param {unknown} image @returns {image is string} une image en base64, ni trop petite ni trop lourde */
exports.imageValide = (image) => typeof image === 'string' && image.length >= 100 && image.length <= 3600000 && /^[A-Za-z0-9+/]+=*$/.test(image);
/** Une forme proposée à Claude : un identifiant simple et un nom court. @param {any} d @returns {d is Forme} */
const formeValide = (d) => !!d && typeof d.id === 'string' && /^[A-Za-z0-9_]{1,100}$/.test(d.id) && typeof d.name === 'string' && d.name.length <= 100;
/** La liste des formes : de 1 à 150, toutes valides, sans trou. @param {unknown} bases @returns {bases is Forme[]} */
function formesValides(bases) {
  if (!Array.isArray(bases) || !bases.length || bases.length > 150) return false;
  for (const d of bases) if (!formeValide(d)) return false;
  return true;
}
/**
 * N'accepte qu'une image, une cote et la liste des formes : la demande à Claude est construite ici, pas par l'appelant.
 * @param {any} b ce que la page envoie @param {'plan' | 'meuble'} kind
 * @returns {?Entree} null si la demande est refusée
 */
exports.check = function (b, kind) {
  if (!b || typeof b !== 'object') return null;
  const { image, hint } = b, bases = kind === 'plan' ? [{ id: 'x', name: '' }] : b.bases;
  if (!exports.imageValide(image)) return null;
  if (hint != null && typeof hint !== 'string') return null;
  if (!formesValides(bases)) return null;
  return { image, hint: String(hint || '').replace(/\s+/g, ' ').slice(0, 200), bases: bases.map((d) => ({ id: d.id, name: d.name.replace(/\s+/g, ' ') })) };
};

/**
 * Renvoie { status, out, usage, model } ou { status, error }. Les erreurs de l'API (clé, débit, réseau) sont levées telles quelles.
 * @param {Client} client @param {Sdk} Anthropic @param {string} model @param {Entree} input @param {'plan' | 'meuble'} kind
 */
exports.analyse = async function (client, Anthropic, model, input, kind) {
  const params = kind === 'plan' ? photo.planParams(model, input.image, input.hint) : photo.params(model, input.image, input.hint, input.bases);
  let msg;
  try {
    // si le modèle refuse la demande, l'API la repasse d'elle-même à un autre modèle
    msg = await client.beta.messages.create(Object.assign({ betas: ['server-side-fallback-2026-07-01'], fallbacks: /** @type {const} */ ('default') }, params));
  } catch (e) {
    if (!(e instanceof Anthropic.BadRequestError)) throw e;
    msg = await client.messages.create(params); // le repli n'est pas accepté pour ce modèle : demande simple
  }
  if (msg.stop_reason === 'refusal') return { status: 422, error: 'Claude n’a pas voulu analyser cette image. Essayez-en une autre.' };
  // coupée, ou hors de la forme demandée (schema_enforcement_failed) : rien n'est à lire
  if (msg.stop_reason !== 'end_turn') return { status: 502, error: 'Réponse incomplète de Claude : réessayez.' };
  // le dernier bloc de texte : un bloc plus tôt peut porter un JSON inachevé
  const blk = msg.content.filter((c) => c.type === 'text').pop();
  try {
    // sans bloc de texte, JSON.parse échoue comme sur un texte illisible
    return { status: 200, out: JSON.parse(blk && blk.type === 'text' ? blk.text : ''), usage: { input_tokens: msg.usage.input_tokens, output_tokens: msg.usage.output_tokens }, model: msg.model };
  } catch (e) {
    return { status: 502, error: 'Réponse illisible de Claude : réessayez.' };
  }
};
