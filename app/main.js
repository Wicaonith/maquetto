// Application de bureau (Electron), pour Windows et Mac : ouvre la fenêtre, garde la clé Claude chiffrée par le système et appelle Claude.
// La page est la même que dans un navigateur.
'use strict';
const { app, BrowserWindow, ipcMain, net, safeStorage, shell, Menu } = require('electron');
const path = require('path'), fs = require('fs');
const sdk = require('@anthropic-ai/sdk');
const relais = require('../lib/claude-relais.js'), copies = require('../lib/copies.js'), maj = require('../lib/mise-a-jour.js');

const Anthropic = sdk.default || sdk;
const MODELS = ['claude-opus-5-6', 'claude-sonnet-5-6', 'claude-haiku-5-5'];
const keyFile = () => path.join(app.getPath('userData'), 'cle-claude.bin');

// la clé Claude gardée par l'application, déchiffrée ; '' s'il n'y en a pas
async function readKey() {
  try {
    return (await safeStorage.decryptStringAsync(fs.readFileSync(keyFile()))).result;
  } catch (e) {
    return '';
  }
}

ipcMain.handle('cle:etat', async () => ({ has: !!(await readKey()) }));
ipcMain.handle('cle:definir', async (ev, key) => {
  key = typeof key === 'string' ? key.trim() : '';
  if (!key || key.length > 400) throw new Error('Clé vide ou illisible.');
  if (!(await safeStorage.isAsyncEncryptionAvailable())) throw new Error('Le système ne peut pas chiffrer la clé sur cet ordinateur.');
  fs.mkdirSync(path.dirname(keyFile()), { recursive: true });
  fs.writeFileSync(keyFile(), await safeStorage.encryptStringAsync(key));
  return true;
});
ipcMain.handle('cle:oublier', () => {
  fs.rmSync(keyFile(), { force: true });
  return true;
});
/** Ce que la page affiche quand Claude refuse la demande ou ne répond pas. @param {any} e l'erreur levée */
function messageDErreur(e) {
  if (e instanceof Anthropic.AuthenticationError) return 'Claude refuse cette clé. Vérifiez-la avec « Changer la clé ».';
  if (e instanceof Anthropic.PermissionDeniedError) return 'Cette clé n’a pas le droit d’utiliser ce modèle.';
  if (e instanceof Anthropic.RateLimitError) return 'Trop de demandes. Réessayez dans une minute.';
  if (e instanceof Anthropic.APIConnectionError) return 'Claude ne répond pas. Vérifiez votre connexion Internet.';
  if (e instanceof Anthropic.APIError) return 'Demande refusée par Claude (' + e.status + ') : ' + e.message;
  return 'L’analyse a échoué : ' + (e && e.message);
}
ipcMain.handle('ia:analyser', async (ev, req) => {
  const kind = req && req.kind === 'plan' ? 'plan' : 'meuble';
  const input = relais.check(req, kind);
  if (!input) return { error: relais.imageValide(req && req.image) ? 'Erreur de Maquetto. La photo n’est pas en cause.' : 'Image illisible ou trop lourde.' };
  const key = await readKey();
  if (!key) return { error: 'Aucune clé Claude enregistrée.' };
  const model = MODELS.includes(req.model) ? req.model : MODELS[0];
  try {
    const r = await relais.analyse(new Anthropic({ apiKey: key, authToken: null }), Anthropic, model, input, kind);
    return r.out ? { out: r.out, usage: r.usage, model: r.model } : { error: r.error };
  } catch (e) {
    return { error: messageDErreur(e) };
  }
});

// copie automatique : la page donne le texte, jamais l'endroit ni le nom du fichier. MAQUETTO_COPIES : autre dossier, pour les essais
const dossierCopies = () => process.env.MAQUETTO_COPIES || path.join(app.getPath('documents'), 'Maquetto');
ipcMain.handle('copie:ecrire', (ev, texte) => {
  try {
    return copies.ecrire(dossierCopies(), texte);
  } catch (e) {
    console.error('Copie automatique : ' + /** @type {Error} */ (e).message);
    return { ok: false };
  }
});
ipcMain.handle('copie:dossier', () => {
  fs.mkdirSync(dossierCopies(), { recursive: true });
  return shell.openPath(dossierCopies());
});
ipcMain.handle('maj:verifier', () => maj.verifier((url, o) => net.fetch(url, o), app.getVersion(), process.platform));
ipcMain.on('version', (ev) => {
  ev.returnValue = app.getVersion();
});

// ouvre la fenêtre de l'application sur la page de Maquetto
function createWindow() {
  const win = new BrowserWindow({
    width: 1500, height: 950, minWidth: 1000, minHeight: 650, backgroundColor: '#f3f1ec', title: 'Maquetto',
    icon: path.join(__dirname, '..', 'favicon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  // affichée avant que la page soit prête, car la version portable est déjà longue à s'ouvrir
  // la fenêtre n'affiche que Maquetto : un lien externe s'ouvre dans le navigateur, rien d'autre ne se charge ici
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.loadFile(path.join(__dirname, '..', 'index.html'));
}

// Le logiciel s'est d'abord appelé Simu3D : au premier lancement, reprend le plan, la bibliothèque et la clé de l'ancien dossier
// (copie seulement, l'ancien dossier n'est pas touché).
(function reprendreSimu3D() {
  const dir = app.getPath('userData'), old = path.join(path.dirname(dir), 'Simu3D');
  if (dir === old || fs.existsSync(path.join(dir, 'Local Storage')) || !fs.existsSync(path.join(old, 'Local Storage'))) return;
  try {
    fs.mkdirSync(dir, { recursive: true });
    for (const n of ['Local State', 'cle-claude.bin', 'Local Storage']) if (fs.existsSync(path.join(old, n))) fs.cpSync(path.join(old, n), path.join(dir, n), { recursive: true });
  } catch (e) {
    console.error('Reprise des données de Simu3D impossible : ' + /** @type {Error} */ (e).message);
  }
})();

// une seule fenêtre Maquetto à la fois : relancer l'application ramène celle qui est ouverte (sinon deux plans s'écraseraient)
if (!app.requestSingleInstanceLock()) app.exit();
app.on('second-instance', () => {
  const win = BrowserWindow.getAllWindows()[0];
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
});

app.whenReady().then(() => {
  // pas de menu sous Windows ; sur Mac, il faut le menu Édition pour copier et coller dans les champs
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]) : null);
  createWindow();
});
app.on('window-all-closed', () => app.quit());
