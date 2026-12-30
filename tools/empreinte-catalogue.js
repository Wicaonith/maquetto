// Empreinte du catalogue : vérifie qu'un changement de code ne modifie le dessin d'aucun meuble.
//   node tools/empreinte-catalogue.js                         compare le catalogue à la référence du dépôt (npm run empreinte)
//   node tools/empreinte-catalogue.js --noter                 réécrit la référence, quand le changement est voulu
//   node tools/empreinte-catalogue.js avant.json              relève l'empreinte avant le changement
//   node tools/empreinte-catalogue.js apres.json              la relève après
//   node tools/empreinte-catalogue.js avant.json apres.json   compare les deux et nomme ce qui a changé
//   … --paires "^lit$" [--chaque 8]    relève à la place toutes les combinaisons de deux réglages, pour un modèle sur 8
//                                      des familles dont le symbole de plan convient
//   … --detail "identifiant|variante"  affiche tout ce qui est relevé pour une variante
// Chaque modèle est construit sous plusieurs réglages : tailles, couleurs, chaque valeur de chaque réglage, quelques mélanges.
// L'empreinte retient ses pièces 3D dans l'ordre (forme, matière, place), les appels de son symbole de plan et sa fiche.
// La référence, test/dessin-des-meubles.json, garde une ligne par modèle : l'empreinte de toutes ses variantes réunies.
'use strict';
const crypto = require('node:crypto'), fs = require('node:fs'), path = require('node:path');
const { C } = require('../test/outils.js');

const sha = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 14);
const arr = (a, e) => (a ? Array.from(a, (v) => Math.round(v * e)).join(',') : '');
// écrit une valeur de façon stable : nombres arrondis, fonctions nommées « fn »
function rond(k, v) {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 1e6) / 1e6 : String(v);
  if (typeof v === 'function') return 'fn';
  return v instanceof Map || v instanceof Set ? [...v] : v;
}
function J(v) {
  try {
    return JSON.stringify(v, rond);
  } catch (e) {
    return 'JSON:' + e.message;
  }
}
// ce que rend fn, ou l'erreur qu'elle lève : une erreur fait partie de l'empreinte
function essai(fn) {
  try {
    return J(fn());
  } catch (e) {
    return 'ERR:' + e.message;
  }
}

// ---------------------------------------------------------------- ce qui est relevé pour un meuble
function geo(g) {
  const a = g.attributes;
  return g.type + '#' + sha(arr(a.position && a.position.array, 1e5) + '|' + arr(g.index && g.index.array, 1) + '|' + arr(a.uv && a.uv.array, 1e4) + '|' + arr(a.normal && a.normal.array, 1e3));
}
function matiere(m) {
  if (Array.isArray(m)) return m.map(matiere).join('+');
  return [m.type, m.color ? m.color.getHexString() : '', m.roughness, m.metalness, m.opacity, m.transparent, m.side, m.depthWrite, m.map ? 'map' : '', m.emissive ? m.emissive.getHexString() : '', m.emissiveIntensity, m.wireframe, m.flatShading].join('/');
}
// les pièces 3D, dans l'ordre où le dessin les crée
function dessin3d(f) {
  const g = C.build(f), out = [];
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    const base = [o.type, o.name, arr(o.matrixWorld.elements, 1e5), o.visible, o.renderOrder, J(o.userData)];
    if (o.geometry) base.push(geo(o.geometry), matiere(o.material), o.castShadow, o.receiveShadow);
    out.push(base.join(';'));
  });
  return out.join('\n');
}
// le symbole de plan : tout ce que le dessin demande à un faux canevas, dans l'ordre
function plan2d(f) {
  // un tableau (les tirets de setLineDash) s'écrit en entier, un autre objet ne dit que sa présence
  const vus = [], ecrit = (x) => (Array.isArray(x) ? J(x) : typeof x === 'object' && x ? '{}' : J(x));
  const faux = (nom) => new Proxy({}, {
    get(o, k) {
      if (k in o) return o[k];
      if (typeof k === 'symbol') return undefined;
      return (...a) => {
        vus.push(nom + '.' + k + '(' + a.map(ecrit).join(',') + ')');
        if (k === 'measureText') return { width: String(a[0]).length * 7 };
        return /^create|^get/.test(k) ? faux(nom + '>' + k) : undefined;
      };
    },
    set(o, k, v) {
      o[k] = v;
      vus.push(nom + '.' + k + '=' + ecrit(v));
      return true;
    },
  });
  C.draw2d(faux('ctx'), f, 0.01);
  return vus.join('\n');
}
// un réglage : sa ligne dans le panneau, et ce que rendent ses fonctions
function ligneDeReglage(p, q, f) {
  const l = [p.k, p.label, p.type, p.min, p.max, p.unit, J(p.def), J(p.options), p.cache];
  if (p.si) l.push('si=' + essai(() => !!p.si(q, f)));
  if (p.get) l.push('get=' + essai(() => p.get(q, f)));
  if (p.set) for (const v of [p.min, ((p.min || 0) + (p.max || 0)) / 2, p.max]) l.push('set=' + essai(() => p.set(q, v, structuredClone(f))));
  if (p.lire) l.push('lire=' + essai(() => [p.lire(q[p.k]), p.lire(null), p.lire(['??', 'a']), p.lire('x')]));
  if (p.cases) l.push('cases=' + essai(() => Object.keys(p.cases).sort().map((k) => [k, typeof p.cases[k] === 'function' ? (k === 'mots' ? p.cases.mots(q, p.cases.nombre ? p.cases.nombre(q) : 2) : p.cases[k](q, f)) : p.cases[k]])));
  if (p.effet && p.type === 'choix') for (const [v] of p.options) l.push('effet=' + essai(() => {
    const x = structuredClone(f);
    p.effet(x, String(v), q[p.k]);
    return x;
  }));
  return l.join(' | ');
}
// la fiche : réglages lus, couleurs, mesures, et les calculs que le modèle fournit
function fiche(f, d) {
  const q = C.opt(f, d), out = [];
  const POINTS = [[0, 0], [0.11, 0.07], [-f.w / 2 + 0.03, -f.d / 2 + 0.03], [f.w / 2 - 0.02, f.d / 2 - 0.02], [f.w * 0.3, -f.d * 0.2]];
  const CALCULS = {
    mesures: () => d.mesures(q, f), grille: () => d.grille(q, f), intact: () => d.intact(q), bicolore: () => d.bicolore(q), ouverture: () => d.ouverture(q, f),
    bas: () => d.bas(f, 1.8), contourPlan: () => d.contourPlan(f), contour: () => d.contour(f),
  };
  out.push('opt ' + J(q), 'couleurs ' + essai(() => C.couleurs(f, d)));
  for (const [nom, calcul] of Object.entries(CALCULS)) if (d[nom]) out.push(nom + ' ' + essai(calcul));
  if (d.dessous) out.push('dessous ' + POINTS.map((p) => essai(() => d.dessous(f, { x: p[0], y: p[1] }))).join(' '));
  if (d.longueur) out.push('longueur ' + essai(() => d.longueur(f)));
  if (d.plan) out.push('plan ' + essai(() => d.plan(q, f)));
  if (d.creux) out.push('creux ' + POINTS.map((p) => essai(() => d.creux(f, p[0], p[1], d))).join(' '));
  for (const p of d.params || []) out.push(ligneDeReglage(p, q, f));
  return out.join('\n');
}
const signature = (f, d) => ['# 3D', essai(() => dessin3d(f)), '# 2D', essai(() => plan2d(f)), '# fiche', essai(() => fiche(f, d))].join('\n');

// ---------------------------------------------------------------- les variantes d'un modèle
// suite de nombres toujours la même pour une graine
function alea(graine) {
  let s = graine | 0;
  return () => ((s = (s * 1664525 + 1013904223) | 0), ((s >>> 8) & 0xffff) / 0xffff);
}
const pose = (d) => ({ id: 'f1', type: d.id, x: 1.3, y: 2.1, rot: 30, w: d.w, d: d.d, h: d.h, elev: d.elev || 0 });
const grand = (d, f) => ({ ...f, w: +(d.w * 1.37).toFixed(3), d: +(d.d * 0.83).toFixed(3), h: +(d.h * 1.21).toFixed(3) });
const petit = (d, f) => ({ ...f, w: +(d.w * 0.55).toFixed(3), d: +(d.d * 1.4).toFixed(3), h: +(d.h * 0.6).toFixed(3) });
// les bornes d'un réglage de nombre ou de longueur, et toutes les valeurs d'un choix
const bornes = (p) => [p.min, p.max].filter((v) => v != null).map((v) => (p.type === 'num' ? v : v / 100));
function valeurs(p) {
  if (p.type === 'choix') return p.options.map(([v]) => v);
  if (p.type === 'check') return [!p.def];
  return p.type === 'interieur' || p.lire ? [] : bornes(p);
}
// un modèle seul : ses tailles, ses couleurs, ses cases, chaque valeur de chaque réglage, puis quatre mélanges
function* variantes(d) {
  const base = pose(d), ps = (d.params || []).filter((p) => p.k);
  yield ['defaut', base];
  yield ['grand', grand(d, base)];
  yield ['petit', petit(d, base)];
  yield ['couleurs', { ...base, color: '#3a7f5c', color2: '#c0392b' }];
  if (d.grid) for (const c of C.CASES) yield ['cases:' + c, { ...base, cells: new Array(d.grid[0] * d.grid[1]).fill(0).map((x, i) => (i % 2 ? c : C.CASES[(i / 2) % C.CASES.length | 0])) }];
  for (const p of ps) for (const v of valeurs(p)) if (v !== p.def) yield [p.k + '=' + v, { ...base, opt: { [p.k]: v } }];
  const r = alea(d.id.length * 7919 + d.id.charCodeAt(0) * 31 + d.id.charCodeAt(d.id.length - 1));
  if (ps.length) for (let i = 0; i < 4; i++) {
    const opt = {};
    for (const p of ps) {
      const l = valeurs(p).concat([p.def]);
      opt[p.k] = l[Math.floor(r() * l.length) % l.length];
    }
    yield ['melange' + i, { ...base, w: +(d.w * (0.7 + r() * 0.8)).toFixed(3), opt }];
  }
}
// un contenu par zone, et une largeur à la fin du mot (cuisine) : chaque lettre de chaque zone à son tour dans le premier
// aménagement, en largeur automatique, puis deux mélanges avec des largeurs
function motsParZone(cases, prets) {
  const lettres = cases.contenus.flatMap((table, i) => Object.keys(table).map((c) => prets[0].slice(0, i) + c + prets[0].slice(i + 1)));
  const mots = [...new Set(prets.concat(lettres))], larg = (cases.choixLargeur || [[0]]).map(([l]) => l);
  const melange = (k) => Array.from({ length: 13 }, (_, i) => mots[(i * 3 + k) % mots.length] + larg[(i + k) % larg.length]);
  return mots.map((m) => new Array(13).fill(m + '0')).concat([melange(0), melange(5)]);
}
// pour les paires : toutes les valeurs d'un réglage. Un intérieur à cases : ses aménagements tout prêts, chaque contenu seul, puis un mélange
function toutesValeurs(p, d, base) {
  if (p.type !== 'interieur') return valeurs(p).filter((v) => v !== p.def);
  const z = p.cases.zones(C.opt(base, d), base), prets = p.cases.modeles(z).map(([mot]) => mot);
  if (Array.isArray(p.cases.contenus)) return motsParZone(p.cases, prets);
  const mots = [...new Set(prets.concat(Object.keys(p.cases.contenus).map((c) => c.repeat(z))))];
  return mots.length ? mots.map((m) => new Array(13).fill(m)).concat([Array.from({ length: 13 }, (_, i) => mots[i % mots.length])]) : [];
}
// chaque valeur seule, à trois tailles, puis toutes les paires de valeurs de deux réglages
function* paires(d) {
  const base = pose(d), tailles = { '': base, ' grand': grand(d, base), ' petit': petit(d, base) };
  const ps = (d.params || []).filter((p) => p.k), vals = ps.map((p) => toutesValeurs(p, d, base));
  const nom = (v) => (Array.isArray(v) ? v[0] + (v[1] !== v[0] ? '…' : '') : v);
  for (let i = 0; i < ps.length; i++) {
    for (const a of vals[i]) for (const [t, f] of Object.entries(tailles)) yield [ps[i].k + '=' + nom(a) + t, { ...f, opt: { [ps[i].k]: a } }];
    for (let j = i + 1; j < ps.length; j++) for (const a of vals[i]) for (const b of vals[j]) yield [ps[i].k + '=' + nom(a) + ',' + ps[j].k + '=' + nom(b), { ...base, opt: { [ps[i].k]: a, [ps[j].k]: b } }];
  }
}

// ---------------------------------------------------------------- les commandes
const tous = C.list().concat(C.retires());
function releverTout() {
  const out = {};
  let n = 0;
  for (const d of tous) for (const [nom, f] of variantes(d)) {
    out[d.id + '|' + nom] = sha(signature(f, d));
    n++;
  }
  // les fiches, les rubriques et l'ordre du catalogue
  out['@liste'] = sha(J(tous.map((d) => [d.id, d.name, d.cat, d.w, d.d, d.h, d.c1, d.c2, d.labels, d.sym, d.symAncien, d.elev, d.wall, d.flat, d.arch, d.fitLevel, d.hole, d.outline, d.edgeHit, d.toiture, d.grid, d.cells, d.reseau, d.signe, d.plafond, d.sigle, d.recul, d.auSol, d.tuyau, d.vignette, d.enterre, d.basic, d.horsPhoto, d.pieces])));
  out['@rubriques'] = sha(J(C.cats));
  out['@photo'] = sha(J(C.photoBases().map((d) => d.id)));
  console.log(tous.length + ' modèles, ' + n + ' variantes');
  return out;
}
function releverPaires(expression, pas) {
  const re = new RegExp(expression), vus = {}, pris = {}, out = {};
  for (const d of tous) {
    if (!re.test(d.sym || '')) continue;
    vus[d.sym] = (vus[d.sym] || 0) + 1;
    if ((vus[d.sym] - 1) % pas) continue;
    pris[d.sym] = (pris[d.sym] || 0) + 1;
    for (const [nom, f] of paires(d)) out[d.id + '|' + nom] = sha(signature(f, d));
  }
  console.log(Object.keys(vus).map((k) => k + ' ' + pris[k] + '/' + vus[k]).join(', ') + ' : ' + Object.keys(out).length + ' variantes');
  return out;
}
function comparer(avant, apres) {
  const a = JSON.parse(fs.readFileSync(avant, 'utf8')), b = JSON.parse(fs.readFileSync(apres, 'utf8'));
  const cles = [...new Set(Object.keys(a).concat(Object.keys(b)))], change = cles.filter((k) => a[k] !== b[k]);
  console.log(change.length + ' variante(s) changée(s) sur ' + cles.length);
  for (const k of change.slice(0, 40)) console.log('  ' + k + (k in a ? '' : ' (nouvelle)') + (k in b ? '' : ' (disparue)'));
  if (change.length > 40) console.log('  … et ' + (change.length - 40) + ' autres');
  process.exitCode = change.length ? 1 : 0;
}
// pour la lecture : les retours à la ligne et les guillemets que JSON a protégés reviennent tels quels
const lisible = (s) => s.replace(/\\n/g, '\n').replace(/\\"/g, '"');
function detail(cle) {
  const [id, v] = cle.split('|'), d = C.get(id);
  if (!d) return console.log('Modèle inconnu : ' + id);
  for (const gen of [variantes, paires]) for (const [nom, f] of gen(d)) if (nom === v) return console.log(J(f) + '\n' + lisible(signature(f, d)));
  console.log('Variante inconnue : ' + cle);
}

// ---------------------------------------------------------------- la référence du dépôt
const REFERENCE = path.join(__dirname, '../test/dessin-des-meubles.json');
const AUTRES = { '@liste': 'les fiches du catalogue ou leur ordre', '@rubriques': 'les rubriques', '@photo': 'les modèles de base de l’import par photo' };
// une ligne par modèle : l'empreinte de ses variantes réunies
function resumer(releve) {
  const parModele = {};
  for (const k of Object.keys(releve).sort()) {
    const id = k.split('|')[0];
    (parModele[id] = parModele[id] || []).push(k + '=' + releve[k]);
  }
  return Object.fromEntries(Object.entries(parModele).map(([id, lignes]) => [id, sha(lignes.join('\n'))]));
}
const lireReference = () => (fs.existsSync(REFERENCE) ? JSON.parse(fs.readFileSync(REFERENCE, 'utf8')) : {});
const differents = (a, b) => [...new Set(Object.keys(a).concat(Object.keys(b)))].filter((k) => a[k] !== b[k]).sort();
// compare le catalogue à la référence, et sort en erreur s'il a changé
function verifier() {
  const ref = lireReference(), vu = resumer(releverTout()), change = differents(ref, vu);
  if (!change.length) return console.log('Le dessin d’aucun meuble n’a changé.');
  console.log(change.length + ' ligne(s) changée(s) :');
  for (const k of change) console.log('  ' + (AUTRES[k] || k) + (k in ref ? '' : ' (nouveau)') + (k in vu ? '' : ' (disparu)'));
  console.log('Si c’est voulu : npm run empreinte -- --noter');
  process.exitCode = 1;
}
// une ligne par modèle dans le fichier : un changement se lit dans le diff
function noter() {
  const vu = resumer(releverTout()), change = differents(lireReference(), vu);
  fs.writeFileSync(REFERENCE, '{\n' + Object.keys(vu).sort().map((k) => JSON.stringify(k) + ': ' + JSON.stringify(vu[k])).join(',\n') + '\n}\n');
  console.log('Référence écrite : ' + change.length + ' ligne(s) changée(s) sur ' + Object.keys(vu).length);
}

const args = process.argv.slice(2), option = (nom) => (args.includes(nom) ? args.splice(args.indexOf(nom), 2)[1] : null);
const exprPaires = option('--paires'), chaque = +option('--chaque') || 8, cle = option('--detail');
if (cle) detail(cle);
else if (args.includes('--noter')) noter();
else if (args.length === 2) comparer(args[0], args[1]);
else if (args.length === 1) fs.writeFileSync(args[0], JSON.stringify(exprPaires ? releverPaires(exprPaires, chaque) : releverTout()));
else if (!args.length && !exprPaires) verifier();
else console.log('Usage : node tools/empreinte-catalogue.js [--noter] | sortie.json [--paires "expression" [--chaque n]] | avant.json apres.json | --detail "identifiant|variante"');
