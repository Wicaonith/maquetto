// Ouvre l'application de bureau et vérifie qu'elle marche, avec un dossier de données jetable et un faux service Claude :
//   node tools/essai-app.js dist/Maquetto.exe
//   node tools/essai-app.js dist/mac-universal/Maquetto.app/Contents/MacOS/Maquetto
//   node tools/essai-app.js .          sans rien fabriquer : l'application est lancée depuis le code
// Sort en erreur si quelque chose ne va pas : la pipeline ne publie alors rien.
'use strict';
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { spawn, spawnSync } = require('child_process');

const cible = path.resolve(process.argv[2] || 'dist/Maquetto.exe'), PORT = 9444, API = 5178;
// le dossier du code (celui du package.json) au lieu d'un programme : Electron ouvre l'application qui s'y trouve
const duCode = fs.existsSync(path.join(cible, 'package.json')), exe = duCode ? require('electron') : cible;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'maquetto-essai-'));

// joué dans la page de l'application
const dansLaPage = async () => {
  const S = window.S3D, C = S.Catalog, M = S.Model, r = { ennuis: [] };
  const verifie = (ok, quoi) => ok || r.ennuis.push(quoi);
  verifie(S.View3D.ok, 'la vue 3D ne démarre pas');
  verifie(typeof window.require === 'undefined', 'la page a accès à Node');
  const gl = document.createElement('canvas').getContext('webgl2'), info = gl && gl.getExtension('WEBGL_debug_renderer_info');
  r.rendu = gl ? gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : 'aucun';
  const modeles = C.list().concat(C.retires());
  verifie(modeles.length > 100, 'le catalogue est vide ou incomplet');
  for (const d of modeles) {
    try {
      C.build({ type: d.id, w: d.w, d: d.d, h: d.h });
    } catch (e) {
      r.ennuis.push('meuble « ' + d.id + ' » : ' + e.message);
    }
  }
  verifie(M.level.walls.length > 0 && M.level.furniture.length > 0, 'l’appartement d’exemple est vide');
  const avant = M.level.furniture.length;
  S.Editor.place(modeles[0].id, { x: 1, y: 1 });
  M.importJSON(M.exportJSON());
  verifie(M.level.furniture.length === avant + 1, 'un plan enregistré puis rouvert a perdu un meuble');
  await window.S3D_APP.setKey('cle-fictive');
  const a = await window.S3D_APP.analyse({ kind: 'meuble', model: 'claude-sonnet-5-6', image: 'A'.repeat(400), hint: '', bases: window.S3D.Catalog.photoBases().map((d) => ({ id: d.id, name: d.name })) });
  verifie(a.out && a.out.name === 'Essai', 'l’import par photo ne répond pas : ' + (a.error || ''));
  verifie(a.model === 'claude-sonnet-5-6', 'le modèle choisi n’est pas celui demandé à Claude : ' + a.model);
  await window.S3D_APP.forgetKey();
  verifie(!(await window.S3D_APP.keyState()).has, 'la clé oubliée est encore là');
  // le plan est enregistré, et sa copie du jour est écrite
  for (let i = 0; i < 50 && !(S.Sauvegarde.etat && S.Sauvegarde.etat.ok); i++) await new Promise((ok) => setTimeout(ok, 200));
  verifie(S.Plans.disponible() && S.Plans.enregistre(), 'le plan n’est pas enregistré');
  verifie(S.Sauvegarde.etat && S.Sauvegarde.etat.ok, 'la copie automatique ne s’écrit pas');
  verifie(!document.getElementById('accueil').hidden, 'la visite guidée ne s’ouvre pas au premier lancement');
  verifie(/^\d+\.\d+\.\d+$/.test(window.S3D_APP.version), 'version inconnue');
  r.modeles = modeles.length;
  return r;
};

// le faux service répond au nom du modèle demandé
const service = http.createServer((q, res) => {
  let recu = '';
  q.setEncoding('utf8').on('data', (d) => (recu += d)).on('end', () => {
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: JSON.parse(recu).model, stop_reason: 'end_turn', content: [{ type: 'text', text: '{"name":"Essai"}' }], usage: { input_tokens: 1, output_tokens: 1 } }));
  });
});

const cdp = async (url, method, params) => {
  const ws = new WebSocket(url);
  await new Promise((ok, ko) => ((ws.onopen = ok), (ws.onerror = () => ko(new Error('connexion à l’application impossible')))));
  const rep = new Promise((r) => ((ws.onmessage = (e) => r(JSON.parse(e.data))), (ws.onclose = () => r({}))));
  ws.send(JSON.stringify({ id: 1, method, params }));
  const m = await rep;
  ws.close();
  return m;
};

// La fenêtre existe avant sa page : attend que Maquetto ait fini de se charger, 60 s au plus.
async function pageChargee(url) {
  const prete = 'document.readyState === "complete" && typeof window.S3D === "object"';
  const fin = Date.now() + 60000;
  while (Date.now() < fin) {
    // une page en plein chargement ne répond pas toujours : on redemande
    const m = await Promise.race([cdp(url, 'Runtime.evaluate', { expression: prete, returnByValue: true }).catch(() => ({})), sleep(5000).then(() => ({}))]);
    if (m.result && m.result.result && m.result.result.value === true) return;
    await sleep(500);
  }
  throw new Error('la page ne se charge pas');
}

async function essai() {
  await new Promise((r) => service.listen(API, '127.0.0.1', r));
  const env = Object.assign({}, process.env, { ANTHROPIC_BASE_URL: 'http://127.0.0.1:' + API, MAQUETTO_COPIES: path.join(data, 'copies') });
  delete env.ELECTRON_RUN_AS_NODE;
  // swiftshader : la 3D se dessine sans carte graphique, comme sur les machines Windows de GitHub
  const t0 = Date.now(), app = spawn(exe, ['--user-data-dir=' + data, '--remote-debugging-port=' + PORT, '--enable-unsafe-swiftshader', ...(duCode ? [cible] : [])], { env });
  const fini = new Promise((r) => app.on('exit', r));
  const lire = (p) => fetch('http://127.0.0.1:' + PORT + p).then((r) => r.json()).catch(() => null);
  try {
    let page = null;
    while (!page && Date.now() - t0 < 90000) {
      await sleep(300);
      page = ((await lire('/json')) || []).find((x) => x.type === 'page');
    }
    if (!page) throw new Error('aucune fenêtre après 90 s');
    console.log('Fenêtre ouverte en ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
    await pageChargee(page.webSocketDebuggerUrl);
    await sleep(3000);
    const m = await Promise.race([
      cdp(page.webSocketDebuggerUrl, 'Runtime.evaluate', { expression: '(' + dansLaPage + ')()', awaitPromise: true, returnByValue: true }),
      sleep(60000).then(() => { throw new Error('l’application ne répond plus'); }),
    ]);
    const r = m.result && m.result.result && m.result.result.value;
    if (!r) throw new Error('erreur dans la page : ' + JSON.stringify(m.result && m.result.exceptionDetails));
    console.log('Rendu 3D : ' + r.rendu);
    if (r.ennuis.length) throw new Error(r.ennuis.join('\n  '));
    console.log(r.modeles + ' meubles construits, plan rouvert, import par photo simulé, copie automatique écrite : tout va bien');
    cdp((await lire('/json/version')).webSocketDebuggerUrl, 'Browser.close').catch(() => {});
    if ((await Promise.race([fini, sleep(15000).then(() => 'non')])) === 'non') throw new Error('l’application ne se ferme pas');
  } finally {
    if (app.exitCode === null) {
      if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(app.pid), '/t', '/f']);
      else app.kill('SIGKILL');
    }
    service.close();
    try {
      fs.rmSync(data, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
    } catch (e) { /* dossier temporaire encore tenu par Windows */ }
  }
}
essai().then(() => process.exit(0), (e) => {
  console.error('ÉCHEC : ' + e.message);
  process.exit(1);
});
