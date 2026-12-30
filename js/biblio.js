/* Bibliothèque personnelle : les modèles de « Mes meubles », communs à tous les plans.
   Elle est gardée sur l'ordinateur, à part du plan en cours. Un modèle posé est aussi copié dans le plan
   (M.state.custom) : le fichier d'un plan reste complet quand on l'envoie à quelqu'un. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog;
  const KEY = 'simu3d.biblio.v1';
  const STRUCT = ['u_gaine', 'u_estrade', 'u_souspente', 'u_placard']; // éléments de structure propres au plan « Mon appartement »
  const Lib = (S3D.Lib = {});
  let items = [], first = true;

  // un modèle venu d'un fichier est vérifié champ par champ
  const clean = (c) => {
    if (!c || typeof c !== 'object') return null;
    const n = (v, lo, hi, d) => (Number.isFinite(+v) && v !== null && v !== '' ? U.clamp(+v, lo, hi) : d);
    const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v.toLowerCase() : d);
    const base = C.modele(c.base) || C.modele('box');
    const pieces = S3D.Assemblage.lire(c.pieces), opt = C.lireOpt(base, c.opt), cells = C.lireCases(base, c.cells);
    return Object.assign({
      name: String(c.name || base.name).slice(0, 80), base: base.id,
      w: n(c.w, 0.01, 20, base.w), d: n(c.d, 0.01, 20, base.d), h: n(c.h, 0.004, 10, base.h), elev: n(c.elev, 0, 10, 0),
      color: hex(c.color, base.c1), color2: hex(c.color2, base.c2 || base.c1),
      id: /^u_[a-z0-9_]{1,40}$/i.test(c.id || '') ? c.id : 'u_' + U.uid(),
    }, opt && { opt }, cells && { cells }, pieces && { pieces });
  };
  Lib.verifier = clean;
  const sig = (c) => JSON.stringify([c.name, c.base, c.w, c.d, c.h, c.elev || 0, c.color, c.color2, c.pieces, c.opt, c.cells]);

  // relit les meubles gardés dans le navigateur ; first : rien n'y a encore été écrit
  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      first = raw == null;
      const o = JSON.parse(raw || '[]');
      items = Array.isArray(o) ? o.map(clean).filter(Boolean) : [];
    } catch (e) { /* stockage indisponible : la bibliothèque reste en mémoire */ }
  }
  // garde les meubles dans le navigateur ; false si le stockage refuse
  function write() {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
      first = false;
      return true;
    } catch (e) {
      return false;
    }
  }
  read();
  window.addEventListener('storage', (e) => { // modifiée dans un autre onglet
    if (e.key !== KEY) return;
    read();
    M.emit('change', { transient: true });
  });

  Lib.list = () => items;
  Lib.get = (id) => items.find((c) => c.id === id) || null;
  Lib.isStruct = (id) => STRUCT.includes(id);
  // ajoute ou met à jour ; renvoie false si l'enregistrement sur l'ordinateur a échoué
  Lib.put = function (model) {
    const c = clean(model), i = items.findIndex((x) => x.id === c.id);
    if (i >= 0) items[i] = c;
    else items.push(c);
    return write();
  };
  Lib.remove = function (id) {
    items = items.filter((c) => c.id !== id);
    return write();
  };
  // modèles du plan en cours qui ne sont pas dans la bibliothèque
  Lib.missing = () => (M.state.custom || []).filter((c) => !Lib.get(c.id) && !Lib.isStruct(c.id));
  // premier lancement avec bibliothèque : elle reçoit les modèles du plan déjà en place
  Lib.adopt = function () {
    if (!first) return;
    for (const c of Lib.missing()) items.push(clean(c));
    write();
  };

  // ---- fichier de meubles
  // les modèles d'un fichier de meubles, ou ceux d'un plan Maquetto ; null si le fichier n'est ni l'un ni l'autre
  function modelesDuFichier(o) {
    const st = o && (o.state || o);
    if (o && o.app === 'simu3d-meubles') return o.items;
    return st && Array.isArray(st.levels) ? st.custom || [] : null;
  }
  Lib.exportJSON = (models) => JSON.stringify({ app: 'simu3d-meubles', version: 1, items: models.map(clean) }, null, 1);
  // accepte un fichier de meubles ou un plan Maquetto (dont on prend les meubles). Rien n'est écrasé : un modèle identique
  // est ignoré, un modèle différent portant le même identifiant est ajouté à côté.
  Lib.importJSON = function (text) {
    const src = modelesDuFichier(JSON.parse(text));
    if (!Array.isArray(src)) throw new Error('Fichier non reconnu');
    let added = 0, known = 0;
    for (const raw of src.slice(0, 2000)) {
      const c = clean(raw);
      if (!c || Lib.isStruct(c.id)) continue;
      if (items.some((x) => sig(x) === sig(c))) {
        known++;
        continue;
      }
      if (Lib.get(c.id) || (M.state.custom || []).some((x) => x.id === c.id && sig(clean(x)) !== sig(c))) c.id = 'u_' + U.uid();
      items.push(c);
      added++;
    }
    return { added, known, saved: added ? write() : true };
  };
})();
