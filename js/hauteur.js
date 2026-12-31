/* Hauteur de pose d'un meuble : ce que la flèche de la vue 3D peut régler, et ce qui l'attire.
   Une prise ou une arrivée d'eau se règle par son milieu, comme dans le panneau. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, C = S3D.Catalog;
  const H = (S3D.Hauteur = {});
  // en mètres. PAS : la hauteur avance de 5 en 5 cm ; ATTRAIT : distance où un dessus de meuble l'attire ; PROCHE : jusqu'où chercher ce meuble
  const PAS = 0.05, ATTRAIT = 0.04, PROCHE = 0.25;
  const fiche = (f) => C.get(f.type) || {};
  /** Nom affiché d'un meuble. */
  H.nom = (f) => f.name || fiche(f).name || 'Meuble';
  const auMilieu = (f) => (fiche(f).reseau ? f.h / 2 : 0);

  /** Ce meuble peut-il monter et descendre ? Non pour ce qui est enterré, au ras du sol ou un trou dans le sol. */
  H.reglable = (f) => !fiche(f).enterre && !fiche(f).auSol && !fiche(f).hole;
  /** Hauteur affichée, en mètres : le dessous d'un meuble, le milieu d'une prise. */
  H.lire = (f) => (f.elev || 0) + auMilieu(f);
  /** La plus grande hauteur de pose : le meuble touche le plafond. Un meuble déjà plus haut peut y rester. */
  H.maxi = (f) => Math.max(0, f.elev || 0, U.r3(M.level.height - f.h));

  /** Meubles proches dont le dessus peut porter f : { f, y }, y étant la hauteur de ce dessus. */
  H.appuis = function (f) {
    const large = M.furnCorners({ ...f, w: f.w + 2 * PROCHE, d: f.d + 2 * PROCHE });
    return M.furniture.filter((x) => {
      const d = fiche(x);
      return x.id !== f.id && !d.flat && !d.hole && !d.reseau && !d.tuyau && !d.arch && S3D.Chevauchements.enfoncement(large, M.furnCorners(x)) > 0;
    }).map((x) => ({ f: x, y: U.r3((x.elev || 0) + x.h) }));
  };

  /**
   * Hauteur de pose à retenir quand on tire f vers y.
   * @param {Object[]} appuis rendus par H.appuis
   * @param {boolean} libre sans aimantation (touche Alt)
   * @returns {{ elev: number, appui: Object|null }} appui : le meuble dont le dessus a attiré f
   */
  H.aimanter = function (f, y, appuis, libre) {
    const maxi = H.maxi(f), borne = (v) => U.r3(U.clamp(v, 0, maxi)), v = borne(y);
    if (libre) return { elev: v, appui: null };
    const pres = appuis.filter((a) => a.y <= maxi && Math.abs(a.y - v) <= ATTRAIT).sort((a, b) => Math.abs(a.y - v) - Math.abs(b.y - v))[0];
    if (pres) return { elev: pres.y, appui: pres.f };
    if (maxi - v < PAS / 2) return { elev: maxi, appui: null };
    const m = auMilieu(f);
    return { elev: borne(U.snap(v + m, PAS) - m), appui: null };
  };
})();
