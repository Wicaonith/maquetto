/* Éditeur 2D : souris (sélection, glisser, vue, dépôt depuis le catalogue) et clavier */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model, E = S3D.Editor;
  const { OPEN_TOOLS, canvas, etat, view, mouse, keys, toS, toW, cancelTool, snapPoint, snapRoomCorner, surGrille, hitTest, furnHandles } = E.base;
  const { wallSnap, wallClick, wallKey, endDraft, finishRoom, updateGhost, openingClick, calibClick, closeDimInput, editDim, mesureBouge, mesureClic, noteSous, noteDown, noteUp } = E.base;

  // branche la souris sur le plan
  E.base.ecouter = function () {
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerleave', () => {
      mouse.inside = false;
      etat.hover = null;
      etat.ghost = null;
      E.requestDraw();
    });
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('dblclick', onDbl);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('dragover', onDragOver);
    canvas.addEventListener('dragleave', () => {
      etat.dropGhost = null;
      E.requestDraw();
    });
    canvas.addEventListener('drop', onDrop);
  };

  // place du curseur, à l'écran et dans le plan
  function setMouse(e) {
    const r = canvas.getBoundingClientRect();
    mouse.sx = e.clientX - r.left;
    mouse.sy = e.clientY - r.top;
    mouse.w = toW(mouse.sx, mouse.sy);
    mouse.inside = true;
    keys.alt = e.altKey;
  }
  function startPan() {
    etat.drag = { type: 'pan', sx: mouse.sx, sy: mouse.sy, ox: view.ox, oy: view.oy };
    canvas.style.cursor = 'grabbing';
  }
  // ------------------------------------------------------------------ outils : ce que fait chacun à l'appui, quand le curseur bouge, et au relâcher
  const OUTILS = {
    select: {
      appui: (p, e) => selectDown(p, e.shiftKey || e.ctrlKey || e.metaKey),
      bouge(p) {
        etat.anneau = (poigneeSous(M.sel) || {}).type === 'rotate';
        etat.hover = etat.anneau ? null : hitTest(p);
        canvas.style.cursor = etat.anneau ? 'grab' : etat.hover && etat.hover.kind !== 'room' ? 'move' : 'default';
      },
    },
    wall: {
      appui: (p) => wallClick(p),
      bouge(p) {
        etat.snapInfo = wallSnap(p);
      },
    },
    // une pièce se trace en glissant, ou en deux clics
    room: {
      appui(p) {
        if (etat.roomDraft && etat.roomDraft.click) return finishRoom();
        const c = snapRoomCorner(p);
        etat.roomDraft = { a: c, b: c, sx: mouse.sx, sy: mouse.sy, click: false };
      },
      bouge(p) {
        if (etat.roomDraft) etat.roomDraft.b = snapRoomCorner(p);
        else etat.snapInfo = snapRoomCorner(p);
      },
      relache() {
        if (!etat.roomDraft || etat.roomDraft.click) return;
        if (Math.hypot(mouse.sx - etat.roomDraft.sx, mouse.sy - etat.roomDraft.sy) > 6) finishRoom();
        else etat.roomDraft.click = true;
      },
    },
    measure: { appui: (p) => mesureClic(p), bouge: (p) => mesureBouge(p) },
    note: {
      appui: (p) => noteDown(p),
      bouge(p) {
        if (etat.noteDraft) etat.noteDraft.b = p;
      },
      relache() {
        if (etat.noteDraft) noteUp();
      },
    },
    calib: {
      appui: (p) => calibClick(p),
      bouge(p) {
        etat.snapInfo = { x: p.x, y: p.y };
      },
    },
  };
  // porte, fenêtre, baie et passage se posent de la même façon
  const OUVERTURE = { appui: () => openingClick(), bouge: (p) => updateGhost(p) };
  const outil = () => OUTILS[E.tool] || (OPEN_TOOLS[E.tool] ? OUVERTURE : null);

  // bouton enfoncé sur le plan : finir le mur en cours (clic droit), déplacer la vue, sinon laisser répondre l'outil en cours
  function onDown(e) {
    S3D.activePane = '2d';
    closeDimInput();
    setMouse(e);
    canvas.setPointerCapture(e.pointerId);
    const p = mouse.w, o = outil();
    if (e.button === 2 && etat.draft) {
      endDraft();
      return;
    }
    // bouton du milieu, bouton droit ou Espace : on déplace la vue
    if (e.button === 1 || e.button === 2 || keys.space) {
      startPan();
      return;
    }
    if (e.button !== 0) return;
    if (o) o.appui(p, e);
    E.requestDraw();
  }

  // ------------------------------------------------------------------ sélection : ce que l'on commence à glisser
  function selectDown(p, ajouter) {
    const base = { moved: false, sx: mouse.sx, sy: mouse.sy };
    if (ajouter) {
      const hit = hitTest(p);
      if (hit && hit.kind === 'furniture') M.toggleFurn(hit.id);
      else etat.drag = Object.assign(base, { type: 'cadre', a: p, b: p, avant: M.selFurn().map((f) => f.id) });
      return;
    }
    const poignee = poigneeSous(M.sel);
    if (poignee) {
      etat.drag = Object.assign(base, poignee);
      return;
    }
    const hit = hitTest(p);
    // un meuble déjà sélectionné garde la sélection entière, pour la déplacer ; sinon son groupe vient avec lui
    if (!hit || hit.kind !== 'furniture') M.select(hit);
    else if (!M.selFurn().some((f) => f.id === hit.id)) M.selectFurn(M.groupe(hit.id));
    if (!hit || hit.kind === 'room') startPan();
    else etat.drag = Object.assign(base, SAISIR[hit.kind](hit.id, p));
  }
  // poignée de l'objet déjà sélectionné, sous le curseur : bout de mur, coin ou rotation d'un meuble
  function poigneeSous(sel) {
    const near = (q) => Math.hypot(q.x - mouse.sx, q.y - mouse.sy) < 9, kind = sel && sel.kind;
    if (kind === 'wall') return boutSous(M.wallById(sel.id), near);
    if (kind === 'note') return pointeSous(M.noteById(sel.id), near);
    return kind === 'furniture' ? coinSous(M.furnById(sel.id), near) : null;
  }
  // bout du mur w sous le curseur : tous les murs qui s'y rejoignent bougeront avec lui
  function boutSous(w, near) {
    if (w) for (const end of ['a', 'b']) if (near(toS(w[end]))) {
      const k = U.key(w[end]), refs = M.endpointsAt(new Set([k]));
      return { type: 'node', refs, skipPts: new Set(refs), skipWalls: new Set(M.walls.filter((x) => U.key(x.a) === k || U.key(x.b) === k)) };
    }
    return null;
  }
  // pointe de la flèche d'une note
  const pointeSous = (n, near) => (n && n.fx != null && near(toS({ x: n.fx, y: n.fy })) ? { type: 'pointe', n } : null);
  // direction du point p vu du centre du meuble m, en degrés
  const angleVers = (m, p) => U.deg(Math.atan2(p.y - m.y, p.x - m.x));
  // coin du meuble m, ou le rond qui l'entoure
  function coinSous(m, near) {
    const h = m && furnHandles(m).find((x) => (x.type === 'rotate' ? Math.abs(Math.hypot(mouse.sx - x.c.x, mouse.sy - x.c.y) - x.rayon) < 8 : near(x.p)));
    if (!h) return null;
    if (h.type === 'rotate') return { type: 'rotate', id: m.id, rot0: m.rot || 0, a0: angleVers(m, mouse.w) };
    const fix = U.add(m, U.rot({ x: (-h.sx * m.w) / 2, y: (-h.sy * m.d) / 2 }, U.rad(m.rot))); // coin opposé, qui ne bouge pas
    return { type: 'resize', id: m.id, hx: h.sx, hy: h.sy, fix, w0: m.w, d0: m.d, h0: m.h };
  }
  const SAISIR = {
    furniture: (id, p) => ({ type: 'furn', id, prise: M.prendre(M.furnById(id), p) }),
    opening: (id) => ({ type: 'opening', id }),
    note: (id, p) => ({ type: 'note', n: M.noteById(id), off: U.sub(M.noteById(id), p) }),
    wall: (id, p) => {
      const w = M.wallById(id), j = M.derived.joints.get(w.id);
      return { type: 'wall', refs: M.endpointsAt(M.chainKeys(w)).map((pt) => ({ pt, x: pt.x, y: pt.y })), n: j.n, p0: p, base: U.dot(w.a, j.n) };
    },
  };

  // ------------------------------------------------------------------ glisser : une fonction par etat.drag.type ; grid : pas de la grille, 0 sans aimantation
  const GLISSER = {
    node(drag, p) {
      const s = snapPoint(p, { skipPts: drag.skipPts, skipWalls: drag.skipWalls });
      etat.snapInfo = s;
      for (const pt of drag.refs) {
        pt.x = s.x;
        pt.y = s.y;
      }
    },
    wall(drag, p, grid) {
      let delta = U.dot(U.sub(p, drag.p0), drag.n);
      if (grid) delta = U.snap(drag.base + delta, grid) - drag.base;
      for (const r of drag.refs) {
        r.pt.x = r.x + drag.n.x * delta;
        r.pt.y = r.y + drag.n.y * delta;
      }
    },
    note({ n, off }, p) {
      n.x = U.r3(p.x + off.x);
      n.y = U.r3(p.y + off.y);
    },
    pointe({ n }, p) {
      n.fx = U.r3(p.x);
      n.fy = U.r3(p.y);
    },
    furn(drag, p) {
      M.tirer(drag.prise, p, { tol: Math.min(0.15, 12 / view.scale), free: keys.alt });
    },
    rotate(drag, p) {
      const m = M.furnById(drag.id);
      if (!m) return;
      let a = drag.rot0 + angleVers(m, p) - drag.a0; // on prend le rond où l'on veut : seul compte le chemin parcouru
      if (!keys.alt) a = U.snap(a, 15);
      m.rot = ((a % 360) + 360) % 360;
    },
    resize(drag, p, grid) {
      const m = M.furnById(drag.id);
      if (!m) return;
      const r = U.rad(m.rot), u = { x: Math.cos(r), y: Math.sin(r) }, v = { x: -Math.sin(r), y: Math.cos(r) }, q = U.sub(p, drag.fix);
      let nw = Math.max(0.05, drag.hx * U.dot(q, u)), nd = Math.max(0.02, drag.hy * U.dot(q, v));
      if (grid) {
        nw = Math.max(0.05, U.snap(nw, grid));
        nd = Math.max(0.02, U.snap(nd, grid));
      }
      if (m.lock && drag.w0 > 0 && drag.d0 > 0) {
        // proportions verrouillées : la poignée met tout le meuble à l'échelle, hauteur comprise
        const k = Math.max(nw / drag.w0, nd / drag.d0);
        nw = drag.w0 * k;
        nd = drag.d0 * k;
        m.h = U.r3(drag.h0 * k);
      }
      m.w = U.r3(nw);
      m.d = U.r3(nd);
      const c = U.add(drag.fix, U.add(U.mul(u, (drag.hx * nw) / 2), U.mul(v, (drag.hy * nd) / 2)));
      m.x = U.r3(c.x);
      m.y = U.r3(c.y);
    },
    // le long du mur le plus proche ; une porte s'ouvre du côté où passe le curseur
    opening(drag, p, grid) {
      const o = M.openingById(drag.id), w = o && (M.nearestWall(p, 0.7) || M.wallById(o.wall));
      if (!w) return;
      o.wall = w.id;
      const d = M.wallDir(w), v = U.sub(p, w.a), pos = U.dot(v, d), t = U.dot(v, U.perp(d));
      o.pos = grid ? U.snap(pos - o.w / 2, grid) + o.w / 2 : pos;
      if (o.kind === 'door' && Math.abs(t) > w.t / 2 + 0.08) o.swing = t > 0 ? 1 : -1;
    },
  };
  // suite d'un glisser. Sauf pour la vue, rien ne bouge avant 4 pixels : un clic un peu tremblé reste un clic.
  function glisse(drag, p) {
    if (drag.type === 'pan') {
      E.bouge();
      view.ox = drag.ox + mouse.sx - drag.sx;
      view.oy = drag.oy + mouse.sy - drag.sy;
      E.requestDraw();
      return;
    }
    if (!drag.moved && Math.hypot(mouse.sx - drag.sx, mouse.sy - drag.sy) < 4) return;
    drag.moved = true;
    if (drag.type === 'cadre') {
      drag.b = p;
      E.requestDraw();
      return;
    }
    const st = M.state.settings;
    GLISSER[drag.type](drag, p, st.snap && !keys.alt ? st.grid : 0);
    M.touch();
  }
  // simple clic sur le rond : il ne cache pas ce qu'il recouvre, le clic va dessous
  function clicSousAnneau(id) {
    const h = hitTest(mouse.w);
    if (!h || h.kind === 'room' || h.id === id) return;
    if (h.kind === 'furniture') M.selectFurn(M.groupe(h.id));
    else M.select(h);
  }
  // fin d'un glisser : ce qui a bougé est validé
  function finGlisser(d) {
    etat.drag = null;
    etat.snapInfo = null;
    canvas.style.cursor = E.tool === 'select' ? 'default' : 'crosshair';
    if (d.type === 'cadre') {
      if (d.moved) M.selectFurn(d.avant.concat(M.furnInRect(d.a, d.b)));
    } else if (d.type !== 'pan' && d.moved) M.commit();
    else if (d.type === 'rotate') clicSousAnneau(d.id);
    else if (d.type === 'furn' && M.sel && M.sel.kind === 'multi') M.selectFurn(M.groupe(d.id)); // simple clic dans une sélection : ne garde que lui
  }
  // la souris bouge : le glisser en cours continue, sinon l'outil suit le curseur
  function onMove(e) {
    setMouse(e);
    const p = mouse.w, o = outil();
    if (etat.drag) {
      glisse(etat.drag, p);
      return;
    }
    if (o) o.bouge(p);
    M.emit('cursor', p);
    E.requestDraw();
  }
  // bouton relâché : l'outil et le glisser en cours se terminent
  function onUp(e) {
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    const o = outil();
    if (o && o.relache) o.relache();
    if (etat.drag) finGlisser(etat.drag);
    E.requestDraw();
  }
  // molette : zoom autour du curseur, plus vif avec Ctrl (pincement du pavé tactile)
  function onWheel(e) {
    e.preventDefault();
    setMouse(e);
    const k = e.ctrlKey ? 0.012 : 0.0016;
    E.zoom(Math.exp(-e.deltaY * k), mouse.sx, mouse.sy);
  }
  // la cote affichée sous le curseur
  const coteSous = () => etat.dimHits.find((h) => {
    const l = U.rot({ x: mouse.sx - h.cx, y: mouse.sy - h.cy }, -h.angle);
    return Math.abs(l.x) <= h.w / 2 + 3 && Math.abs(l.y) <= h.h / 2 + 3;
  });
  // un nœud entre deux murs alignés, sous le curseur
  const noeudInutileSous = () => M.walls.flatMap((w) => [w.a, w.b]).find((q) => U.dist(q, mouse.w) <= 8 / view.scale && M.joinable(q));
  const meubleSous = () => {
    const sous = hitTest(mouse.w);
    return sous && sous.kind === 'furniture' ? sous : null;
  };
  // double-clic de l'outil Sélection : une cote s'ouvre, un nœud inutile part, un mur reçoit un nœud, un meuble groupé se prend seul
  function onDbl(e) {
    setMouse(e);
    if (E.tool !== 'select') return;
    if (noteSous({ x: mouse.sx, y: mouse.sy })) return M.emit('focusname');
    const hit = coteSous(), mur = !hit && M.nearestWall(mouse.w, 0.5), noeud = !hit && noeudInutileSous(), meuble = meubleSous();
    if (hit) editDim(hit);
    else if (noeud) {
      M.joinAt(noeud);
      M.commit();
      E.requestDraw();
    } else if (meuble && M.groupe(meuble.id).length > 1) M.select(meuble); // dans un groupe : ce meuble seul
    else if (mur && Math.abs(U.cross(U.sub(mouse.w, mur.a), M.wallDir(mur))) <= mur.t / 2 + 4 / view.scale && M.splitWall(mur, mouse.w)) {
      // double-clic sur un mur : un nœud à cet endroit, qu'on peut ensuite glisser
      M.commit();
      E.requestDraw();
    } else if (M.sel && M.sel.kind === 'room') M.emit('focusname');
  }

  // ------------------------------------------------------------------ dépôt depuis le catalogue
  function onDragOver(e) {
    if (!S3D.dragType) return;
    e.preventDefault();
    setMouse(e);
    etat.dropGhost = { type: S3D.dragType, x: mouse.w.x, y: mouse.w.y };
    E.requestDraw();
  }
  // un meuble du catalogue est lâché sur le plan : il se pose sous le curseur
  function onDrop(e) {
    if (!S3D.dragType) return;
    e.preventDefault();
    setMouse(e);
    etat.dropGhost = null;
    E.place(S3D.dragType, mouse.w);
    S3D.dragType = null;
  }

  // ------------------------------------------------------------------ clavier
  // Échap : abandonne le tracé ou la mesure en cours, sinon revient à l'outil Sélection, sinon désélectionne
  function echap() {
    if (etat.draft || etat.roomDraft || etat.mesureDe || etat.mesures.length || (etat.calib && etat.calib.pts.length)) {
      if (etat.draft) endDraft();
      cancelTool();
      if (E.tool === 'calib') E.setTool('select');
      M.emit('tool');
    } else if (E.tool !== 'select') E.setTool('select');
    else M.select(null);
    E.requestDraw();
  }
  // sur les meubles sélectionnés : R les tourne d'un quart de tour, les flèches les déplacent d'un pas de grille (dix avec Maj). Vrai si la touche a servi.
  function toucheMeubles(e) {
    const k = e.key;
    if (!M.selFurn().length) return false;
    if ((k === 'r' || k === 'R') && !e.ctrlKey && !e.metaKey) {
      M.rotateSel(e.shiftKey ? -90 : 90);
      return true;
    }
    if (!k.startsWith('Arrow')) return false;
    const st = M.state.settings, s = (st.snap ? st.grid : 0.01) * (e.shiftKey ? 10 : 1);
    M.moveSel(k === 'ArrowLeft' ? -s : k === 'ArrowRight' ? s : 0, k === 'ArrowUp' ? -s : k === 'ArrowDown' ? s : 0);
    e.preventDefault();
    return true;
  }
  const TOUCHES_OUTILS = { v: 'select', m: 'wall', p: 'room', d: 'measure', n: 'note' };
  /** Touche enfoncée, quand on n'écrit pas dans un champ. @returns {boolean} vrai si la touche a servi */
  E.handleKey = function (e) {
    const k = e.key;
    if (k === 'Alt') {
      keys.alt = true;
      return false;
    }
    if (k === ' ') {
      keys.space = true;
      e.preventDefault();
      return true;
    }
    if (E.tool === 'wall' && etat.draft && wallKey(k)) return true;
    if (k === 'Escape') {
      echap();
      return true;
    }
    if (k === 'Delete' || k === 'Backspace') return M.removeSel();
    if (toucheMeubles(e)) return true;
    const t = !e.ctrlKey && !e.metaKey && TOUCHES_OUTILS[k.toLowerCase()];
    if (t) E.setTool(t);
    return !!t;
  };
  // copie les meubles choisis, et les retire si on coupe ; faux s'il n'y a rien à copier
  function copier(couper) {
    const n = M.copySel(), s = n > 1 ? 's' : '';
    if (!n) return false;
    if (couper) M.removeSel();
    S3D.UI.toast(n + ' meuble' + s + (couper ? ' coupé' : ' copié') + s + '. Ctrl+V pour coller.');
    return true;
  }
  // groupe les meubles choisis, ou défait leur groupe, et dit ce qui s'est passé
  function grouperOuDefaire(defaire) {
    if (defaire ? M.degrouper() : M.grouper()) S3D.UI.toast(defaire ? 'Groupe défait' : 'Groupe créé. Double-cliquez un meuble pour le prendre seul.');
    else S3D.UI.toast(defaire ? 'Aucun groupe dans la sélection' : 'Sélectionnez au moins deux meubles (Maj + clic)');
  }
  // Ctrl + lettre sur les meubles ; vrai si la touche a servi
  E.handleCtrl = function (k, maj) {
    if (k === 'c' || k === 'x') return copier(k === 'x');
    if (k === 'v') return !!M.paste(mouse.inside ? surGrille(mouse.w) : null);
    if (k === 'a') M.selectAll();
    else if (k === 'g') grouperOuDefaire(maj);
    else return false;
    return true;
  };
  E.handleKeyUp = function (e) {
    if (e.key === ' ') keys.space = false;
    if (e.key === 'Alt') keys.alt = false;
  };
})();
