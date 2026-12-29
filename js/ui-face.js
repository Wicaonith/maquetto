/* Interface, fenêtre « Vue de face » : un mur, ce qu'il porte et ses cotes, à enregistrer en image ou en PDF à l'échelle */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, E = S3D.Editor, F = S3D.Face, V = S3D.View3D, UI = S3D.UI, el = U.el;
  const { nomFichier, reste } = UI.base;

  /** Dessine une face dans un nouveau canvas, sur au plus W × H pixels d'écran. */
  function dessin(f, W, H, densite) {
    const m = E.margesFace(f), ech = Math.min((W - m.gauche - m.droite) / f.len, (H - m.haut - m.bas) / f.h, 400), t = E.tailleFace(f, ech);
    const cv = el('canvas', { class: 'face' }), ctx = cv.getContext('2d');
    cv.width = Math.round(t.w * densite);
    cv.height = Math.round(t.h * densite);
    cv.style.width = cv.width / densite + 'px';
    ctx.scale(densite, densite);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, t.w, t.h);
    E.dessinerFace(ctx, f, 0, 0, ech, V.ok ? V.face(f, ech * densite) : null);
    return cv;
  }

  /** Fenêtre « Vue de face » d'un côté de mur. @param {string} wallId @param {string} side 'L' ou 'R' */
  UI.faceDialog = function (wallId, side) {
    const lue = F.lire(wallId, side), montrer = { meubles: true, elec: true, eau: true }, zone = el('div', { class: 'face-zone' });
    const vue = () => F.filtrer(lue, montrer), fichier = () => nomFichier() + '_' + nomFichier(lue.nom);
    const maj = () => zone.replaceChildren(dessin(vue(), Math.min(window.innerWidth - 100, 1000), Math.max(260, window.innerHeight - 300), window.devicePixelRatio || 1));
    const cases = [['meubles', 'Meubles', lue.meubles.some((m) => !m.reseau && !m.tuyau)], ['elec', 'Électricité', lue.meubles.some((m) => m.reseau === 'elec')], ['eau', 'Plomberie', lue.meubles.some((m) => m.reseau === 'eau' || m.tuyau)]].filter(([, , y]) => y).map(([k, texte]) => UI.caseACocher(texte, true, (oui) => {
      montrer[k] = oui;
      maj();
    }));
    UI.modal('Vue de face', 'Le mur depuis la pièce, avec ce qui est à moins de 20 cm de lui. Cotes en centimètres.', el('div', null, zone, el('div', { class: 'face-choix' }, cases)), [
      { label: 'Image (PNG)', action: reste(() => U.download(fichier() + '.png', dessin(vue(), 1600, 1100, 2).toDataURL('image/png'))) },
      { label: 'À l’échelle (PDF)', action: reste(() => {
        const pdf = E.facesPDF([vue()], 'A4');
        if (pdf) U.download(fichier() + '.pdf', pdf, 'application/pdf');
        else UI.toast('Ce mur est trop grand pour une feuille A4');
      }) },
      { label: 'Fermer', primary: true },
    ]);
    document.querySelector('.dialog').classList.add('face-dialog');
    maj();
  };
})();
