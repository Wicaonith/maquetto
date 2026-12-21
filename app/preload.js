// Pont entre la page et l'application : la page ne voit jamais la clé, elle peut seulement la définir, l'oublier
// et demander une analyse.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('S3D_APP', {
  keyState: () => ipcRenderer.invoke('cle:etat'),
  setKey: (key) => ipcRenderer.invoke('cle:definir', key),
  forgetKey: () => ipcRenderer.invoke('cle:oublier'),
  analyse: (req) => ipcRenderer.invoke('ia:analyser', req),
});
