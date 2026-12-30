// Pont entre la page et l'application : la page ne voit jamais la clé, elle peut seulement la définir, l'oublier
// et demander une analyse. Elle ne choisit pas non plus où vont les copies automatiques.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('S3D_APP', {
  keyState: () => ipcRenderer.invoke('cle:etat'),
  setKey: (/** @type {string} */ key) => ipcRenderer.invoke('cle:definir', key),
  forgetKey: () => ipcRenderer.invoke('cle:oublier'),
  analyse: (/** @type {object} */ req) => ipcRenderer.invoke('ia:analyser', req),
  version: ipcRenderer.sendSync('version'),
  verifierMaj: () => ipcRenderer.invoke('maj:verifier'),
  ecrireCopie: (/** @type {string} */ texte) => ipcRenderer.invoke('copie:ecrire', texte),
  ouvrirDossier: () => ipcRenderer.invoke('copie:dossier'),
});
