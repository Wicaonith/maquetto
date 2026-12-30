// Serveur de Maquetto pour une mise en ligne : sert le site et relaie vers Claude l'import d'un meuble d'après une photo
// et l'import d'un plan d'après une image.
// La clé API reste ici, dans la variable d'environnement ANTHROPIC_API_KEY ; elle n'est jamais envoyée aux visiteurs.
//
//   npm install
//   ANTHROPIC_API_KEY=… node server.js
//
// Réglages (variables d'environnement) :
//   PORT                 port d'écoute (5173 par défaut)
//   HOST                 adresse d'écoute (127.0.0.1 par défaut : à mettre derrière un proxy ; 0.0.0.0 pour écouter directement)
//   SIMU3D_PROXY=1       le serveur est derrière un proxy de confiance : l'adresse du visiteur est lue dans X-Forwarded-For
//   SIMU3D_MODELE        modèle Claude (claude-opus-5-6 par défaut)
//   SIMU3D_MAX_PAR_IP    analyses par visiteur et par jour (10 par défaut)
//   SIMU3D_MAX_PAR_JOUR  analyses par jour, tous visiteurs confondus (100 par défaut)
// Sans ANTHROPIC_API_KEY, le site est servi sans relais : chacun saisit sa propre clé (ou le mot de passe de js/cle-protegee.js).
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const relais = require('./lib/claude-relais.js');
/** @import { Client, Sdk } from './lib/claude-relais.js' */

const root = __dirname, port = Number(process.env.PORT) || 5173, host = process.env.HOST || '127.0.0.1';
const MODEL = process.env.SIMU3D_MODELE || 'claude-opus-5-6';
const MAX_IP = Number(process.env.SIMU3D_MAX_PAR_IP) || 10, MAX_DAY = Number(process.env.SIMU3D_MAX_PAR_JOUR) || 100;
const BEHIND_PROXY = process.env.SIMU3D_PROXY === '1';
const MAX_BODY = 4 * 1024 * 1024;

// le client Claude et la classe du SDK ; null sans clé : le paquet n'est alors pas chargé
/** @type {?{client: Client, Anthropic: Sdk}} */
let claude = null;
if (process.env.ANTHROPIC_API_KEY) {
  const sdk = require('@anthropic-ai/sdk'), Anthropic = sdk.default || sdk;
  claude = { client: new Anthropic(), Anthropic }; // lit ANTHROPIC_API_KEY
}

// ---- limites d'usage, en mémoire, remises à zéro chaque jour
let day = '', total = 0, perIp = new Map();
/** Compte une demande de plus pour cette adresse ; rend le message de refus si une limite du jour est atteinte, sinon null. @param {string} ip */
function allow(ip) {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    total = 0;
    perIp = new Map();
  }
  if (total >= MAX_DAY) return 'La limite d’imports du jour est atteinte. Réessayez demain.';
  const n = perIp.get(ip) || 0;
  if (n >= MAX_IP) return 'Vous avez atteint votre limite d’imports du jour. Réessayez demain.';
  total++;
  perIp.set(ip, n + 1);
  return null;
}
/** Le proxy ajoute l'adresse réelle à la fin ; ce qui précède vient du visiteur, qui peut l'inventer. @param {http.IncomingMessage} req */
const ipOf = (req) => (BEHIND_PROXY && (String(req.headers['x-forwarded-for'] || '').split(',').pop() || '').trim()) || req.socket.remoteAddress || '?';

/** @param {http.ServerResponse} res @param {number} status @param {object} obj */
const json = (res, status, obj) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
};
/** Lit le corps de la demande en entier ; échoue s'il dépasse MAX_BODY. @param {http.IncomingMessage} req @returns {Promise<string>} */
const readBody = (req) => new Promise((ok, ko) => {
  /** @type {Buffer[]} */
  const parts = [];
  let size = 0;
  req.on('data', (c) => {
    size += c.length;
    if (size > MAX_BODY) {
      ko(new Error('trop gros'));
      req.destroy();
    } else parts.push(c);
  });
  req.on('end', () => ok(Buffer.concat(parts).toString('utf8')));
  req.on('error', ko);
});

/** La demande vient-elle de la page servie ici ? Sans en-tête Origin, oui. @param {http.IncomingMessage} req */
function memeOrigine(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  let h = '';
  try {
    h = new URL(origin).host;
  } catch (e) { /* origine illisible */ }
  return h === req.headers.host;
}
/** Note dans le journal pourquoi Claude n'a pas répondu : la page, elle, n'en reçoit pas le détail. @param {any} e l'erreur levée @param {Sdk} Anthropic */
function noterErreur(e, Anthropic) {
  if (e instanceof Anthropic.AuthenticationError) console.error('Maquetto : clé API refusée par Claude');
  else if (e instanceof Anthropic.RateLimitError) console.error('Maquetto : limite de débit Claude atteinte');
  else if (e instanceof Anthropic.APIError) console.error('Maquetto : erreur Claude ' + e.status + ' : ' + e.message);
  else console.error('Maquetto : ' + (e && e.message));
}
/**
 * Relaie une analyse de photo vers Claude, après les contrôles : même origine, JSON, photo lisible, limites du jour.
 * @param {http.IncomingMessage} req @param {http.ServerResponse} res @param {'plan' | 'meuble'} kind
 */
async function relay(req, res, kind) {
  if (!claude) return json(res, 404, { error: 'Relais non configuré.' });
  if (!memeOrigine(req)) return json(res, 403, { error: 'Demande refusée.' });
  if (!/^application\/json/i.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'Demande refusée.' });
  let input = null;
  try {
    input = relais.check(JSON.parse(await readBody(req)), kind);
  } catch (e) { /* corps illisible ou trop gros */ }
  if (!input) return json(res, 400, { error: 'Photo illisible ou trop lourde.' });
  const no = allow(ipOf(req));
  if (no) return json(res, 429, { error: no });
  try {
    const r = await relais.analyse(claude.client, claude.Anthropic, MODEL, input, kind);
    json(res, r.status, r.out ? { out: r.out } : { error: r.error });
  } catch (e) {
    noterErreur(e, claude.Anthropic);
    json(res, 502, { error: 'L’import par photo est indisponible. Réessayez plus tard.' });
  }
}

// ---- fichiers du site : seulement ce dont la page a besoin
/** @type {{[ext: string]: string}} */
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const PUBLIC = /^\/(index\.html|favicon\.(svg|png)|(css|js|vendor)\/[A-Za-z0-9._\-/]+)$/;
/** Sert un fichier de la page ; un chemin que PUBLIC n'autorise pas répond « Introuvable ». @param {http.IncomingMessage} req @param {http.ServerResponse} res */
function serve(req, res) {
  let p;
  try {
    p = decodeURIComponent((req.url || '').split('?')[0]);
  } catch (e) {
    p = '';
  }
  if (p === '/') p = '/index.html';
  if (!PUBLIC.test(p) || p.includes('..')) {
    res.writeHead(404);
    return res.end('Introuvable');
  }
  if (p === '/js/cle-protegee.js' && claude) { // relais actif : la page n'a besoin ni de clé ni de mot de passe
    res.writeHead(200, { 'Content-Type': types['.js'], 'Cache-Control': 'no-store' });
    return res.end('window.S3D_CLE = null;\nwindow.S3D_RELAIS = "/api/meuble";\n');
  }
  fs.readFile(path.join(root, p), (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end('Introuvable');
    }
    res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}

http.createServer((req, res) => {
  if (req.method === 'POST' && (req.url === '/api/meuble' || req.url === '/api/plan')) return relay(req, res, req.url === '/api/plan' ? 'plan' : 'meuble').catch(() => json(res, 500, { error: 'Erreur du serveur.' }));
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405);
    return res.end();
  }
  serve(req, res);
}).listen(port, host, () => console.log('Maquetto : http://' + host + ':' + port + (claude ? ', import par photo actif (' + MODEL + ', ' + MAX_IP + '/visiteur/jour, ' + MAX_DAY + '/jour)' : ', sans import par photo (ANTHROPIC_API_KEY absente)')));
