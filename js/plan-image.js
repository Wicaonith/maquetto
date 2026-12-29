/* Plan relevé par Claude sur une image : redresse les murs, ferme les angles, pose les ouvertures et les pièces.
   out : la réponse de Claude (schéma dans js/meuble-photo.js), en centimètres. Remplace le plan en cours, garde ses meubles sur mesure. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model;

  const P = (x, y) => ({ x: (+x || 0) / 100, y: (+y || 0) / 100 }); // centimètres → mètres
  const longueur = (w) => Math.hypot(w.b.x - w.a.x, w.b.y - w.a.y);
  // les murs de la réponse ; ceux de moins de 10 cm sont laissés de côté
  const lireMurs = (out) => (out.walls || []).map((w) => ({ a: P(w.x1, w.y1), b: P(w.x2, w.y2), t: U.clamp((+w.thickness_cm || 15) / 100, 0.05, 0.5) })).filter((w) => longueur(w) > 0.1);
  // un mur presque horizontal ou vertical (moins de 3°) est redressé
  function redresser(w) {
    const dx = Math.abs(w.b.x - w.a.x), dy = Math.abs(w.b.y - w.a.y);
    if (dy < dx * 0.05) w.a.y = w.b.y = (w.a.y + w.b.y) / 2;
    else if (dx < dy * 0.05) w.a.x = w.b.x = (w.a.x + w.b.x) / 2;
  }
  // sur l'axe k ('x' ou 'y'), les coordonnées voisines de moins de 6 cm prennent la même valeur : les angles et les jonctions se ferment
  function souder(ws, k) {
    const pts = ws.flatMap((w) => [w.a, w.b]).sort((p, q) => p[k] - q[k]);
    for (let i = 0; i < pts.length;) {
      let j = i + 1;
      while (j < pts.length && pts[j][k] - pts[j - 1][k] < 0.06) j++;
      const m = U.r3(pts.slice(i, j).reduce((s, p) => s + p[k], 0) / (j - i));
      for (let n = i; n < j; n++) pts[n][k] = m;
      i = j;
    }
  }
  // pose une ouverture sur le mur le plus proche ; faux si elle ne trouve pas sa place
  function poserOuverture(o) {
    const p = P(o.x, o.y), w = M.nearestWall(p, 0.6), def = M.OPENINGS[o.kind];
    if (!w || !def) return false;
    const len = longueur(w);
    if (len < 0.5) return false;
    const width = U.clamp((+o.width_cm || def.w * 100) / 100, 0.3, len - 0.1);
    M.addOpening(w, o.kind, U.r3(U.clamp(U.dot(U.sub(p, w.a), M.wallDir(w)), width / 2 + 0.03, len - width / 2 - 0.03)), { w: U.r3(width) });
    return true;
  }

  /**
   * @param {{walls: Object[], openings: Object[], rooms: Object[]}} out
   * @returns {{nw: number, no: number}} nombre de murs et d'ouvertures posés
   */
  S3D.planFromImage = function (out) {
    const ws = lireMurs(out);
    if (!ws.length) throw new Error('Claude n’a trouvé aucun mur. Essayez une image plus nette ou mieux cadrée.');
    ws.forEach((w) => redresser(w));
    souder(ws, 'x');
    souder(ws, 'y');
    M.state = Object.assign(M.blank(), { custom: JSON.parse(JSON.stringify(M.state.custom || [])) });
    M.sel = null;
    // la soudure a pu réduire un mur à presque rien
    const murs = ws.filter((w) => longueur(w) > 0.1);
    for (const w of murs) M.addWall(w.a, w.b, { t: U.r3(w.t) });
    const no = (out.openings || []).filter((o) => poserOuverture(o)).length;
    for (const r of out.rooms || []) if (r && r.name) M.level.rooms.push(Object.assign({}, M.DEFAULT_ROOM, P(r.x, r.y), { name: String(r.name).slice(0, 40) }));
    M.load(M.state);
    return { nw: murs.length, no };
  };
})();
