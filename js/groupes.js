/* « Mes groupes » : des ensembles de meubles à reposer d'un clic, communs à tous les plans.
   Un groupe garde ses meubles, placés autour de son milieu, et les modèles sur mesure dont ils ont besoin. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog, Lib = S3D.Lib;
  const G = (S3D.Groupes = {}), KEY = 'maquetto.groupes.v1', MAX = 200;
  let items = [];

  // un groupe venu d'un fichier est vérifié champ par champ
  const nombre = (v, lo, hi, d) => (Number.isFinite(v) ? U.clamp(v, lo, hi) : d);
  const couleur = (v) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v.toLowerCase() : undefined), id = (v) => (/^[\w-]{1,60}$/.test(v || '') ? v : undefined);
  // un meuble de groupe venu d'un fichier ou du stockage : chaque champ borné ; null si son modèle est inconnu
  function meuble(f, custom) {
    if (!f || typeof f !== 'object') return null;
    const cu = custom.find((c) => c.id === f.type), def = C.modele(cu ? cu.base : f.type);
    if (!def) return null;
    const m = {
      id: id(f.id) || U.uid(), type: f.type, x: nombre(f.x, -50, 50, 0), y: nombre(f.y, -50, 50, 0), rot: nombre(f.rot, -360, 360, 0),
      w: nombre(f.w, 0.01, 20, def.w), d: nombre(f.d, 0.01, 20, def.d), h: nombre(f.h, 0.004, 10, def.h), elev: nombre(f.elev, 0, 10, 0),
      color: couleur(f.color), color2: couleur(f.color2), opt: C.lireOpt(def, f.opt) || undefined, cells: C.lireCases(def, f.cells) || undefined,
      name: typeof f.name === 'string' ? f.name.slice(0, 80) : undefined, lock: f.lock === true || undefined, escalier: id(f.escalier),
    };
    return JSON.parse(JSON.stringify(m)); // sans les champs absents
  }
  // un groupe valable, ou null : ses meubles vérifiés un à un, avec les modèles sur mesure qu'il emporte
  function verifier(g) {
    if (!g || typeof g !== 'object' || !Array.isArray(g.meubles)) return null;
    const custom = (Array.isArray(g.custom) ? g.custom : []).slice(0, MAX).map(Lib.verifier).filter(Boolean);
    const meubles = g.meubles.slice(0, MAX).map((f) => meuble(f, custom)).filter(Boolean);
    return meubles.length ? { id: /^grp_\w{1,40}$/.test(g.id || '') ? g.id : 'grp_' + U.uid(), nom: String(g.nom || 'Groupe').slice(0, 80), meubles, custom } : null;
  }

  // relit les groupes gardés dans le navigateur
  function lire() {
    try {
      const o = JSON.parse(localStorage.getItem(KEY) || '[]');
      items = Array.isArray(o) ? o.map(verifier).filter(Boolean) : [];
    } catch (e) {
      items = []; // stockage indisponible ou illisible : la liste reste en mémoire
    }
  }
  // garde les groupes dans le navigateur ; false si le stockage refuse
  function ecrire() {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
      return true;
    } catch (e) {
      return false;
    }
  }
  lire();
  window.addEventListener('storage', (e) => { // modifiée dans un autre onglet
    if (e.key !== KEY) return;
    lire();
    M.emit('change', { transient: true });
  });

  G.list = () => items;
  G.get = (i) => items.find((g) => g.id === i) || null;
  // modèle sur mesure connu d'un groupe (catalog.js), même s'il n'est plus dans « Mes meubles »
  G.modele = (i) => items.flatMap((g) => g.custom).find((c) => c.id === i) || null;
  /** Place prise par un groupe, en mètres. */
  G.taille = function (g) {
    const b = M.furnBox(g.meubles);
    return { w: b.w, d: b.h, h: Math.max(...g.meubles.map((f) => f.elev + f.h)) };
  };
  /** Range des meubles du plan. @returns {boolean} faux si l'enregistrement sur l'ordinateur a échoué */
  G.ajouter = function (nom, meubles) {
    const b = M.furnBox(meubles), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, types = new Set(meubles.map((f) => f.type));
    items.push(verifier({ nom, meubles: meubles.map((f) => Object.assign({}, f, { x: U.r3(f.x - cx), y: U.r3(f.y - cy) })), custom: [...types].map((t) => C.customModel(t)).filter(Boolean) }));
    return ecrire();
  };
  G.renommer = function (i, nom) {
    G.get(i).nom = nom;
    return ecrire();
  };
  G.retirer = function (i) {
    items = items.filter((g) => g.id !== i);
    return ecrire();
  };
  /** Ajoute les groupes d'un fichier, sauf ceux qu'on a déjà. @returns {number} combien */
  G.importer = function (liste) {
    const sig = (g) => JSON.stringify([g.nom, g.meubles]), connus = new Set(items.map(sig));
    let n = 0;
    for (const brut of (Array.isArray(liste) ? liste : []).slice(0, 1000)) {
      const g = verifier(brut);
      if (!g || connus.has(sig(g))) continue;
      if (G.get(g.id)) g.id = 'grp_' + U.uid();
      items.push(g);
      n++;
    }
    if (n) ecrire();
    return n;
  };
})();
