/* Sélection de meubles : un seul ({ kind: 'furniture', id }) ou plusieurs ({ kind: 'multi', ids }), groupes, copier-coller.
   Un groupe est une étiquette commune aux meubles (f.groupe). Cliquer l'un d'eux les prend tous. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog;

  // ------------------------------------------------------------------ choisir
  const ids = () => (!M.sel ? [] : M.sel.kind === 'multi' ? M.sel.ids : M.sel.kind === 'furniture' ? [M.sel.id] : []);
  /** Meubles sélectionnés sur le niveau affiché. */
  M.selFurn = () => ids().map((id) => M.furnById(id)).filter(Boolean);
  const pour = (liste) => (liste.length > 1 ? { kind: 'multi', ids: liste } : liste.length ? { kind: 'furniture', id: liste[0] } : null);
  /** Sélectionne ces meubles, donnés par leurs identifiants. */
  M.selectFurn = (liste) => M.select(pour([...new Set(liste)]));
  /** Le meuble et ceux de son groupe. */
  M.groupe = function (id) {
    const f = M.furnById(id);
    return f && f.groupe ? M.furniture.filter((x) => x.groupe === f.groupe).map((x) => x.id) : [id];
  };
  /** Ajoute un meuble (et son groupe) à la sélection, ou l'en retire. */
  M.toggleFurn = function (id) {
    const avant = ids(), eux = M.groupe(id);
    M.selectFurn(avant.includes(id) ? avant.filter((x) => !eux.includes(x)) : avant.concat(eux));
  };
  /** Meubles dont le centre est dans le rectangle p-q, avec leurs groupes. */
  M.furnInRect = (p, q) => M.furniture.filter((f) => (f.x - p.x) * (f.x - q.x) <= 0 && (f.y - p.y) * (f.y - q.y) <= 0).flatMap((f) => M.groupe(f.id));
  M.selectAll = () => M.selectFurn(M.furniture.map((f) => f.id));
  // après une annulation ou une suppression : ne garde que ce qui existe encore ; faux si rien n'a changé
  M.nettoieSel = function () {
    const avant = ids(), reste = M.selFurn().map((f) => f.id);
    if (reste.length === avant.length) return false;
    M.sel = pour(reste);
    return true;
  };

  // ------------------------------------------------------------------ déplacer et tourner
  /** Prend les meubles sélectionnés par l'un d'eux, au point p du plan. */
  M.prendre = (f, p) => ({ f, off: U.sub(f, p), depart: M.selFurn().map((x) => ({ x: x.x, y: x.y, f: x })) });
  /** Amène au point p ce qu'on a pris. Le meuble tenu s'aimante, les autres suivent ; seul, il peut aussi se tourner dos au mur. */
  M.tirer = function (prise, p, opts) {
    const { f, depart } = prise, q = U.add(p, prise.off), seul = depart.length < 2;
    const s = M.snapFurniture(f, q.x, q.y, Object.assign({ garderRot: !seul }, opts)), d0 = depart.find((x) => x.f === f), d = U.sub(s, d0);
    for (const x of depart) {
      x.f.x = U.r3(x.x + d.x);
      x.f.y = U.r3(x.y + d.y);
    }
    if (s.rot != null) f.rot = s.rot;
  };
  /** Déplace les meubles sélectionnés, en mètres. */
  M.moveSel = function (dx, dy) {
    for (const f of M.selFurn()) {
      f.x = U.r3(f.x + dx);
      f.y = U.r3(f.y + dy);
    }
    M.commit();
  };
  /** Cadre des meubles donnés, dans le plan. */
  M.furnBox = (liste) => U.bbox(liste.flatMap((f) => M.furnCorners(f)));
  /** Tourne la sélection d'un bloc, autour de son milieu. */
  M.rotateSel = function (deg) {
    const liste = M.selFurn();
    if (!liste.length) return;
    const b = M.furnBox(liste), c = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
    for (const f of liste) {
      if (liste.length > 1) {
        const p = U.add(c, U.rot(U.sub(f, c), U.rad(deg)));
        f.x = U.r3(p.x);
        f.y = U.r3(p.y);
      }
      f.rot = ((((f.rot || 0) + deg) % 360) + 360) % 360;
    }
    M.commit();
  };

  // ------------------------------------------------------------------ aligner et répartir
  // ce qui bouge d'un bloc : un groupe entier, ou un meuble. Dans un seul groupe, chacun de ses meubles bouge à part
  function blocs() {
    const liste = M.selFurn(), par = new Map();
    for (const f of liste) {
      const k = f.groupe || f.id;
      par.set(k, (par.get(k) || []).concat(f));
    }
    const l = par.size > 1 ? [...par.values()] : liste.map((f) => [f]);
    return l.map((meubles) => ({ meubles, b: M.furnBox(meubles) }));
  }
  const deplacer = (meubles, axe, d) => {
    for (const f of meubles) f[axe] = U.r3(f[axe] + d);
  };
  const BORDS = { x: ['x0', 'x1'], y: ['y0', 'y1'] };
  /** Aligne la sélection sur son bord. axe : 'x' ou 'y' ; ou : -1 (gauche, haut), 0 (milieu), 1 (droite, bas). */
  M.alignSel = function (axe, ou) {
    const l = blocs(), [k0, k1] = BORDS[axe];
    if (l.length < 2) return false;
    const min = Math.min(...l.map((x) => x.b[k0])), max = Math.max(...l.map((x) => x.b[k1]));
    for (const { meubles, b } of l) deplacer(meubles, axe, ou < 0 ? min - b[k0] : ou > 0 ? max - b[k1] : (min + max - b[k0] - b[k1]) / 2);
    M.commit();
    return true;
  };
  /** Met le même écart entre les meubles, sans bouger le premier ni le dernier. */
  M.repartirSel = function (axe) {
    const [k0, k1] = BORDS[axe], l = blocs().sort((p, q) => p.b[k0] + p.b[k1] - q.b[k0] - q.b[k1]);
    if (l.length < 3) return false;
    const taille = (x) => x.b[k1] - x.b[k0], total = l.reduce((s, x) => s + taille(x), 0), vide = (l[l.length - 1].b[k1] - l[0].b[k0] - total) / (l.length - 1);
    let c = l[0].b[k0];
    for (const x of l) {
      deplacer(x.meubles, axe, c - x.b[k0]);
      c += taille(x) + vide;
    }
    M.commit();
    return true;
  };
  M.nbBlocs = () => blocs().length;

  // ------------------------------------------------------------------ grouper
  // vrai si ces meubles forment un groupe entier, et lui seul
  M.estGroupe = (liste) => liste.length > 1 && !!liste[0].groupe && liste.every((f) => f.groupe === liste[0].groupe) && M.groupe(liste[0].id).length === liste.length;
  // un groupe dont il ne reste qu'un meuble n'en est plus un
  function rangeGroupes() {
    const n = new Map();
    for (const f of M.furniture) if (f.groupe) n.set(f.groupe, (n.get(f.groupe) || 0) + 1);
    for (const f of M.furniture) if (n.get(f.groupe) === 1) delete f.groupe;
  }
  /** Réunit les meubles sélectionnés en un groupe. @returns {boolean} faux s'il y en a moins de deux */
  M.grouper = function () {
    const liste = M.selFurn(), g = U.uid();
    if (liste.length < 2) return false;
    for (const f of liste) f.groupe = g;
    rangeGroupes();
    M.commit();
    M.emit('select');
    return true;
  };
  /** Sort les meubles sélectionnés de leur groupe. */
  M.degrouper = function () {
    const liste = M.selFurn().filter((f) => f.groupe);
    if (!liste.length) return false;
    for (const f of liste) delete f.groupe;
    rangeGroupes();
    M.commit();
    M.emit('select');
    return true;
  };

  // ------------------------------------------------------------------ supprimer, dupliquer, copier, coller
  // copies à poser : nouveaux identifiants, et nouveaux liens entre elles (groupe ; escalier d'une trémie ou d'un garde-corps)
  function copies(liste, d) {
    const neufs = new Map(liste.map((f) => [f.id, U.uid()])), groupes = new Map();
    return liste.map((f) => {
      const c = Object.assign(JSON.parse(JSON.stringify(f)), { id: neufs.get(f.id), x: U.r3(f.x + d.x), y: U.r3(f.y + d.y) });
      if (c.groupe) {
        if (!groupes.has(c.groupe)) groupes.set(c.groupe, U.uid());
        c.groupe = groupes.get(c.groupe);
      }
      if (c.escalier) {
        if (neufs.has(c.escalier)) c.escalier = neufs.get(c.escalier);
        else delete c.escalier;
      }
      return c;
    });
  }
  // ajoute ces meubles au niveau affiché et les sélectionne
  function poser(liste) {
    M.furniture.push(...liste);
    rangeGroupes();
    M.sel = pour(liste.map((f) => f.id));
    M.commit();
    M.emit('select');
  }
  /** Double la sélection, un peu décalée : des meubles, une note ou une ouverture. */
  M.duplicateSel = function () {
    const s = M.sel, liste = M.selFurn();
    if (liste.length) return poser(copies(liste, { x: 0.3, y: 0.3 }));
    const n = s && s.kind === 'note' && M.noteById(s.id);
    if (n) {
      const c = Object.assign({}, n, { id: U.uid(), x: U.r3(n.x + 0.3), y: U.r3(n.y + 0.3) });
      M.level.notes.push(c);
      M.sel = { kind: 'note', id: c.id };
      M.commit();
      return M.emit('select');
    }
    const o = s && s.kind === 'opening' && M.openingById(s.id);
    if (!o) return;
    const c = Object.assign(JSON.parse(JSON.stringify(o)), { id: U.uid(), pos: o.pos + o.w + 0.2 });
    M.openings.push(c);
    M.sel = { kind: 'opening', id: c.id };
    M.commit();
    M.emit('select');
  };
  /** Supprime la sélection : un mur part avec ses ouvertures. @returns {boolean} faux s'il n'y avait rien à supprimer */
  M.removeSel = function () {
    const s = M.sel, lv = M.level, eux = ids();
    if (!s) return false;
    if (s.kind === 'wall') {
      lv.walls = lv.walls.filter((w) => w.id !== s.id);
      lv.openings = lv.openings.filter((o) => o.wall !== s.id);
    } else if (s.kind === 'note') lv.notes = lv.notes.filter((n) => n.id !== s.id);
    else if (s.kind === 'opening') lv.openings = lv.openings.filter((o) => o.id !== s.id);
    else if (eux.length) {
      lv.furniture = lv.furniture.filter((f) => !eux.includes(f.id));
      rangeGroupes();
    } else return false;
    M.sel = null;
    M.commit();
    M.emit('select');
    return true;
  };

  let presse = null; // copie en attente : elle passe d'un niveau ou d'un plan à l'autre
  /** Retient les meubles sélectionnés. @returns {number} combien */
  M.copySel = function () {
    const liste = M.selFurn();
    if (liste.length) presse = JSON.stringify({ meubles: liste, custom: liste.map((f) => C.customModel(f.type)).filter(Boolean) });
    return liste.length;
  };
  /** Pose la copie, son milieu au point p, ou un peu à côté de l'original. @returns {number} combien de meubles */
  M.paste = function (p) {
    return presse ? M.poserEnsemble(JSON.parse(presse), p) : 0;
  };
  /**
   * Pose une copie de plusieurs meubles, leur milieu au point p, ou un peu à côté des originaux.
   * @param {{meubles: Object[], custom: Object[]}} e custom : leurs modèles sur mesure @param {boolean} [groupes] les groupe ensemble
   */
  M.poserEnsemble = function ({ meubles, custom }, p, groupes) {
    const b = M.furnBox(meubles), g = U.uid();
    // un meuble sur mesure vient avec son modèle, pour que le fichier du plan reste complet
    for (const c of custom) if (!M.state.custom.some((x) => x.id === c.id)) M.state.custom.push(JSON.parse(JSON.stringify(c)));
    poser(copies(groupes ? meubles.map((f) => Object.assign({}, f, { groupe: g })) : meubles, p ? { x: p.x - (b.x0 + b.x1) / 2, y: p.y - (b.y0 + b.y1) / 2 } : { x: 0.3, y: 0.3 }));
    return meubles.length;
  };
})();
