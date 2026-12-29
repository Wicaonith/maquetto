// Appel à Claude pour l'import d'un meuble (photo) ou d'un plan (image).
// Commun au serveur en ligne (server.js) et à l'application de bureau (app/main.js).
'use strict';
const photo = require('../js/meuble-photo.js');

exports.imageValide = (image) => typeof image === 'string' && image.length >= 100 && image.length <= 3600000 && /^[A-Za-z0-9+/]+=*$/.test(image);
// une forme proposée à Claude : un identifiant simple et un nom court
const formeValide = (d) => !!d && typeof d.id === 'string' && /^[A-Za-z0-9_]{1,100}$/.test(d.id) && typeof d.name === 'string' && d.name.length <= 100;
// la liste des formes : de 1 à 150, toutes valides, sans trou
function formesValides(bases) {
  if (!Array.isArray(bases) || !bases.length || bases.length > 150) return false;
  for (const d of bases) if (!formeValide(d)) return false;
  return true;
}
// N'accepte qu'une image, une cote et la liste des formes : la demande à Claude est construite ici, pas par l'appelant.
exports.check = function (b, kind) {
  if (!b || typeof b !== 'object') return null;
  const { image, hint } = b, bases = kind === 'plan' ? [{ id: 'x', name: '' }] : b.bases;
  if (!exports.imageValide(image)) return null;
  if (hint != null && typeof hint !== 'string') return null;
  if (!formesValides(bases)) return null;
  return { image, hint: String(hint || '').replace(/\s+/g, ' ').slice(0, 200), bases: bases.map((d) => ({ id: d.id, name: d.name.replace(/\s+/g, ' ') })) };
};

// Renvoie { status, out, usage, model } ou { status, error }. Les erreurs de l'API (clé, débit, réseau) sont levées telles quelles.
exports.analyse = async function (client, Anthropic, model, input, kind) {
  const params = kind === 'plan' ? photo.planParams(model, input.image, input.hint) : photo.params(model, input.image, input.hint, input.bases);
  let msg;
  try {
    // si le modèle refuse la demande, l'API la repasse d'elle-même à un autre modèle
    msg = await client.beta.messages.create(Object.assign({ betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }, params));
  } catch (e) {
    if (!(e instanceof Anthropic.BadRequestError)) throw e;
    msg = await client.messages.create(params); // le repli n'est pas accepté pour ce modèle : demande simple
  }
  if (msg.stop_reason === 'refusal') return { status: 422, error: 'Claude n’a pas voulu analyser cette image. Essayez-en une autre.' };
  if (msg.stop_reason !== 'end_turn') return { status: 502, error: 'Réponse incomplète de Claude : réessayez.' };
  const blk = msg.content.find((c) => c.type === 'text');
  try {
    return { status: 200, out: JSON.parse(blk.text), usage: { input_tokens: msg.usage.input_tokens, output_tokens: msg.usage.output_tokens }, model: msg.model };
  } catch (e) {
    return { status: 502, error: 'Réponse illisible de Claude : réessayez.' };
  }
};
