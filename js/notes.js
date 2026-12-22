/* Notes sur le plan : un texte, et au besoin une flèche vers ce qu'il désigne. Rangées par niveau, dans level.notes :
   { id, x, y, texte, taille, fond, fx, fy } ; x, y : milieu du texte ; fx, fy : pointe de la flèche, absents sans flèche. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model;
  M.TAILLES_NOTE = { petite: 0.85, normale: 1, grande: 1.4 };
  M.FONDS_NOTE = ['#fff3b8', '#ffffff', '#dcebfa', '#dff1dd', '#fbdfe0'];
  const LONG = 500, MAX = 500;

  /** Notes valables d'un niveau venu d'un fichier. */
  M.lireNotes = (brut) => (Array.isArray(brut) ? brut : []).slice(0, MAX).filter((n) => n && typeof n.texte === 'string' && n.texte.trim() && Number.isFinite(n.x) && Number.isFinite(n.y)).map((n) => Object.assign({
    id: /^\w{1,40}$/.test(n.id || '') ? n.id : U.uid(), x: n.x, y: n.y, texte: n.texte.slice(0, LONG),
    taille: Object.hasOwn(M.TAILLES_NOTE, n.taille) ? n.taille : 'normale', fond: /^#[0-9a-f]{6}$/i.test(n.fond || '') ? n.fond.toLowerCase() : M.FONDS_NOTE[0],
  }, Number.isFinite(n.fx) && Number.isFinite(n.fy) ? { fx: n.fx, fy: n.fy } : null));
  M.noteById = (id) => M.level.notes.find((n) => n.id === id);
  /** @param {{x: number, y: number}} p milieu du texte @param {{x: number, y: number}} [pointe] ce que la flèche désigne @returns {?Object} null sans texte */
  M.addNote = function (p, texte, pointe) {
    const [n] = M.lireNotes([Object.assign({ x: U.r3(p.x), y: U.r3(p.y), texte: texte.trim() }, pointe && { fx: U.r3(pointe.x), fy: U.r3(pointe.y) })]);
    if (!n) return null;
    M.level.notes.push(n);
    return n;
  };
  /** Change le texte ; vide, la note disparaît. */
  M.setNoteText = function (n, texte) {
    n.texte = texte.trim().slice(0, LONG);
    if (!n.texte) M.level.notes = M.level.notes.filter((x) => x !== n);
  };
})();
