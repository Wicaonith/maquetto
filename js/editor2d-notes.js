/* Éditeur 2D : notes sur le plan. Dessin, outil Note (un clic pose un texte, un glisser y ajoute une flèche) et saisie sur place */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, E = S3D.Editor;
  const { ACCENT, canvas, ctx, etat, mouse, toS, visible } = E.base;
  const POLICE = 12, LARGE = 230, MARGE = 7, ENCRE = '#2c333d'; // en pixels, avant la taille de la note

  // texte coupé en lignes qui tiennent dans `large`
  function lignes(texte, large) {
    const out = [];
    for (const para of texte.split('\n')) {
      let l = '';
      for (const mot of para.split(/\s+/)) {
        const essai = l ? l + ' ' + mot : mot;
        if (l && ctx.measureText(essai).width > large) {
          out.push(l);
          l = mot;
        } else l = essai;
      }
      out.push(l);
    }
    return out;
  }
  // cadre d'une note à l'écran ; sur une feuille, il ne déborde pas des marges
  function boite(n) {
    const k = M.TAILLES_NOTE[n.taille], c = toS(n);
    ctx.font = POLICE * k + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
    const l = lignes(n.texte, LARGE * k), w = Math.max(...l.map((x) => ctx.measureText(x).width)) + 2 * MARGE * k, h = l.length * POLICE * 1.35 * k + 2 * MARGE * 0.7 * k, z = etat.zone;
    if (z) {
      c.x = U.clamp(c.x, z.x0 + w / 2, Math.max(z.x0 + w / 2, z.x1 - w / 2));
      c.y = U.clamp(c.y, z.y0 + h / 2, Math.max(z.y0 + h / 2, z.y1 - h / 2));
    }
    return { c, w, h, k, l };
  }
  // flèche du bord du cadre à la pointe
  function fleche(b, p, couleur) {
    const d = U.sub(p, b.c), t = Math.min(b.w / 2 / Math.max(Math.abs(d.x), 0.001), b.h / 2 / Math.max(Math.abs(d.y), 0.001));
    if (t >= 1) return; // la pointe est sous le texte
    const a = U.add(b.c, U.mul(d, t)), u = U.norm(d), n = U.perp(u), base = U.sub(p, U.mul(u, 9));
    ctx.strokeStyle = ctx.fillStyle = couleur;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(base.x, base.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(base.x + n.x * 4, base.y + n.y * 4);
    ctx.lineTo(base.x - n.x * 4, base.y - n.y * 4);
    ctx.closePath();
    ctx.fill();
  }
  // les notes du niveau : la flèche, le cadre et le texte ; leur place est gardée (etat.noteHits) pour le clic
  function drawNotes() {
    etat.noteHits = [];
    if (!visible('notes')) return;
    for (const n of M.level.notes) {
      const b = boite(n), sel = M.sel && M.sel.kind === 'note' && M.sel.id === n.id, couleur = sel ? ACCENT : ENCRE;
      if (n.fx != null) fleche(b, toS({ x: n.fx, y: n.fy }), couleur);
      ctx.fillStyle = n.fond;
      ctx.strokeStyle = couleur;
      ctx.lineWidth = sel ? 2 : 0.8;
      ctx.fillRect(b.c.x - b.w / 2, b.c.y - b.h / 2, b.w, b.h);
      ctx.strokeRect(b.c.x - b.w / 2, b.c.y - b.h / 2, b.w, b.h);
      ctx.fillStyle = ENCRE;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      b.l.forEach((s, i) => ctx.fillText(s, b.c.x, b.c.y + (i - (b.l.length - 1) / 2) * POLICE * 1.35 * b.k));
      etat.noteHits.push({ id: n.id, x: b.c.x, y: b.c.y, w: b.w, h: b.h });
    }
  }
  /** Note sous un point de l'écran, la dernière dessinée d'abord. */
  const noteSous = (p) => {
    const h = etat.noteHits.slice().reverse().find((x) => Math.abs(p.x - x.x) <= x.w / 2 + 2 && Math.abs(p.y - x.y) <= x.h / 2 + 2);
    return h ? { kind: 'note', id: h.id } : null;
  };

  // ------------------------------------------------------------------ outil
  function noteDown(p) {
    etat.noteDraft = { a: p, b: p, sx: mouse.sx, sy: mouse.sy };
  }
  function noteUp() {
    const { a, b, sx, sy } = etat.noteDraft, tire = Math.hypot(mouse.sx - sx, mouse.sy - sy) > 10;
    etat.noteDraft = null;
    saisir(tire ? b : a, tire ? a : null);
  }
  // champ posé sur le plan : Entrée ou un clic ailleurs garde le texte, Échap abandonne
  function saisir(p, pointe) {
    const s = toS(p), inp = U.el('input', { class: 'dim-input note-input', type: 'text', maxlength: 500, placeholder: 'Votre note', 'aria-label': 'Texte de la note' });
    inp.style.left = s.x + 'px';
    inp.style.top = s.y + 'px';
    canvas.parentNode.appendChild(inp);
    let fini = false;
    // ferme le champ de saisie ; garder : crée la note avec le texte tapé et la sélectionne
    const fermer = (garder) => {
      if (fini) return;
      fini = true;
      const n = garder && M.addNote(p, inp.value, pointe);
      inp.remove();
      E.setTool('select');
      if (!n) return;
      if (!M.state.settings.showNotes) M.state.settings.showNotes = true;
      M.sel = { kind: 'note', id: n.id };
      M.commit();
      M.emit('select');
    };
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') fermer(e.key === 'Enter');
    });
    inp.addEventListener('blur', () => fermer(true));
    setTimeout(() => inp.focus(), 0);
  }
  function drawNoteTool() {
    const d = etat.noteDraft;
    if (!d || U.dist(d.a, d.b) < 0.001) return;
    fleche({ c: toS(d.b), w: 0, h: 0 }, toS(d.a), ACCENT);
  }
  Object.assign(E.base, { drawNotes, noteSous, noteDown, noteUp, drawNoteTool });
})();
