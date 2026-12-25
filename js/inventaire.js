/* Liste des meubles d'un plan, par niveau et par pièce, et son texte pour un tableur */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog;
  const I = (S3D.Inventaire = {});
  I.HORS = 'Hors des pièces';

  /**
   * Les meubles du plan, sans l'électricité ni la plomberie, les escaliers, trémies et formes de construction. Les mêmes, à la même taille, tiennent sur une ligne.
   * @returns {{niveau: string, pieces: {nom: string, lignes: {nom: string, w: number, d: number, h: number, n: number}[]}[]}[]}
   */
  I.lister = () => M.state.levels.map((lv, i) => {
    const rooms = M.derivedOf(i).rooms, groupes = new Map(rooms.map((r) => [r, new Map()]).concat([[null, new Map()]]));
    for (const f of lv.furniture) {
      const def = C.get(f.type);
      if (!def || def.hole || def.reseau || def.tuyau || (def.arch && !def.custom)) continue;
      const lignes = groupes.get(rooms.find((r) => M.inRoom(f, r)) || null), nom = f.name || def.name, k = [nom, f.w, f.d, f.h].map((v) => (v.toFixed ? v.toFixed(3) : v)).join('|');
      if (!lignes.has(k)) lignes.set(k, { nom, w: f.w, d: f.d, h: f.h, n: 0 });
      lignes.get(k).n++;
    }
    const pieces = [...groupes].filter(([, l]) => l.size).map(([r, l]) => ({
      nom: r ? (r.seed && r.seed.name) || 'Pièce de ' + U.fmtArea(r.area) : I.HORS,
      lignes: [...l.values()].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')),
    }));
    return { niveau: lv.name, pieces };
  }).filter((x) => x.pieces.length);
  I.nombre = (liste) => liste.reduce((s, nv) => s + nv.pieces.reduce((t, p) => t + p.lignes.reduce((u, l) => u + l.n, 0), 0), 0);

  /**
   * Prises, lampes, arrivées d'eau… des niveaux donnés, dans l'ordre du catalogue.
   * @param {string} quoi 'elec' ou 'eau' @param {number[]} niveaux @returns {{type: string, nom: string, hauteur: number, n: number, long: ?number}[]} hauteur du milieu au-dessus du sol, en cm ;
   *   long : mètres de tuyau, tous morceaux du même diamètre ensemble, sans hauteur
   */
  I.reseau = function (quoi, niveaux) {
    const lignes = new Map(), ordre = C.list().map((d) => d.id);
    for (const f of niveaux.flatMap((i) => M.state.levels[i].furniture)) {
      const def = C.get(f.type);
      if (!def || (def.reseau !== quoi && def.tuyau !== quoi)) continue;
      const nom = f.name || def.name, l = { type: f.type, nom, hauteur: Math.round((f.elev + f.h / 2) * 100), n: 0 };
      if (def.tuyau) Object.assign(l, { nom: nom + ', ' + C.opt(f, def).diam + ' mm', hauteur: 0, long: 0 });
      const k = [l.type, l.nom, l.hauteur].join('|');
      if (!lignes.has(k)) lignes.set(k, l);
      lignes.get(k).n++;
      if (def.tuyau) lignes.get(k).long += def.longueur(f);
    }
    return [...lignes.values()].sort((a, b) => ordre.indexOf(a.type) - ordre.indexOf(b.type) || a.hauteur - b.hauteur);
  };

  // une cellule de tableur : guillemets si besoin, et pas de formule dans un nom de meuble venu d'un fichier
  const cellule = (v, sep) => {
    const s = String(v).replace(/^[=+\-@\t]/, "'$&");
    return s.includes(sep) || /["\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  /** La liste en lignes de texte, cotes en cm. sep : tabulation pour coller dans un tableur, point-virgule pour un fichier CSV. */
  I.texte = function (liste, sep) {
    const cm = (m) => String(U.cm(m)).replace('.', ',');
    const lignes = [['Niveau', 'Pièce', 'Meuble', 'Largeur (cm)', 'Profondeur (cm)', 'Hauteur (cm)', 'Quantité']];
    for (const nv of liste) for (const p of nv.pieces) for (const l of p.lignes) lignes.push([nv.niveau, p.nom, l.nom, cm(l.w), cm(l.d), cm(l.h), l.n]);
    return lignes.map((l) => l.map((v) => cellule(v, sep)).join(sep)).join('\r\n');
  };
})();
