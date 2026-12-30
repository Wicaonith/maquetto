/* Plan à l'échelle : place sur la feuille et fichier PDF. Le dessin des pages est dans editor2d-impression.js */
(function () {
  'use strict';
  const S3D = window.S3D;
  const P = (S3D.Impression = {});
  P.FORMATS = { A4: [297, 210], A3: [420, 297] }; // en mm, en paysage
  P.ECHELLES = [20, 25, 50, 75, 100, 200];
  P.MARGE = 10;
  P.PIED = 18; // bas de page : nom du plan, échelle, règle
  const AIR = 6; // autour du plan, en mm

  /**
   * Feuille sur laquelle tient un plan de w × h mètres.
   * @returns {?{w: number, h: number}} taille en mm, couchée si les deux sens conviennent ; null si le plan dépasse
   */
  P.feuille = function (format, echelle, w, h) {
    const [L, l] = P.FORMATS[format], mm = 1000 / echelle;
    for (const [fw, fh] of [[L, l], [l, L]])
      if (w * mm <= fw - 2 * (P.MARGE + AIR) && h * mm <= fh - 2 * (P.MARGE + AIR) - P.PIED) return { w: fw, h: fh };
    return null;
  };
  /** Échelles auxquelles des plans, donnés par leurs tailles { w, h } en mètres, tiennent tous sur ce format ; la plus grande d'abord. */
  P.echelles = (format, tailles) => P.ECHELLES.filter((e) => tailles.every((t) => P.feuille(format, e, t.w, t.h)));

  /**
   * Fichier PDF d'une image JPEG par page, à la taille exacte de la feuille.
   * @param {{jpeg: Uint8Array, px: number, py: number, w: number, h: number}[]} pages px, py : taille de l'image en pixels ; w, h : feuille en mm
   * @returns {Uint8Array}
   */
  P.pdf = function (pages) {
    const morceaux = [], debuts = [], texte = new TextEncoder();
    let taille = 0;
    const ecrire = (x) => {
      const b = typeof x === 'string' ? texte.encode(x) : x;
      morceaux.push(b);
      taille += b.length;
    };
    // écrit l'objet PDF numéro n et retient où il commence, pour la table de fin
    const objet = (n, ...corps) => {
      debuts[n] = taille;
      ecrire(n + ' 0 obj\n');
      corps.forEach(ecrire);
      ecrire('\nendobj\n');
    };
    const pt = (mm) => ((mm * 72) / 25.4).toFixed(3), num = (i) => 3 + i * 3; // trois objets par page : page, dessin, image
    ecrire('%PDF-1.4\n');
    // l'impression à 100 % est demandée au lecteur, sans mise à l'échelle de la page
    objet(1, '<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>');
    objet(2, '<< /Type /Pages /Count ' + pages.length + ' /Kids [' + pages.map((p, i) => num(i) + ' 0 R').join(' ') + '] >>');
    pages.forEach((p, i) => {
      const n = num(i), dessin = 'q ' + pt(p.w) + ' 0 0 ' + pt(p.h) + ' 0 0 cm /I Do Q';
      objet(n, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pt(p.w) + ' ' + pt(p.h) + '] /Resources << /XObject << /I ' + (n + 2) + ' 0 R >> >> /Contents ' + (n + 1) + ' 0 R >>');
      objet(n + 1, '<< /Length ' + dessin.length + ' >>\nstream\n' + dessin + '\nendstream');
      objet(n + 2, '<< /Type /XObject /Subtype /Image /Width ' + p.px + ' /Height ' + p.py + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpeg.length + ' >>\nstream\n', p.jpeg, '\nendstream');
    });
    const table = taille, total = debuts.length;
    ecrire('xref\n0 ' + total + '\n0000000000 65535 f \n' + debuts.slice(1).map((d) => String(d).padStart(10, '0') + ' 00000 n \n').join(''));
    ecrire('trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + table + '\n%%EOF\n');
    const out = new Uint8Array(taille);
    let o = 0;
    for (const m of morceaux) {
      out.set(m, o);
      o += m.length;
    }
    return out;
  };
})();
