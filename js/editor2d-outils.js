/* Éditeur 2D : outils mur, pièce et ouvertures, pose d'un meuble, échelle de l'image à décalquer, saisie d'une cote */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, E = S3D.Editor, { canvas, etat, mouse, keys, snapPoint } = E.base;

  E.place = function (type, p) {
    const f = M.addFurniture(type, p.x, p.y);
    if (!f) return;
    const s = M.snapFurniture(f, p.x, p.y, { tol: 0.12 });
    f.x = U.r3(s.x);
    f.y = U.r3(s.y);
    if (s.rot != null) f.rot = s.rot;
    M.sel = { kind: 'furniture', id: f.id };
    M.commit();
    M.emit('select');
    if (E.tool !== 'select') E.setTool('select');
  };

  // ------------------------------------------------------------------ mur
  function wallSnap(p) {
    const s = snapPoint(p, { from: etat.draft && etat.draft.from });
    if (etat.draft && etat.typed) {
      const len = typedLength();
      if (len > 0) {
        const d = U.norm(U.sub(s, etat.draft.from));
        if (U.dist(s, etat.draft.from) < 1e-6) return s;
        return { x: etat.draft.from.x + d.x * len, y: etat.draft.from.y + d.y * len, guides: [], typed: true };
      }
    }
    return s;
  }
  function typedLength() {
    if (!etat.typed) return 0;
    const v = parseFloat(etat.typed.replace(',', '.'));
    if (!(v > 0)) return 0;
    return /[.,]/.test(etat.typed) ? v : v / 100; // « 3,5 » = mètres ; « 350 » = centimètres
  }
  function wallClick(p) {
    const s = wallSnap(p);
    if (!etat.draft) {
      etat.draft = { from: { x: s.x, y: s.y } };
      etat.typed = '';
      M.emit('tool');
      return;
    }
    placeWallPoint(s);
  }
  function placeWallPoint(s) {
    if (U.dist(etat.draft.from, s) < 0.03) {
      endDraft();
      return;
    }
    M.addWall(etat.draft.from, s);
    const closing = s.node || s.wall;
    etat.draft.from = { x: U.r3(s.x), y: U.r3(s.y) };
    etat.typed = '';
    M.commit();
    if (closing) endDraft();
    else etat.snapInfo = wallSnap(mouse.w);
  }
  function endDraft() {
    etat.draft = null;
    etat.typed = '';
    etat.snapInfo = null;
    M.emit('tool');
    E.requestDraw();
  }
  // touches pendant le tracé : chiffres de la longueur, Retour arrière, Entrée ; vrai si la touche a servi
  function wallKey(k) {
    if (/^[0-9.,]$/.test(k)) etat.typed += k;
    else if (k === 'Backspace' && etat.typed) etat.typed = etat.typed.slice(0, -1);
    else if (k === 'Enter') {
      if (etat.typed && typedLength() > 0) placeWallPoint(wallSnap(mouse.w));
      else endDraft();
      E.requestDraw();
      return true;
    } else return false;
    etat.snapInfo = wallSnap(mouse.w);
    E.requestDraw();
    return true;
  }

  // ------------------------------------------------------------------ pièce
  function finishRoom() {
    const a = etat.roomDraft.a, b = etat.roomDraft.b;
    etat.roomDraft = null;
    const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y);
    if (x1 - x0 < 0.3 || y1 - y0 < 0.3) return;
    const t = M.state.settings.wallThickness;
    // un côté plaqué sur la face d'un mur existant réutilise l'axe de ce mur
    const axis = (ax, v, lo, hi, sign) => {
      for (const w of M.walls) {
        if (ax === 'x' && Math.abs(w.a.x - w.b.x) < 0.002) {
          const s0 = Math.min(w.a.y, w.b.y), s1 = Math.max(w.a.y, w.b.y);
          if (Math.abs(w.a.x - (sign * w.t) / 2 - v) < 0.012 && s1 > lo + 0.05 && s0 < hi - 0.05) return w.a.x;
        }
        if (ax === 'y' && Math.abs(w.a.y - w.b.y) < 0.002) {
          const s0 = Math.min(w.a.x, w.b.x), s1 = Math.max(w.a.x, w.b.x);
          if (Math.abs(w.a.y - (sign * w.t) / 2 - v) < 0.012 && s1 > lo + 0.05 && s0 < hi - 0.05) return w.a.y;
        }
      }
      return v + (sign * t) / 2;
    };
    const X0 = axis('x', x0, y0, y1, -1), X1 = axis('x', x1, y0, y1, 1), Y0 = axis('y', y0, x0, x1, -1), Y1 = axis('y', y1, x0, x1, 1);
    M.addWall({ x: X0, y: Y0 }, { x: X1, y: Y0 });
    M.addWall({ x: X1, y: Y0 }, { x: X1, y: Y1 });
    M.addWall({ x: X1, y: Y1 }, { x: X0, y: Y1 });
    M.addWall({ x: X0, y: Y1 }, { x: X0, y: Y0 });
    M.commit();
  }

  // ------------------------------------------------------------------ ouvertures
  function updateGhost(p) {
    const w = M.nearestWall(p, 0.6);
    etat.ghost = null;
    if (!w) return;
    const d = M.OPENINGS[E.tool], st = M.state.settings;
    let width = d.w;
    let r = M.openingRange(w, width);
    if (r.avail < 0.4) return;
    if (r.avail < width) {
      width = Math.floor(r.avail * 100) / 100;
      r = M.openingRange(w, width);
    }
    const dir = M.wallDir(w), v = U.sub(p, w.a);
    let pos = U.dot(v, dir);
    if (st.snap && !keys.alt) pos = U.snap(pos - width / 2, st.grid) + width / 2;
    pos = U.clamp(pos, r.min, r.max);
    etat.ghost = { wall: w, pos, w: width, kind: E.tool, swing: U.dot(v, U.perp(dir)) >= 0 ? 1 : -1 };
  }
  function openingClick() {
    updateGhost(mouse.w);
    if (!etat.ghost) return;
    const o = M.addOpening(etat.ghost.wall, etat.ghost.kind, etat.ghost.pos, { w: etat.ghost.w, swing: etat.ghost.swing });
    M.sel = { kind: 'opening', id: o.id };
    M.commit();
    M.emit('select');
  }

  // ------------------------------------------------------------------ échelle de l'image à décalquer
  function calibClick(p) {
    etat.calib.pts.push({ x: p.x, y: p.y });
    if (etat.calib.pts.length < 2) return;
    const [a, b] = etat.calib.pts, bg = M.bg, cur = U.dist(a, b);
    E.setTool('select');
    if (!bg || cur < 1e-6) return;
    const apply = (txt) => {
      const real = parseFloat(String(txt || '').replace(',', '.'));
      if (!(real > 0)) return false;
      const k = real / cur;
      bg.x = a.x + (bg.x - a.x) * k;
      bg.y = a.y + (bg.y - a.y) * k;
      bg.mpp *= k;
      M.setBg(bg);
      return true;
    };
    const UI = S3D.UI;
    if (!UI || !UI.modal) {
      apply(window.prompt('Distance réelle entre ces deux points, en mètres ?', U.fmt(cur, 2)));
      return;
    }
    const inp = U.el('input', { type: 'text', inputmode: 'decimal', value: U.fmt(cur, 2), style: { width: '120px', marginRight: '6px' } });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && apply(inp.value)) UI.closeModal();
    });
    UI.modal('Calibrer le plan importé', 'Quelle est la vraie distance entre les deux points ?', U.el('div', { class: 'row' }, inp, 'mètres'), [
      { label: 'Annuler' },
      { label: 'Appliquer', primary: true, action: () => apply(inp.value) },
    ]);
    inp.select();
  }

  // ------------------------------------------------------------------ saisie d'une cote
  function closeDimInput() {
    const inp = etat.dimInput;
    etat.dimInput = null;
    if (inp && inp.parentNode) inp.parentNode.removeChild(inp);
  }
  function editDim(hit) {
    closeDimInput();
    const cur = hit.run ? hit.run.len : M.wallLen(hit.wall);
    const inp = U.el('input', { class: 'dim-input', type: 'text', value: String(U.cm(cur)).replace('.', ','), title: 'Longueur en cm' });
    inp.style.left = hit.cx + 'px';
    inp.style.top = hit.cy + 'px';
    canvas.parentNode.appendChild(inp);
    etat.dimInput = inp;
    inp.focus();
    inp.select();
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') closeDimInput();
      if (e.key !== 'Enter') return;
      const v = parseFloat(inp.value.replace(',', '.'));
      closeDimInput();
      if (!(v >= 5 && v < 20000)) return;
      if (hit.run) M.setRunLength(hit.run, v / 100);
      else M.setWallLength(hit.wall, v / 100);
      M.commit();
    });
    inp.addEventListener('blur', closeDimInput);
  }

  Object.assign(E.base, { wallSnap, wallClick, wallKey, endDraft, finishRoom, updateGhost, openingClick, calibClick, closeDimInput, editDim });
})();
