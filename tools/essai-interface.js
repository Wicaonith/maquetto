// Essaie l'interface dans un vrai navigateur sans fenêtre (Chrome, Chromium ou Edge) : clics, double-clics, glisser-déposer et saisies au clavier.
//   node tools/essai-interface.js
// CHROME=chemin choisit le navigateur. RALENTI=6 ralentit le processeur six fois, pour trouver les essais trop pressés. Sort en erreur au premier essai raté.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawn, spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

const PORT = 9555, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const page = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'maquetto-interface-'));

function navigateur() {
  const pf = process.env.PROGRAMFILES || 'C:\\Program Files', pf86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';
  const chemins = [
    process.env.CHROME,
    path.join(pf, 'Google/Chrome/Application/chrome.exe'),
    path.join(pf86, 'Google/Chrome/Application/chrome.exe'),
    path.join(pf86, 'Microsoft/Edge/Application/msedge.exe'),
    path.join(pf, 'Microsoft/Edge/Application/msedge.exe'),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  const trouve = chemins.find((c) => c && fs.existsSync(c));
  if (!trouve) throw new Error('aucun navigateur trouvé : donnez son chemin dans CHROME');
  return trouve;
}

// ---- protocole de débogage du navigateur : une connexion, des réponses rangées par numéro
async function connecter(url) {
  const ws = new WebSocket(url), attente = new Map(), guets = new Map(), erreurs = [];
  let n = 0;
  await new Promise((ok, ko) => ((ws.onopen = ok), (ws.onerror = () => ko(new Error('connexion au navigateur impossible')))));
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && attente.has(m.id)) {
      attente.get(m.id)(m);
      attente.delete(m.id);
    } else if (guets.has(m.method)) {
      guets.get(m.method)(m.params);
      guets.delete(m.method);
    } else if (m.method === 'Runtime.exceptionThrown') erreurs.push(m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text);
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') erreurs.push(m.params.args.map((a) => a.value || a.description).join(' '));
  };
  const envoyer = (method, params) => new Promise((r) => {
    const id = ++n;
    attente.set(id, r);
    ws.send(JSON.stringify({ id, method, params: params || {} }));
  });
  // la prochaine annonce du navigateur qui porte ce nom
  const guetter = (method) => new Promise((r) => guets.set(method, r));
  return { envoyer, guetter, erreurs, fermer: () => ws.close() };
}

let cdp;
async function lire(expr) {
  const m = await cdp.envoyer('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (m.result.exceptionDetails) throw new Error('dans la page : ' + (m.result.exceptionDetails.exception || {}).description);
  return m.result.result.value;
}
const souris = (type, p, o) => cdp.envoyer('Input.dispatchMouseEvent', Object.assign({ type, x: p.x, y: p.y, button: 'left' }, o));
async function clic(p, fois) {
  await souris('mouseMoved', p, { button: 'none' });
  for (let i = 1; i <= (fois || 1); i++) {
    await souris('mousePressed', p, { clickCount: i });
    await souris('mouseReleased', p, { clickCount: i });
  }
  await sleep(60);
}
const doubleClic = (p) => clic(p, 2);
const bouger = (p) => souris('mouseMoved', p, { button: 'none' });
// glisser-déposer : le navigateur retient ce que la page laisse glisser, puis le lâche où on le lui dit. Rend le texte transporté
async function glisser(de, vers) {
  await cdp.envoyer('Input.setInterceptDrags', { enabled: true });
  try {
    const pris = cdp.guetter('Input.dragIntercepted');
    await bouger(de);
    await souris('mousePressed', de, { clickCount: 1 });
    await souris('mouseMoved', { x: de.x + 12, y: de.y + 12 }, { buttons: 1 });
    const glisse = await Promise.race([pris, sleep(3000)]);
    if (!glisse) throw new Error('rien ne se laisse glisser à cet endroit');
    for (const type of ['dragEnter', 'dragOver', 'drop']) await cdp.envoyer('Input.dispatchDragEvent', { type, x: vers.x, y: vers.y, data: glisse.data });
    return glisse.data.items.map((i) => i.data).join('');
  } finally {
    await souris('mouseReleased', vers, { clickCount: 1 });
    await cdp.envoyer('Input.setInterceptDrags', { enabled: false });
    await sleep(80);
  }
}
const TOUCHES = { Enter: 13, Escape: 27, Backspace: 8, Delete: 46 };
async function touche(key, mod) {
  const car = key.length === 1, code = car ? (/\d/.test(key) ? 'Digit' + key : 'Key' + key.toUpperCase()) : key;
  const base = { key, code, windowsVirtualKeyCode: TOUCHES[key] || key.toUpperCase().charCodeAt(0), modifiers: mod || 0 };
  await cdp.envoyer('Input.dispatchKeyEvent', Object.assign({ type: car && !mod ? 'keyDown' : 'rawKeyDown' }, base, car && !mod ? { text: key } : null, mod && key === 'a' ? { commands: ['selectAll'] } : null));
  await cdp.envoyer('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, base));
}
async function taper(texte) {
  for (const c of texte) await touche(c);
  await sleep(40);
}
const CTRL = process.platform === 'darwin' ? 4 : 2;

// ---- repères dans la page
const PRET = '!!(window.S3D && S3D.UI && S3D.UI.plansPrets)'; // tous les scripts sont chargés et « Mes plans » a répondu
const PLAN = 'E = S3D.Editor, r = E.base.canvas.getBoundingClientRect()';
const ecran = (p) => lire(`(() => { const ${PLAN}, s = E.base.toS(${JSON.stringify(p)}); return { x: r.left + s.x, y: r.top + s.y }; })()`);
const centre = (js) => lire(`(() => { const e = ${js}; if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
const bouton = (texte) => centre(`[...document.querySelectorAll('button')].find((b) => b.offsetParent && b.textContent.trim() === ${JSON.stringify(texte)})`);
const champ = (libelle) => centre(`[...document.querySelectorAll('#props .row')].filter((r) => r.querySelector('.lab').textContent.startsWith(${JSON.stringify(libelle)})).map((r) => r.querySelector('input'))[0]`);
// cotes intérieures des murs, la plus courte face de chacun
const cotes = () => lire(`S3D.Model.walls.map((w) => Math.round(Math.min(...['L', 'R'].map((s) => S3D.Model.faceRun(w.id, s).len)) * 1000) / 1000)`);

// dans la page : met une petite image dans le champ de la fenêtre d'import ouverte, et attend son aperçu
const PHOTO = `const c = document.createElement('canvas');
      c.width = c.height = 20;
      const f = new File([await new Promise((r) => c.toBlob(r))], 'a.png', { type: 'image/png' }), d = new DataTransfer(), i = document.querySelector('.dialog input[type=file]');
      d.items.add(f);
      i.files = d.files;
      i.dispatchEvent(new Event('change'));
      while (!document.querySelector('.dialog img').src) await new Promise((r) => setTimeout(r, 20));`;

async function remplir(libelle, valeur) {
  const p = await champ(libelle);
  if (!p) throw new Error('pas de champ « ' + libelle + ' » dans le panneau');
  await clic(p);
  await touche('a', CTRL);
  await taper(valeur);
  await touche('Enter');
  await sleep(80);
}
function egal(vu, voulu, quoi) {
  if (JSON.stringify(vu) !== JSON.stringify(voulu)) throw new Error(quoi + ' : ' + JSON.stringify(vu) + ' au lieu de ' + JSON.stringify(voulu));
}
// attend qu'une expression devienne vraie dans la page
async function attendre(expr, quoi) {
  for (const t0 = Date.now(); !(await lire(expr)); await sleep(50)) if (Date.now() - t0 > 5000) throw new Error('jamais vu : ' + quoi);
}

// ---- les essais, joués à la suite sur le même plan
const ESSAIS = [
  ['la visite guidée du premier lancement', async () => {
    const titre = () => lire(`!document.getElementById('accueil').hidden && document.querySelector('.bulle h2').textContent`);
    egal(await titre(), 'Bienvenue dans Maquetto', 'première bulle');
    const outil = await lire('S3D.Editor.tool');
    await touche('m');
    egal(await lire('S3D.Editor.tool'), outil, 'une touche ne change rien derrière');
    await clic(await bouton('Commencer'));
    const dehors = [];
    for (let i = 2; i <= 6; i++) {
      // la bulle tient dans la page et montre une zone visible, sans la couvrir
      dehors.push(await lire(`(() => { const b = document.querySelector('.bulle').getBoundingClientRect(), t = document.querySelector('.trou').style, x = parseFloat(t.left), y = parseFloat(t.top), w = parseFloat(t.width), h = parseFloat(t.height); return b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight || w < 20 || (b.left < x + w && b.right > x && b.top < y + h && b.bottom > y); })()`));
      if (i < 6) await clic(await bouton('Suivant'));
    }
    egal(dehors, [false, false, false, false, false], 'bulles mal placées');
    egal(await titre(), 'Vos plans', 'dernière bulle');
    await clic(await bouton('Garder l’exemple'));
    egal([await titre(), await lire('S3D.UI.accueillir() === "1"'), await titre()], [false, true, false], 'fermée, et pas montrée deux fois');
  }],
  ['l’appartement d’exemple n’a aucun meuble qui se chevauche', async () => {
    egal(await lire('[...S3D.Chevauchements.chercher()].map(([id, c]) => [S3D.Model.furnById(id).type, c])'), [], 'meubles signalés');
  }],
  ['tracer un U en tapant les cotes intérieures', async () => {
    await clic(await bouton('Plan 2D'));
    await lire(`(() => { const M = S3D.Model; M.load(M.blank()); Object.assign(M.state.settings, { wallThickness: 0.2, wallLength: 'interieur' }); Object.assign(S3D.Editor.view, { scale: 80, ox: 150, oy: 120 }); S3D.Editor.requestDraw(); })()`);
    await clic(await centre(`document.querySelector('[data-tool="wall"]')`));
    await clic(await ecran({ x: 1, y: 1 }));
    const depuis = () => lire('S3D.Editor.base.etat.draft.from');
    for (const [dx, dy, cote] of [[0, 1, '290'], [1, 0, '380'], [0, -1, '290']]) {
      const a = await depuis();
      await bouger(await ecran({ x: a.x + dx, y: a.y + dy }));
      await taper(cote);
      await touche('Enter');
    }
    await touche('Escape');
    egal(await cotes(), [2.9, 3.8, 2.9], 'cotes intérieures');
  }],
  ['annuler puis rétablir au clavier', async () => {
    await touche('z', CTRL);
    egal(await lire('S3D.Model.walls.length'), 3, 'murs après Ctrl+Z');
    await touche('y', CTRL);
    egal(await cotes(), [2.9, 3.8, 2.9], 'cotes après Ctrl+Y');
  }],
  ['changer une cote au double-clic', async () => {
    await clic(await centre(`document.querySelector('[data-tool="select"]')`));
    const p = await lire(`(() => { const ${PLAN}, h = E.base.etat.dimHits.find((x) => Math.abs(x.run.len - 3.8) < 0.001); return h && { x: r.left + h.cx, y: r.top + h.cy }; })()`);
    if (!p) throw new Error('pas de cote de 3,80 sur le plan');
    await doubleClic(p);
    await taper('350');
    await touche('Enter');
    egal(await cotes(), [2.9, 3.5, 2.9], 'cotes après la saisie');
  }],
  ['ajouter un nœud au double-clic, puis le retirer', async () => {
    const fond = await lire(`(() => { const w = S3D.Model.walls[1]; return { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 }; })()`);
    await doubleClic(await ecran(fond));
    egal(await lire('S3D.Model.walls.length'), 4, 'murs après le nœud');
    await doubleClic(await ecran(fond));
    egal(await lire('S3D.Model.walls.length'), 3, 'murs après le retrait du nœud');
    // les mêmes, par les boutons du panneau
    await clic(await ecran(fond));
    await clic(await bouton('Ajouter un nœud au milieu'));
    egal(await lire('S3D.Model.walls.length'), 4, 'murs après le bouton « Ajouter un nœud »');
    await clic(await bouton('Retirer le nœud'));
    egal(await lire('S3D.Model.walls.length'), 3, 'murs après le bouton « Retirer le nœud »');
    egal(await cotes(), [2.9, 3.5, 2.9], 'cotes après le retrait du nœud');
  }],
  ['mesurer d’un mur à l’autre, puis effacer', async () => {
    await clic(await centre(`document.querySelector('[data-tool="measure"]')`));
    // un peu à côté des deux faces : l'outil s'y colle, et la mesure se met d'équerre
    await clic(await ecran({ x: 1.13, y: 2.5 }));
    await clic(await ecran({ x: 4.56, y: 2.55 }));
    const faites = () => lire('S3D.Editor.base.etat.mesures.map(([a, b]) => Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 1000) / 1000)');
    egal(await faites(), [3.5], 'distance entre les deux murs');
    await touche('Escape');
    egal(await faites(), [], 'mesures après Échap');
    await touche('Escape');
    egal(await lire('S3D.Editor.tool'), 'select', 'outil après Échap');
  }],
  ['régler un mur dans le panneau', async () => {
    const g = await lire(`(() => { const w = S3D.Model.walls[0]; return { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 }; })()`);
    await clic(await ecran(g));
    egal(await lire('S3D.Model.sel && S3D.Model.sel.kind'), 'wall', 'sélection');
    await remplir('Épaisseur', '25');
    egal(await lire('S3D.Model.walls[0].t'), 0.25, 'épaisseur du mur');
    await remplir('Hauteur', '240');
    egal(await lire('S3D.Model.walls[0].h'), 2.4, 'hauteur du mur');
  }],
  ['poser un meuble depuis le catalogue et changer sa largeur', async () => {
    const avant = await lire('S3D.Model.level.furniture.length');
    const carte = await centre(`[...document.querySelectorAll('.card')].find((c) => c.offsetParent && S3D.Catalog.list().some((d) => d.name === c.textContent && !d.hole))`);
    if (!carte) throw new Error('pas de meuble dans le catalogue');
    await clic(carte);
    egal(await lire('S3D.Model.level.furniture.length'), avant + 1, 'meubles posés');
    egal(await lire('S3D.Model.sel.kind'), 'furniture', 'sélection');
    await remplir('Largeur', '100');
    egal(await lire('S3D.Model.level.furniture.find((f) => f.id === S3D.Model.sel.id).w'), 1, 'largeur du meuble');
  }],
  ['signaler deux meubles qui se chevauchent', async () => {
    const alerte = () => lire(`(() => { const p = document.querySelector('#props .alerte'); return p.hidden ? '' : p.textContent; })()`);
    await lire(`(() => { const M = S3D.Model; M.addFurniture('wardrobe', 8, 2); const f = M.addFurniture('fridge', 8.9, 2); M.commit(); M.select({ kind: 'furniture', id: f.id }); })()`);
    egal(await alerte(), 'Chevauche «\u00a0Armoire\u00a0».', 'alerte du panneau');
    // l'éloigner avec les flèches du clavier (5 cm par appui, 50 avec Maj)
    await touche('ArrowRight', 8);
    egal(await alerte(), '', 'alerte après le déplacement');
  }],
  ['faire un PDF à l’échelle sans changer la vue', async () => {
    const vue = () => lire('JSON.stringify([S3D.Editor.view, S3D.Editor.base.canvas.width, S3D.Editor.base.etat.W, S3D.Model.sel])'), avant = await vue();
    await lire('S3D.U.download = (nom, octets) => { window.telecharge = { nom, octets }; }');
    await touche('p', CTRL);
    await clic(await bouton('Créer le PDF'));
    egal(await lire('telecharge.nom'), 'Mon_appartement_1-50.pdf', 'nom du fichier');
    egal(await lire('String.fromCharCode(...telecharge.octets.slice(0, 8))'), '%PDF-1.4', 'début du fichier');
    egal(await vue(), avant, 'vue après le PDF');
  }],
  ['réunir plusieurs plans et étages dans un PDF', async () => {
    await lire(`(() => { S3D.sample(); const M = S3D.Model; M.addFurniture('elec_prise', 1, 1); M.addFurniture('eau_deux', 5, 1); M.addLevel(true); M.addFurniture('wardrobe', 2, 2); M.commit(); })()`);
    const cases = () => lire("[...document.querySelectorAll('.plans-pdf label')].map((l) => l.textContent.trim() + (l.firstChild.checked ? ' +' : ''))");
    const pages = () => lire("(new TextDecoder('latin1').decode(telecharge.octets).match(/Type \\/Page /g) || []).length");
    await touche('p', CTRL);
    egal(await cases(), ['Plan meublé +', 'Murs seuls', 'Électricité', 'Plomberie', 'Technique +'], 'plans proposés');
    await clic(await bouton('Créer le PDF'));
    egal(await pages(), 5, 'deux étages meublés, un technique, deux pages de quantités');
    // rien de coché : la fenêtre reste ouverte
    await touche('p', CTRL);
    await clic(await centre("document.querySelectorAll('.plans-pdf input')[0]"));
    await clic(await centre("document.querySelectorAll('.plans-pdf input')[4]"));
    await clic(await bouton('Créer le PDF'));
    egal(await lire('S3D.UI.modalOpen()'), true, 'fenêtre sans plan coché');
    await clic(await centre("document.querySelectorAll('.plans-pdf input')[2]"));
    await clic(await bouton('Créer le PDF'));
    egal(await pages(), 2, 'électricité et ses quantités');
  }],
  ['sélectionner en 3D, puis visiter à pied', async () => {
    await lire('S3D.sample()');
    await clic(await bouton('Vue 3D'));
    await sleep(500);
    const r = await lire(`(() => { const b = S3D.View3D.base.etat.dom.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
    await clic(r);
    egal(await lire('!!S3D.Model.sel'), true, 'quelque chose est sélectionné au milieu de la vue');
    await clic(await centre(`document.querySelector('#modeSeg [data-mode="walk"]')`));
    const z = () => lire('S3D.View3D.base.etat.camera.position.toArray().map((v) => Math.round(v * 100))'), avant = await z();
    await cdp.envoyer('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 });
    // la touche reste enfoncée jusqu'à ce qu'on ait avancé : une machine lente met du temps à dessiner
    const loin = async () => {
      const c = await z();
      return Math.hypot(c[0] - avant[0], c[2] - avant[2]) > 5;
    };
    for (const t0 = Date.now(); !(await loin()) && Date.now() - t0 < 15000; ) await sleep(50);
    await cdp.envoyer('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 });
    const apres = await z();
    egal([apres[1], Math.hypot(apres[0] - avant[0], apres[2] - avant[2]) > 5], [avant[1], true], 'hauteur des yeux, et avancée');
    await touche('Escape');
    egal(await lire('S3D.View3D.mode'), 'orbit', 'vue après Échap');
  }],
  ['tourner un meuble avec le rond qui l’entoure', async () => {
    await clic(await bouton('Plan 2D'));
    await lire(`(() => { const M = S3D.Model; M.load(M.blank()); S3D.Editor.setTool('select'); Object.assign(S3D.Editor.view, { scale: 100, ox: 250, oy: 250 }); M.addFurniture('desk', 1, 1, { w: 1.6, d: 0.7 }); M.addFurniture('fridge', 1, 2.3, { w: 0.6, d: 0.6 }); M.commit(); M.select({ kind: 'furniture', id: M.furniture[0].id }); })()`);
    // un point du rond, à un angle donné depuis le haut ; on peut le prendre n'importe où
    const rond = (deg) => lire(`(() => { const ${PLAN}, h = E.base.furnHandles(S3D.Model.furniture[0]).find((x) => x.type === 'rotate'), a = ${deg} * Math.PI / 180; return { x: r.left + h.c.x + Math.sin(a) * h.rayon, y: r.top + h.c.y - Math.cos(a) * h.rayon }; })()`);
    const angle = () => lire('Math.round(S3D.Model.furniture[0].rot * 10) / 10');
    const tourner = async (de, a, options) => {
      const p = await rond(de), q = await rond(a);
      await bouger(p);
      egal(await lire('S3D.Editor.base.canvas.style.cursor'), 'grab', 'curseur sur le rond');
      await souris('mousePressed', p, { clickCount: 1 });
      await souris('mouseMoved', { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, options);
      await souris('mouseMoved', q, options);
      await souris('mouseReleased', q, { clickCount: 1 });
      await sleep(60);
    };
    await tourner(200, 246);
    egal(await angle(), 45, 'angle, par crans de 15°');
    await touche('z', CTRL);
    egal(await angle(), 0, 'angle après Ctrl+Z');
    // un simple clic sur le rond prend le meuble qu'il recouvre
    await lire('S3D.Model.select({ kind: "furniture", id: S3D.Model.furniture[0].id })');
    await clic(await rond(180));
    egal(await lire('S3D.Model.selFurn().map((f) => f.type)'), ['fridge'], 'meuble sous le rond');
  }],
  ['monter un meuble en 3D avec sa flèche, et le poser sur un bureau', async () => {
    await lire(`(() => { const M = S3D.Model; M.load(M.blank()); [[0, 0, 4, 0], [4, 0, 4, 3], [4, 3, 0, 3], [0, 3, 0, 0]].forEach(([a, b, c, d]) => M.addWall({ x: a, y: b }, { x: c, y: d }, { t: 0.1 })); M.addFurniture('desk', 2, 1.5, { h: 0.73 }); M.addFurniture('g_ecran_27_pouces', 2, 1.5, { elev: 0 }); M.commit(); M.select(null); })()`);
    await clic(await bouton('Vue 3D'));
    await lire('S3D.View3D.fit()');
    await sleep(400);
    const visible = () => lire('!document.querySelector(".hauteur-fleche").hidden');
    egal(await visible(), false, 'flèche sans meuble choisi');
    await lire('S3D.Model.select({ kind: "furniture", id: S3D.Model.furniture[1].id })');
    await attendre('!document.querySelector(".hauteur-fleche").hidden', 'flèche du meuble choisi');
    const pos = () => lire('Math.round(S3D.Model.furniture[1].elev * 1000)'), fleche = () => centre('document.querySelector(".hauteur-fleche")');
    // chemin de la souris, en pixels, pour monter de 72 cm depuis le dessus du meuble
    const chemin = await lire('(() => { const { etat } = S3D.View3D.base, y = (h) => { const p = etat.camera.position.clone().set(2, h, 1.5).project(etat.camera); return ((1 - p.y) / 2) * etat.container.clientHeight; }; return y(0.6) - y(1.32); })()');
    const p = await fleche(), q = { x: p.x, y: p.y - chemin };
    await souris('mousePressed', p, { clickCount: 1 });
    for (const k of [0.3, 0.7, 1]) await souris('mouseMoved', { x: p.x, y: p.y + (q.y - p.y) * k });
    await attendre('document.querySelector(".hauteur-cote").textContent.includes("·")', 'nom du meuble qui l’attire');
    egal(await lire('document.querySelector(".hauteur-cote").textContent.replace(/\\u00a0/g, " ")'), '73 cm · Bureau', 'cote pendant le glisser');
    await souris('mouseReleased', q, { clickCount: 1 });
    await sleep(100);
    egal(await pos(), 730, 'posé sur le bureau');
    egal(await lire('S3D.Model.furniture.map((f) => [f.x, f.y])'), [[2, 1.5], [2, 1.5]], 'rien n’a bougé sur le plan');
    // au clavier, puis Ctrl+Z
    await lire('document.querySelector(".hauteur-fleche").focus()');
    await cdp.envoyer('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 });
    egal([await pos(), await lire('S3D.Model.furniture[1].y')], [800, 1.5], 'un appui sur la flèche du haut');
    await touche('z', CTRL);
    await touche('z', CTRL);
    egal(await pos(), 0, 'hauteur après deux Ctrl+Z');
    await lire('S3D.Model.addFurniture("tremie", 1, 1); S3D.Model.commit(); S3D.Model.select({ kind: "furniture", id: S3D.Model.furniture[2].id })');
    await sleep(200);
    egal(await visible(), false, 'pas de flèche pour une trémie');
  }],
  ['éclairer avec le vrai soleil, et indiquer le nord', async () => {
    await lire('S3D.sample()');
    await clic(await bouton('Soleil'));
    const pieces = () => lire(`[...document.querySelectorAll('#soleil li')].map((l) => l.textContent.replace(/\\u00a0/g, ' '))`), lumiere = () => lire('[S3D.View3D.base.etat.sun.intensity > 0, S3D.View3D.base.etat.sun.position.x > S3D.View3D.base.etat.sun.target.position.x]');
    await lire('S3D.View3D.setSoleil({ jour: "2026-12-21", heure: 600 })');
    egal((await pieces()).slice(0, 2), ['Séjour8 h 50 à 16 h 45', 'Chambrepas de soleil'], 'pièces au soleil');
    egal(await lumiere(), [true, true], 'soleil du matin, à droite du plan');
    // la rose : un clic en bas met le nord en bas
    const r = await lire(`(() => { const b = document.querySelector('.rose').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.bottom - 6 }; })()`);
    await clic(r);
    egal(await lire('S3D.Model.state.settings.nord'), 180, 'nord');
    egal([(await pieces())[1], await lumiere()], ['Chambre8 h 50 à 16 h 45', [true, false]], 'tout est retourné');
    await lire('S3D.View3D.setSoleil({ heure: 1320 })');
    egal((await lumiere())[0], false, 'nuit');
    // un mur masqué fait encore de l'ombre, mais ne se clique plus
    await sleep(300);
    const caches = () => lire('S3D.View3D.base.etat.root.children[0].children.flatMap((g) => g.children).filter((g) => g.userData.kind === "wall" && g.visible && S3D.View3D.base.estCache(g)).length');
    egal((await caches()) > 0, true, 'murs transparents');
    await clic(await bouton('Soleil'));
    await sleep(300);
    egal([await caches(), await lire('document.getElementById("soleil").hidden')], [0, true], 'soleil éteint');
  }],
  ['voir un mur de face, avec ses cotes', async () => {
    await lire(`(() => { S3D.sample(); const w = S3D.Face.pieces()[0].faces[0].murs[0].w; S3D.Model.select({ kind: 'wall', id: w.id }); })()`);
    await clic(await bouton('Voir ce mur de face'));
    // couleurs présentes dans l'image : le mur seul est uni, avec ses meubles il ne l'est plus
    const teintes = () => lire(`(() => { const c = document.querySelector('canvas.face'), d = c.getContext('2d').getImageData(c.width * 0.1, c.height * 0.3, c.width * 0.6, c.height * 0.5).data, s = new Set(); for (let i = 0; i < d.length; i += 4) s.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); return s.size; })()`);
    const avec = await teintes();
    egal(await lire('document.querySelector(".dialog h2").textContent'), 'Vue de face', 'fenêtre');
    await clic(await centre('document.querySelector(".face-choix input")'));
    egal([avec > 20, (await teintes()) < avec / 2], [true, true], 'meubles montrés, puis cachés');
    // le PDF d'une pièce : le plan, puis ses murs ; la vue 3D retrouve sa taille
    const taille = () => lire('[S3D.View3D.base.etat.dom.width, S3D.View3D.base.etat.dom.height]'), avant = await taille();
    const pages = (pdf) => lire(`(new TextDecoder('latin1').decode(${pdf}).match(/Type \\/Page /g) || []).length`);
    const pdf = (faces) => pages(`S3D.Editor.toPDF(S3D.Impression.plans([0]).filter((p) => p.id === 'complet'), 'A4', 50, { faces: ${faces} })`);
    egal([await pdf('[]'), (await pdf('S3D.Face.pieces()[0].faces')) > 1], [1, true], 'pages');
    egal(await taille(), avant, 'taille de la vue 3D');
    await touche('Escape');
  }],
  ['ouvrir l’aide avec « ? »', async () => {
    await touche('?');
    egal(await lire(`document.querySelectorAll('.help-keys kbd').length > 15 && document.querySelector('.dialog h2').textContent`), 'Aide et raccourcis', 'fenêtre ouverte');
    await clic(await bouton('Revoir la visite guidée'));
    egal(await lire(`!document.getElementById('accueil').hidden && !S3D.UI.modalOpen()`), true, 'visite guidée ouverte');
    await touche('Escape');
    egal(await lire(`document.getElementById('accueil').hidden && !document.getElementById('app').inert`), true, 'page rendue après Échap');
    await touche('?');
    await touche('Escape');
    egal(await lire('S3D.UI.modalOpen()'), false, 'fenêtre après Échap');
  }],
  ['monter un escalier pendant la visite', async () => {
    await lire(`(() => {
      const M = S3D.Model, W = (a, b, c, d) => M.addWall({ x: a, y: b }, { x: c, y: d }, { t: 0.2 });
      M.load(M.blank());
      W(0, 0, 4, 0); W(4, 0, 4, 8); W(4, 8, 0, 8); W(0, 8, 0, 0);
      M.addFurniture('stairs', 2, 4, { w: 1, d: 3, h: 2.7 });
      M.commit();
      M.addLevel('copy');
      M.addFurniture('tremie', 2, 4, { w: 1, d: 3 });
      M.commit();
      M.setLevel(0);
    })()`);
    await clic(await bouton('Vue 3D'));
    await lire(`(() => { const p = S3D.Visite.avancer({ x: 2, y: 6.5, h: 0 }, 0, -2), dos = p.h > 0; S3D.View3D.setMode('walk', { x: 2, y: dos ? 6.5 : 1.5 }); S3D.View3D.base.walk.yaw = dos ? 0 : Math.PI; })()`);
    await cdp.envoyer('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 });
    for (const t0 = Date.now(); (await lire('S3D.View3D.base.walk.h')) < 2.6 && Date.now() - t0 < 60000; ) await sleep(50);
    await cdp.envoyer('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 });
    for (const t0 = Date.now(); (await lire('S3D.View3D.base.etat.camera.position.y')) < 4.3 && Date.now() - t0 < 15000; ) await sleep(50);
    egal(await lire('[S3D.Model.state.cur, Math.round(S3D.View3D.base.etat.camera.position.y * 10) / 10]'), [1, 4.3], 'étage affiché et hauteur des yeux');
    await touche('Escape');
  }],
  ['déplacer, grouper et copier plusieurs meubles', async () => {
    await lire(`(() => { const M = S3D.Model; M.load(M.blank()); Object.assign(S3D.Editor.view, { scale: 80, ox: 150, oy: 120 }); for (const x of [1, 2, 3]) M.addFurniture('pouf', x, 1); M.commit(); })()`);
    await clic(await bouton('Plan 2D'));
    await lire('Object.assign(S3D.Editor.view, { scale: 80, ox: 150, oy: 120 })');
    const x = () => lire('S3D.Model.furniture.map((f) => [f.x, f.y])'), n = () => lire('S3D.Model.selFurn().length');
    const glisser = async (a, b, mod) => {
      const [p, q] = [await ecran(a), await ecran(b)], m = { modifiers: mod || 0 };
      await bouger(p);
      await souris('mousePressed', p, { clickCount: 1, ...m });
      for (const t of [0.3, 0.7, 1]) await souris('mouseMoved', { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }, { buttons: 1, ...m });
      await souris('mouseReleased', q, { clickCount: 1, ...m });
      await sleep(60);
    };
    const MAJ = 8;
    // un cadre autour des deux premiers, puis Maj + clic sur le troisième, deux fois
    await glisser({ x: 0.4, y: 0.4 }, { x: 2.4, y: 1.6 }, MAJ);
    egal(await n(), 2, 'meubles dans le cadre');
    const p3 = await ecran({ x: 3, y: 1 });
    for (const attendu of [3, 2]) {
      await souris('mousePressed', p3, { clickCount: 1, modifiers: MAJ });
      await souris('mouseReleased', p3, { clickCount: 1, modifiers: MAJ });
      egal(await n(), attendu, 'meubles après Maj + clic');
    }
    await glisser({ x: 1, y: 1 }, { x: 1.5, y: 2 });
    egal(await x(), [[1.5, 2], [2.5, 2], [3, 1]], 'places après le glisser');
    // groupés, un clic les prend tous les deux, un double-clic un seul
    await touche('g', CTRL);
    await touche('Escape');
    await clic(await ecran({ x: 2.5, y: 2 }));
    egal(await n(), 2, 'meubles après un clic sur le groupe');
    await sleep(500);
    await doubleClic(await ecran({ x: 2.5, y: 2 }));
    egal(await n(), 1, 'meubles après un double-clic');
    await clic(await bouton('Prendre tout le groupe'));
    await touche('c', CTRL);
    await bouger(await ecran({ x: 4, y: 4 }));
    await touche('v', CTRL);
    egal((await x()).slice(3), [[3.5, 4], [4.5, 4]], 'places de la copie');
    await touche('a', CTRL);
    egal([await n(), await lire('String(getSelection())')], [5, ''], 'tout sélectionner');
    await touche('Delete');
    egal(await x(), [], 'meubles après Suppr');
  }],
  ['écrire une note avec une flèche, la déplacer, la corriger', async () => {
    await lire('S3D.Model.load(S3D.Model.blank())');
    await lire('Object.assign(S3D.Editor.view, { scale: 80, ox: 150, oy: 120 })');
    await touche('n');
    const tirer = async (a, b) => {
      const [p, q] = [await ecran(a), await ecran(b)];
      await bouger(p);
      await souris('mousePressed', p, { clickCount: 1 });
      for (const t of [0.4, 1]) await souris('mouseMoved', { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }, { buttons: 1 });
      await souris('mouseReleased', q, { clickCount: 1 });
      await sleep(80);
    };
    await tirer({ x: 1, y: 1 }, { x: 2, y: 2 });
    await taper('GAINE');
    await touche('Enter');
    const notes = () => lire('S3D.Model.level.notes.map((n) => [n.texte, n.x, n.y, n.fx, n.fy])');
    egal(await notes(), [['GAINE', 2, 2, 1, 1]], 'note posée');
    await tirer({ x: 2, y: 2 }, { x: 3, y: 2 });
    await tirer({ x: 1, y: 1 }, { x: 1, y: 3 });
    egal(await notes(), [['GAINE', 3, 2, 1, 3]], 'texte puis pointe déplacés');
    await doubleClic(await ecran({ x: 3, y: 2 }));
    await touche('a', CTRL);
    await taper('VMC');
    await clic(await ecran({ x: 5, y: 4 }));
    egal((await notes())[0][0], 'VMC', 'texte corrigé');
    // Échap pendant la saisie : rien n'est posé
    await touche('n');
    await clic(await ecran({ x: 4, y: 4 }));
    await sleep(80);
    await taper('RATE');
    await touche('Escape');
    egal((await notes()).length, 1, 'notes après Échap');
  }],
  ['poser une prise au mur, la choisir par son symbole, la masquer', async () => {
    await lire('(() => { const M = S3D.Model; M.load(M.blank()); [[0, 0, 4, 0], [4, 0, 4, 3], [4, 3, 0, 3], [0, 3, 0, 0]].forEach(([a, b, c, d]) => M.addWall({ x: a, y: b }, { x: c, y: d }, { t: 0.2 })); M.commit(); Object.assign(S3D.Editor.view, { scale: 80, ox: 150, oy: 120 }); const s = document.getElementById("catSearch"); s.value = "prise simple"; s.dispatchEvent(new Event("input")); })()');
    await clic(await centre(`document.querySelector('.card')`));
    await clic(await centre(`document.querySelector('.card')`));
    const f = await lire('S3D.Model.furniture.map((f) => [f.type, Math.round(f.elev * 100 + f.h * 50)])');
    egal(f, [['elec_prise', 30], ['elec_prise', 30]], 'prises posées, et leur hauteur');
    egal(await lire('(() => { const [a, b] = S3D.Model.furniture; return Math.hypot(a.x - b.x, a.y - b.y) > 0.2; })()'), true, 'prises côte à côte');
    await touche('Escape');
    // un clic sur le symbole, devant le mur, prend la prise
    const s = await lire('S3D.Editor.base.centreSymbole(S3D.Model.furniture[0])');
    await clic(await ecran(s));
    egal(await lire('S3D.Model.sel && S3D.Model.sel.id === S3D.Model.furniture[0].id'), true, 'prise choisie');
    await remplir('Hauteur du milieu', '110');
    egal(await lire('Math.round((S3D.Model.furniture[0].elev + S3D.Model.furniture[0].h / 2) * 100)'), 110, 'hauteur');
    await lire('S3D.Model.state.settings.showElec = false; S3D.Model.select(null); S3D.Model.commit()');
    await clic(await ecran(s));
    egal(await lire('(S3D.Model.sel || {}).kind === "furniture"'), false, 'prise masquée');
    await lire('document.getElementById("catEffacer").click()');
  }],
  ['poser une arrivée d’eau, la voir sous l’évier, la masquer', async () => {
    await lire(`(() => { S3D.sample(); const M = S3D.Model, f = S3D.Face.pieces()[0].faces[0], d = S3D.Catalog.get('eau_deux'), p = S3D.U.add(f.o, S3D.U.add(S3D.U.mul(f.u, 1.6), S3D.U.mul(f.n, d.d / 2))); Object.assign(M.addFurniture('eau_deux', p.x, p.y), { x: p.x, y: p.y, rot: 0 }); M.commit(); S3D.Editor.fit(); })()`);
    await sleep(100);
    const s = await lire('S3D.Editor.base.centreSymbole(S3D.Model.furniture[S3D.Model.furniture.length - 1])');
    await clic(await ecran(s));
    egal(await lire('S3D.Model.selFurn().map((f) => f.type)'), ['eau_deux'], 'choisie par son symbole, par-dessus l’évier');
    await remplir('Hauteur du milieu', '55');
    egal(await lire('Math.round((S3D.Model.selFurn()[0].elev + 0.03) * 1000)'), 550, 'hauteur');
    await touche('Escape');
    await clic(await champ('Plomberie'));
    await clic(await ecran(s));
    egal(await lire('S3D.Model.selFurn().some((f) => f.type === "eau_deux")'), false, 'masquée, elle ne se choisit plus');
    egal(await lire(`(() => { const n = (id) => (new TextDecoder('latin1').decode(S3D.Editor.toPDF(S3D.Impression.plans([0]).filter((p) => p.id === id), 'A4', 50)).match(/Type \\/Page /g) || []).length; return [n('eau'), n('murs')]; })()`), [2, 1], 'page des quantités');
  }],
  ['poser un papier peint et un soubassement, annuler et rétablir', async () => {
    await lire(`(() => { const M = S3D.Model; M.load(M.blank()); [[0, 0], [4, 0], [4, 3], [0, 3]].forEach(([x, y], i, l) => M.addWall({ x, y }, { x: l[(i + 1) % 4][0], y: l[(i + 1) % 4][1] })); M.commit(); const w = M.walls[0]; M.select({ kind: 'wall', id: w.id, side: M.wallSideRoom(w.id, 'L') ? 'L' : 'R' }); })()`);
    const habit = () => lire(`(() => { const M = S3D.Model, w = M.walls[0], s = M.sel.side; return [(w['papier' + s] || {}).m || '', (w['soubas' + s] || {}).m || '']; })()`);
    const choisir = (modele) => lire(`(() => { const s = [...document.querySelectorAll('#props .row')].find((r) => r.querySelector('.lab').textContent === 'Soubassement').querySelector('select'); s.value = '${modele}'; s.dispatchEvent(new Event('change')); })()`);
    await sleep(80);
    await clic(await centre(`document.querySelector('.motif[title="Fleurs"]')`));
    egal(await habit(), ['fleurs', ''], 'papier choisi');
    await remplir('Taille du motif', '150');
    egal(await lire(`S3D.Model.walls[0]['papier' + S3D.Model.sel.side].k`), 1.5, 'taille du motif');
    await choisir('panneaux');
    await remplir('Hauteur de la plinthe', '12');
    egal(await lire(`S3D.Model.walls[0]['soubas' + S3D.Model.sel.side].ph`), 0.12, 'plinthe');
    await clic(await bouton('Pareil sur toute la pièce'));
    egal(await lire(`S3D.Model.walls.filter((w) => (w.papierL || w.papierR) && (w.soubasL || w.soubasR)).length`), 4, 'murs habillés');
    await lire('S3D.Model.undo()');
    await lire('S3D.Model.undo()');
    await lire('S3D.Model.undo()');
    await sleep(80);
    egal([await habit(), !!(await champ('Hauteur de la plinthe'))], [['fleurs', ''], false], 'soubassement annulé, ses champs partis');
    await clic(await centre(`document.querySelector('.motif[title="Sans papier peint"]')`));
    egal(await habit(), ['', ''], 'papier retiré');
  }],
  ['aligner des meubles, les ranger dans « Mes groupes » et les reposer', async () => {
    await lire(`(() => { const M = S3D.Model; M.load(M.blank()); const l = [[1, 1], [2, 1.3], [4, 1.1]].map(([x, y]) => M.addFurniture('pouf', x, y)); M.commit(); M.selectFurn(l.map((f) => f.id)); })()`);
    await clic(await bouton('En haut'));
    await clic(await bouton('Répartir en largeur'));
    egal(await lire('S3D.Model.furniture.map((f) => [f.x, f.y])'), [[1, 1], [2.5, 1], [4, 1]], 'places');
    await clic(await bouton('Ranger dans « Mes groupes »'));
    await touche('a', CTRL);
    await taper('TROIS');
    await touche('Enter');
    const carte = () => centre(`[...document.querySelectorAll('.card')].find((c) => c.textContent.includes('TROIS'))`);
    const p = await carte();
    if (!p) throw new Error('le groupe n’est pas dans le catalogue');
    await clic(p);
    egal(await lire('[S3D.Model.furniture.length, S3D.Model.estGroupe(S3D.Model.selFurn())]'), [6, true], 'meubles posés, et groupés');
    // la recherche le trouve, un filtre par pièce non
    await lire('(() => { const c = document.getElementById("catSearch"); c.value = "trois"; c.dispatchEvent(new Event("input")); })()');
    egal(!!(await carte()), true, 'groupe trouvé par son nom');
    await lire('document.getElementById("catEffacer").click()');
    await lire('S3D.Groupes.retirer(S3D.Groupes.list()[0].id); S3D.UI.renderCatalog()');
    egal(await carte(), null, 'groupe retiré');
  }],
  ['proposer une mise à jour, et ne pas insister', async () => {
    await lire(`(() => { window.ouvert = []; window.open = (u) => ouvert.push(u); window.neuve = async () => ({ version: '99.0.0', fichier: 'https://exemple.test/fichier', notes: 'https://exemple.test/notes' }); return S3D.UI.verifierMaj(async () => null); })()`);
    const visible = () => lire('!document.getElementById("maj").hidden');
    egal(await visible(), false, 'bandeau sans nouvelle version');
    await lire('S3D.UI.verifierMaj(neuve)');
    egal(await visible(), true, 'bandeau');
    await clic(await bouton('Télécharger'));
    egal(await lire('ouvert'), ['https://exemple.test/fichier'], 'adresse ouverte');
    await clic(await bouton('Compris'));
    await lire('S3D.UI.verifierMaj(neuve)');
    await clic(await bouton('Plus tard'));
    await lire('S3D.UI.verifierMaj(neuve)');
    egal(await visible(), false, 'bandeau après « Plus tard »');
  }],
  ['garder plusieurs plans, et les retrouver après un redémarrage', async () => {
    const pret = async () => {
      for (const t0 = Date.now(); !(await lire(PRET)); await sleep(100)) if (Date.now() - t0 > 20000) throw new Error('« Mes plans » ne démarre pas');
    };
    const noms = () => lire('[...document.querySelectorAll(".plan > input")].map((i) => i.value).sort()');
    await pret();
    await lire('S3D.sample(); S3D.Model.state.name = "Premier"; S3D.Model.commit()');
    // un nouveau plan, vide : le premier reste
    await clic(await bouton('Nouveau'));
    await clic(await centre(`document.querySelector('.choice button')`));
    await attendre('S3D.Model.walls.length === 0', 'plan vide');
    await lire('S3D.Model.state.name = "Second"; S3D.Model.commit()');
    // la disquette enregistre tout de suite, et le dit
    await clic(await centre('document.getElementById("btnSave")'));
    await attendre('!document.getElementById("toast").hidden && document.getElementById("toast").textContent === "Plan enregistré dans Maquetto" && S3D.Plans.liste().some((f) => f.nom === "Second")', 'plan enregistré');
    await clic(await bouton('Mes plans'));
    await attendre('!!document.querySelector(".plan")', 'liste des plans');
    egal(await noms(), ['Premier', 'Second'], 'plans de la liste');
    egal(await lire('document.querySelectorAll(".plan img").length'), 1, 'aperçu du plan qui a des murs');
    // une image trop lourde pour localStorage, puis on ferme et on rouvre
    await clic(await bouton('Fermer'));
    await lire('S3D.Model.setBg({ src: "data:image/png;base64," + "A".repeat(12e6), x: 0, y: 0, mpp: 0.01 }); S3D.Plans.sauver()');
    egal(await lire('[S3D.Model.garde, document.getElementById("garde").textContent]'), ['sansImages', 'Enregistré'], 'état avec une grosse image');
    await cdp.envoyer('Page.reload');
    await sleep(500);
    await pret();
    egal(await lire('[S3D.Model.state.name, S3D.Model.bg && S3D.Model.bg.src.length > 1e7]'), ['Second', true], 'plan retrouvé, avec son image');
    // revenir au premier
    await clic(await bouton('Mes plans'));
    await attendre('!!document.querySelector(".plan")', 'liste des plans');
    await clic(await centre(`[...document.querySelectorAll('.plan')].find((p) => p.querySelector('input').value === 'Premier').querySelector('.plan-image')`));
    await attendre('S3D.Model.state.name === "Premier"', 'premier plan');
    egal(await lire('S3D.Model.walls.length > 4'), true, 'murs du premier plan');
  }],
  ['comparer deux plans, en 2D et en 3D', async () => {
    // le plan ouvert, et sa copie où un meuble a bougé, un autre est parti, un troisième est arrivé
    await lire(`(async () => { const P = S3D.Plans, M = S3D.Model; await P.nouveau(() => S3D.sample()); const id = M.planId, copie = await P.dupliquer(id); await P.ouvrir(copie); M.state.name = 'Essai'; const l = M.furniture, i = l.findIndex((f) => f.type === 'plant'); l.splice(i, 1); l.find((f) => f.type === 'tv').x += 0.4; M.addFurniture('stool', 3, 3); M.commit(); await P.sauver(); await P.ouvrir(id); window.idCopie = copie; })()`);
    await clic(await bouton('Mes plans'));
    const pret = async (expr, quoi) => {
      for (const t0 = Date.now(); !(await lire(expr)); await sleep(100)) if (Date.now() - t0 > 20000) throw new Error('pas de ' + quoi);
    };
    await pret('!!document.querySelector(".plan")', 'liste des plans');
    // les boutons restent dans leur carte ; ils passent à la ligne si la police est large
    const boutons = () => lire(`[...document.querySelectorAll('.plan-actions')].map((a) => { const b = [...a.children].map((x) => x.getBoundingClientRect()), c = a.getBoundingClientRect(); return b.every((x) => x.left >= c.left - 0.5 && x.right <= c.right + 0.5); }).every(Boolean)`);
    egal(await boutons(), true, 'boutons dans leur carte');
    await lire('document.querySelector(".plans").style.width = "200px"');
    egal(await lire(`[...document.querySelectorAll('.plan-actions')].every((a) => a.scrollWidth <= a.clientWidth)`), true, 'boutons dans une carte étroite');
    await lire('document.querySelector(".plans").style.width = ""');
    await clic(await centre(`[...document.querySelectorAll('.plan')].find((p) => p.querySelector('input').value === 'Essai').querySelector('.plan-actions button')`));
    await pret('!!document.querySelector(".ecart")', 'comparaison');
    egal(await lire(`[...document.querySelectorAll('.ecart')].map((e) => [e.querySelector('b').textContent, e.querySelector('small').textContent])`), [['Télévision', 'Déplacé · 40 cm'], ['Tabouret de bar', 'Ajouté'], ['Plante verte', 'Retiré']], 'différences');
    // les deux plans se dessinent, ne sont pas pareils, et bougent ensemble
    const images = () => lire(`(async () => { await new Promise((r) => setTimeout(r, 300)); return [...document.querySelectorAll('.volet canvas')].map((c) => c.toDataURL().length); })()`);
    const depart = await images();
    egal([depart[0] > 5000, depart[1] > 5000, depart[0] !== depart[1]], [true, true, true], 'dessins 2D');
    const p = await centre(`document.querySelector('.volet')`);
    await souris('mousePressed', p);
    await souris('mouseMoved', { x: p.x + 60, y: p.y + 40 });
    await souris('mouseReleased', { x: p.x + 60, y: p.y + 40 });
    const bouge = await images();
    egal([bouge[0] !== depart[0], bouge[1] !== depart[1]], [true, true], 'les deux plans bougent');
    await clic(await centre(`document.querySelector('.ecart')`));
    await clic(await centre(`[...document.querySelectorAll('.comparer-choix button')].find((b) => b.textContent === '3D')`));
    const trois = await images();
    egal([trois[0] > 5000, trois[1] > 5000, trois[0] !== trois[1]], [true, true, true], 'dessins 3D');
    // le plan ouvert n'a pas bougé, et la page se retrouve comme avant
    const avant = await lire('[S3D.Model.planId !== idCopie, S3D.Model.furniture.some((f) => f.type === "plant"), S3D.View3D.base.etat.scene.children.includes(S3D.View3D.base.etat.root)]');
    await touche('Escape');
    await sleep(200);
    egal([avant, await lire('[document.getElementById("comparer").hidden, document.getElementById("app").inert, S3D.Editor.base.canvas.width === Math.round(S3D.Editor.base.canvas.parentNode.clientWidth * devicePixelRatio)]')], [[true, true, true], [true, false, true]], 'après la comparaison');
    // ouvrir l'autre plan depuis la comparaison, en 3D
    await lire('S3D.UI.comparer(idCopie)');
    await clic(await centre(`[...document.querySelectorAll('.comparer-choix button')].find((b) => b.textContent === '3D')`));
    await sleep(200);
    await clic(await bouton('Ouvrir ce plan'));
    await pret('S3D.Model.planId === idCopie', 'plan ouvert');
    egal(await lire('document.getElementById("comparer").hidden'), true, 'comparaison fermée');
  }],
  ['prévenir quand rien ne peut être enregistré', async () => {
    await lire(`(() => { window.vraiPut = IDBObjectStore.prototype.put; window.vraiSet = Storage.prototype.setItem; IDBObjectStore.prototype.put = Storage.prototype.setItem = () => { throw new Error('plein'); }; S3D.Model.commit(); return S3D.Plans.sauver(); })()`);
    egal(await lire('[document.getElementById("garde").textContent, document.querySelector(".dialog h2").textContent]'), ['Non enregistré', 'Votre plan n’est pas enregistré'], 'alerte');
    await clic(await bouton('Plus tard'));
    await lire('(() => { IDBObjectStore.prototype.put = vraiPut; Storage.prototype.setItem = vraiSet; S3D.Model.commit(); return S3D.Plans.sauver(); })()');
    egal(await lire('document.getElementById("garde").textContent'), 'Enregistré', 'état une fois réparé');
  }],
  ['garder le plan entier quand son volet rétrécit', async () => {
    await lire('S3D.sample()');
    await clic(await bouton('Plan 2D'));
    await sleep(150);
    await clic(await bouton('Cadrer'));
    // les quatre coins du plan sont dans le volet
    const entier = () => lire(`(() => { const { toS, etat } = S3D.Editor.base; return [toS({ x: 0, y: 0 }), toS({ x: 8, y: 6.4 })].every((p) => p.x > 0 && p.y > 0 && p.x < etat.W && p.y < etat.H); })()`);
    egal(await entier(), true, 'plan entier, seul');
    await clic(await bouton('2D + 3D'));
    await sleep(150);
    egal(await entier(), true, 'plan entier, à côté de la 3D');
    // après un zoom à la main, le milieu reste au milieu
    await lire('S3D.Editor.zoom(2)');
    const milieu = () => lire('(() => { const c = S3D.Editor.centerWorld(); return [c.x, c.y].map((v) => Math.round(v * 100)); })()'), avant = await milieu();
    await clic(await bouton('Plan 2D'));
    await sleep(150);
    egal(await milieu(), avant, 'milieu du plan');
  }],
  ['montrer que l’analyse d’une photo est en cours', async () => {
    // un faux relais, qui répond quand on le lui dit
    await lire(`(async () => {
      window.S3D_RELAIS = 'https://exemple.test/meuble';
      window.vraiFetch = window.fetch;
      window.fetch = () => new Promise((ok) => (window.repondre = (corps, bon) => ok({ ok: bon, status: bon ? 200 : 500, json: async () => corps })));
      S3D.UI.photoDialog();
      ${PHOTO}
    })()`);
    const etat = () => lire(`(() => { const b = document.querySelector('.dialog button.primary'); return b && [b.disabled, !!b.querySelector('.roue'), b.textContent.replace(/\\d+/, 'N'), document.querySelector('.dialog select, .dialog input').disabled]; })()`);
    await clic(await bouton('Analyser la photo'));
    egal(await etat(), [true, true, 'Analyse… N s', true], 'pendant');
    await clic({ x: 5, y: 300 });
    egal(await lire('S3D.UI.modalOpen()'), true, 'un clic à côté ne ferme pas');
    await lire(`repondre({ error: 'Raté pour voir' }, false)`);
    await sleep(60);
    egal([await etat(), await lire('document.querySelector(".ai-status").textContent')], [[false, false, 'Analyser la photo', false], 'Raté pour voir'], 'après une erreur');
    await clic(await bouton('Analyser la photo'));
    await lire(`repondre({ out: { name: 'Coffre', base: 'box', width_cm: 80, depth_cm: 40, height_cm: 50, elev_cm: 0, color: '#aa8855', color2: '#333333', parts: [] } }, true)`);
    await sleep(150);
    egal(await lire('document.querySelector(".dialog").textContent.includes("Dimensions estimées par Claude")'), true, 'résultat');
    await lire('S3D.UI.closeModal(); window.fetch = vraiFetch; delete window.S3D_RELAIS');
  }],
  ['importer une photo avec sa propre clé', async () => {
    // un faux Claude, qui note ce qu'il reçoit ; la clé protégée du site est mise de côté, pour que la fenêtre demande une clé
    await lire(`(async () => {
      localStorage.setItem('simu3d.modeleClaude', 'claude-sonnet-5-5');
      window.cleDuSite = window.S3D_CLE;
      window.S3D_CLE = null;
      window.vraiFetch = window.fetch;
      window.recu = [];
      window.fetch = async (url, o) => {
        recu.push([url, o.headers['anthropic-beta'], JSON.parse(o.body)]);
        return { ok: true, status: 200, json: async () => window.reponse };
      };
      S3D.UI.photoDialog();
      ${PHOTO}
      document.querySelector('.ai-key input').value = 'cle-fictive';
    })()`);
    egal(await lire('document.querySelector(".dialog select").value'), 'claude-sonnet-5-6', 'un choix gardé sous l’ancien nom du modèle');
    const meuble = { name: 'Coffre', base: 'box', width_cm: 80, depth_cm: 40, height_cm: 50, elev_cm: 0, color: '#aa8855', color2: '#333333', confidence: 'bonne', note: '', pieces: [] };
    const content = [{ type: 'thinking' }, { type: 'text', text: '{"name":"Coupé' }, { type: 'text', text: JSON.stringify(meuble) }];
    const repondre = (r) => lire('window.reponse = ' + JSON.stringify(r));
    // une réponse hors de la forme demandée n'est pas lue, même si son texte a l'air bon
    await repondre({ stop_reason: 'schema_enforcement_failed', content });
    await clic(await bouton('Analyser la photo'));
    await attendre('(document.querySelector(".ai-status") || {}).textContent === "La réponse de Claude est incomplète. Réessayez."', 'le refus d’une réponse hors de la forme demandée');
    // une bonne réponse se lit dans son dernier bloc de texte
    await repondre({ stop_reason: 'end_turn', model: 'claude-sonnet-5-6', content, usage: { input_tokens: 5000, output_tokens: 4000 } });
    await clic(await bouton('Analyser la photo'));
    await attendre('[...document.querySelectorAll(".dialog input")].some((i) => i.value === "Coffre")', 'le meuble du dernier bloc');
    egal(await lire('document.getElementById("toast").textContent'), 'Photo analysée (environ 0,05 $)', 'le prix');
    egal(await lire('recu.map((r) => [r[0], r[1], r[2].model, r[2].fallbacks])'), Array(2).fill(['https://api.anthropic.com/v1/messages', 'server-side-fallback-2026-07-01', 'claude-sonnet-5-6', 'default']), 'ce qui part vers Claude');
    egal(await lire('localStorage.getItem("simu3d.modeleClaude")'), 'claude-sonnet-5-6', 'le choix gardé');
    await lire(`(() => {
      S3D.UI.closeModal();
      window.fetch = vraiFetch;
      window.S3D_CLE = cleDuSite;
      for (const k of ['simu3d.cleClaude', 'simu3d.modeleClaude']) localStorage.removeItem(k);
    })()`);
  }],
  ['dans l’application de bureau, le champ de la clé n’écrit rien d’autre', async () => {
    // l'application garde la clé elle-même : ni bouton « Protéger… », ni texte à côté du champ
    await lire(`(() => { window.S3D_APP = { keyState: async () => ({ has: false }) }; S3D.UI.photoDialog(); })()`);
    await sleep(60);
    const champ = await lire('(() => { const c = document.querySelector(".ai-key"); return [c.textContent, c.querySelectorAll("input").length, c.querySelectorAll("button").length]; })()');
    await lire('S3D.UI.closeModal(); delete window.S3D_APP');
    egal(champ, ['', 1, 0], 'à côté du champ');
  }],
  ['lister les meubles', async () => {
    await clic(await bouton('Exporter ▾'));
    await clic(await bouton('Liste des meubles…'));
    const vu = await lire(`[...document.querySelectorAll('.inventaire tbody tr:not(.piece)')].reduce((n, r) => n + +r.lastChild.textContent, 0)`);
    egal(vu, await lire('S3D.Model.level.furniture.length'), 'meubles dans la liste');
    await clic(await bouton('Fermer'));
    egal(await lire('S3D.UI.modalOpen()'), false, 'fenêtre ouverte');
  }],
  ['glisser une fiche du catalogue sur le plan, puis dans la vue 3D', async () => {
    await clic(await bouton('2D + 3D'));
    await lire(`(() => { const M = S3D.Model; M.load(M.blank()); Object.assign(S3D.Editor.view, { scale: 60, ox: 40, oy: 40 }); S3D.Editor.requestDraw(); })()`);
    await sleep(200);
    const poses = () => lire('S3D.Model.level.furniture.map((f) => [f.type, f.x, f.y])');
    const fiche = () => centre(`[...document.querySelectorAll('.card')].find((c) => c.offsetParent && c.textContent === 'Fauteuil')`);
    // lâchée sur le plan : le meuble se pose sous le curseur
    egal(await glisser(await fiche(), await ecran({ x: 3, y: 2 })), 'armchair', 'ce que la fiche transporte');
    egal(await poses(), [['armchair', 3, 2]], 'meuble lâché sur le plan');
    egal(await lire('[S3D.dragType, S3D.Model.sel.kind]'), [null, 'furniture'], 'glisser fini, meuble choisi');
    // lâchée dans la vue 3D : le meuble se pose au sol, sous le curseur
    const vue = await lire(`(() => { const r = S3D.View3D.base.etat.dom.getBoundingClientRect(); return { x: r.left + r.width * 0.3, y: r.top + r.height * 0.7 }; })()`);
    await glisser(await fiche(), vue);
    const ecart = await lire(`(() => { const f = S3D.Model.level.furniture[1], e = S3D.View3D.base.etat, r = e.dom.getBoundingClientRect(), p = new THREE.Vector3(f.x, 0, f.y).project(e.camera);
      return Math.round(Math.hypot(r.left + (p.x + 1) / 2 * r.width - ${vue.x}, r.top + (1 - p.y) / 2 * r.height - ${vue.y})); })()`);
    egal([(await poses()).length, ecart < 12], [2, true], 'meuble lâché dans la vue 3D, à ' + ecart + ' px du curseur');
  }],
  ['créer un meuble sur mesure, dans les bornes', async () => {
    const avant = await lire('S3D.Lib.list().length');
    await clic(await centre(`document.getElementById('btnNewFurn')`));
    egal(await lire(`document.querySelector('.dialog h2').textContent`), 'Créer un meuble sur mesure', 'fenêtre');
    const saisir = async (champ, texte) => {
      await clic(await centre(`document.querySelectorAll('#modal input[type=text], #modal input[type=number]')[${champ}]`));
      await touche('a', CTRL);
      await taper(texte);
    };
    // nom, largeur, profondeur, hauteur : une profondeur nulle est ignorée, une hauteur démesurée est ramenée à 10 m
    for (const [champ, texte] of [[0, 'Coffre'], [1, '120'], [2, '0'], [3, '99999']]) await saisir(champ, texte);
    await clic(await bouton('Créer et placer'));
    const garde = await lire('(() => { const d = S3D.Lib.list().slice(-1)[0]; return [S3D.Lib.list().length, d.name, d.w, d.d, d.h, d.elev]; })()');
    egal(garde, [avant + 1, 'Coffre', 1.2, 0.5, 10, 0], 'modèle gardé dans « Mes meubles »');
    egal(await lire('(() => { const M = S3D.Model, f = M.furnById(M.sel.id); return [f.type === S3D.Lib.list().slice(-1)[0].id, f.w, f.d, f.h]; })()'), [true, 1.2, 0.5, 10], 'meuble posé');
    egal(await lire(`[...document.querySelectorAll('.card')].filter((c) => c.offsetParent && c.querySelector('span').textContent === 'Coffre').length`), 1, 'fiche dans le catalogue');
  }],
  ['mesurer de la télé au canapé', async () => {
    await clic(await bouton('Plan 2D'));
    await lire(`(() => { S3D.sample(); Object.assign(S3D.Editor.view, { scale: 80, ox: 60, oy: 60 }); S3D.Editor.requestDraw(); })()`);
    await clic(await centre(`document.querySelector('[data-tool="measure"]')`));
    // devant la télé, près de son coin : le coin attire avant le bord. Puis près du bord du canapé : la mesure se met d'équerre
    await clic(await ecran({ x: 0.385, y: 5.5 }));
    await clic(await ecran({ x: 2.55, y: 5.5 }));
    egal(await lire('S3D.Editor.base.etat.mesures.map(([a, b]) => [a.x, a.y, b.x, b.y].map((v) => Math.round(v * 1000) / 1000))'), [[0.375, 5.525, 2.575, 5.525]], 'points de la mesure');
    await touche('Escape');
    await touche('Escape');
    egal(await lire('[S3D.Editor.base.etat.mesures.length, S3D.Editor.tool]'), [0, 'select'], 'après deux Échap');
  }],
];

async function essai() {
  const nav = spawn(navigateur(), [
    '--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + profil, '--no-first-run', '--no-default-browser-check',
    '--window-size=1400,900', '--enable-unsafe-swiftshader', ...(process.platform === 'linux' ? ['--no-sandbox'] : []), page,
  ], { stdio: 'ignore' });
  try {
    let cible = null;
    for (const t0 = Date.now(); !cible && Date.now() - t0 < 30000; await sleep(200)) {
      const l = await fetch('http://127.0.0.1:' + PORT + '/json').then((r) => r.json()).catch(() => []);
      cible = l.find((x) => x.type === 'page' && x.url.startsWith('file:'));
    }
    if (!cible) throw new Error('le navigateur n’a pas ouvert la page');
    cdp = await connecter(cible.webSocketDebuggerUrl);
    await cdp.envoyer('Runtime.enable');
    if (+process.env.RALENTI > 1) await cdp.envoyer('Emulation.setCPUThrottlingRate', { rate: +process.env.RALENTI });
    await cdp.envoyer('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
    for (const t0 = Date.now(); !(await lire(PRET)); await sleep(200)) if (Date.now() - t0 > 30000) throw new Error('Maquetto ne démarre pas');
    let rates = 0;
    for (const [nom, f] of ESSAIS) {
      try {
        await f();
        console.log('ok   ' + nom);
      } catch (e) {
        rates++;
        console.log('RATÉ ' + nom + '\n     ' + e.message);
      }
    }
    if (cdp.erreurs.length) {
      rates++;
      console.log('RATÉ erreurs dans la page :\n     ' + cdp.erreurs.join('\n     '));
    }
    cdp.fermer();
    return rates;
  } finally {
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(nav.pid), '/t', '/f']);
    else nav.kill('SIGKILL');
    await sleep(300);
    try {
      fs.rmSync(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    } catch (e) { /* profil encore tenu par le navigateur */ }
  }
}
essai().then((rates) => {
  console.log(rates ? rates + ' essai(s) raté(s)' : 'Interface : tout va bien');
  process.exit(rates ? 1 : 0);
}, (e) => {
  console.error('ÉCHEC : ' + e.message);
  process.exit(1);
});
