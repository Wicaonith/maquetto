/* « Mes plans » : tous les plans, gardés par Maquetto et enregistrés tout seuls.
   Le plan ouvert est écrit deux fois. D'abord dans localStorage (model.js), sur-le-champ, pour survivre à une fermeture brutale. Puis dans le
   magasin (magasin.js), un instant après, avec les autres plans et sans limite de place. Au démarrage, la plus récente des deux écritures gagne. */
(function () {
  'use strict';
  const S3D = window.S3D, U = S3D.U, M = S3D.Model;
  const Plans = (S3D.Plans = {});
  const DELAI = 800, FICHIER = 'maquetto-plans';

  let magasin = null, ecritOk = true, minuterie = 0;
  const fiches = new Map(); // { id, nom, date, modif, surface, meubles, apercu } ; date : dernière ouverture ou écriture
  let ecrit = { id: null, texte: '' }; // dernier contenu écrit dans le magasin
  /** Image du plan ouvert, fournie par l'éditeur. */
  Plans.apercu = () => '';

  Plans.disponible = () => !!magasin;
  /** Vrai si le plan ouvert est à l'abri, images à décalquer comprises. */
  Plans.enregistre = () => M.garde === 'tout' || (!!magasin && ecritOk);
  Plans.liste = () => [...fiches.values()].sort((a, b) => b.date - a.date);

  // les écritures passent l'une après l'autre
  let file = Promise.resolve();
  const enFile = (f) => (file = file.then(f, f));
  const total = () => M.state.levels.reduce((s, lv, i) => s + M.totalArea(i), 0);

  /** Écrit le plan ouvert dans le magasin. avecApercu : refait aussi son image. */
  Plans.sauver = (avecApercu) => enFile(async () => {
    clearTimeout(minuterie);
    if (!magasin) return;
    const id = M.planId, texte = M.exportJSON(), change = id !== ecrit.id || texte !== ecrit.texte, avant = fiches.get(id);
    const f = {
      id, nom: M.state.name, date: M.gardeLe, modif: change || !avant ? M.gardeLe : avant.modif, surface: total(),
      meubles: M.state.levels.reduce((n, lv) => n + lv.furniture.length, 0), apercu: avecApercu || !avant ? Plans.apercu() : avant.apercu,
    };
    try {
      await magasin.ecrire(f, change ? texte : null);
      fiches.set(id, f);
      ecrit = { id, texte };
      ecritOk = true;
    } catch (e) {
      ecritOk = false;
    }
    M.emit('enregistre');
  });
  M.on('garde', () => {
    clearTimeout(minuterie);
    if (magasin) minuterie = setTimeout(Plans.sauver, DELAI);
    M.emit('enregistre');
  });

  // charge un plan sous l'identifiant donné ; en cas d'échec, le plan ouvert reste en place
  function charger(id, fn) {
    const avant = M.planId, etat = M.state, texte = M.exportJSON();
    M.planId = id;
    try {
      fn();
    } catch (e) {
      M.planId = avant;
      if (M.state !== etat) M.importJSON(texte);
      throw e;
    }
  }
  // ouvre un plan gardé, et retient son texte pour ne le réécrire que s'il change
  async function ouvrirId(id) {
    const o = await magasin.lire(id);
    if (!o) throw new Error('Plan introuvable');
    charger(id, () => M.importJSON(o.texte));
    ecrit = { id, texte: M.exportJSON() };
  }

  /**
   * Branche le magasin et retrouve le plan le plus récent.
   * @param {Object} m voir magasin.js @param {boolean} repris vrai si model.js a retrouvé un plan dans localStorage
   */
  Plans.demarrer = async function (m, repris) {
    for (const f of await m.lister()) fiches.set(f.id, f);
    magasin = m;
    const recent = Plans.liste()[0];
    try {
      if (recent && (!repris || recent.date > M.repriseDu)) await ouvrirId(recent.id);
      else if (M.imagesManquantes) {
        // le plan a été gardé sans ses images à décalquer, trop lourdes : elles sont dans le magasin
        const o = await m.lire(M.planId);
        M.imagesManquantes = false;
        M.load(M.state, o ? JSON.parse(o.texte).bgs : {});
      }
    } catch (e) { /* plan abîmé : on garde celui qui est affiché */ }
    await Plans.sauver(true);
  };

  /** Ouvre un plan de la liste, après avoir enregistré celui qui est ouvert. */
  Plans.ouvrir = async function (id) {
    if (id === M.planId) return;
    await Plans.sauver(true);
    await ouvrirId(id);
    await Plans.sauver();
  };
  /** Commence un autre plan. fn le charge (M.load, M.importJSON…) ; l'ancien reste dans la liste. */
  Plans.nouveau = async function (fn) {
    await Plans.sauver(true);
    charger(U.uid(), fn);
    await Plans.sauver(true);
  };
  const lire = async (id) => {
    if (id === M.planId) await Plans.sauver(true);
    return JSON.parse((await magasin.lire(id)).texte);
  };
  /** Copie un plan gardé, rangée juste derrière l'original. Rend l'identifiant de la copie. */
  Plans.dupliquer = async function (id) {
    const o = await lire(id), f = fiches.get(id), nom = o.state.name + ' (copie)';
    o.state.name = nom;
    // juste derrière l'original dans la liste
    const c = Object.assign({}, f, { id: U.uid(), nom, date: f.date - 1 });
    await magasin.ecrire(c, JSON.stringify(o));
    fiches.set(c.id, c);
    return c.id;
  };
  /** Renomme un plan, qu'il soit ouvert ou seulement gardé. */
  Plans.renommer = async function (id, nom) {
    if (id === M.planId) {
      M.state.name = nom;
      M.commit();
      return Plans.sauver();
    }
    const o = await lire(id), f = Object.assign({}, fiches.get(id), { nom });
    o.state.name = nom;
    await magasin.ecrire(f, JSON.stringify(o));
    fiches.set(id, f);
  };
  /** Supprime un plan pour de bon. Si c'est celui qui est ouvert, le plus récent des autres le remplace, ou un plan vide. */
  Plans.supprimer = async function (id) {
    const autre = Plans.liste().find((f) => f.id !== id);
    if (id === M.planId) {
      await file;
      if (autre) await ouvrirId(autre.id);
      else charger(U.uid(), () => M.load(M.blank()));
    }
    await enFile(() => magasin.effacer(id));
    fiches.delete(id);
    await Plans.sauver(true);
  };

  // ------------------------------------------------------------------ fichiers
  /** Texte d'un fichier qui contient ce plan. */
  Plans.fichier = async (id) => JSON.stringify(await lire(id));
  /** Texte d'un fichier qui contient tous les plans, et ce que `plus` y ajoute (voir sauvegarde.js). */
  Plans.toutExporter = async function (plus) {
    const plans = [];
    for (const f of Plans.liste()) plans.push(await lire(f.id));
    return JSON.stringify(Object.assign({ app: FICHIER, version: 1, plans }, plus));
  };
  /**
   * Ajoute à la liste le ou les plans d'un fichier, et ouvre le dernier. Un plan qui y est déjà, à l'identique, n'est pas ajouté deux fois.
   * @returns {Promise<{ajoutes: number, connus: number, refuses: number}>}
   */
  Plans.importer = async function (texte) {
    const o = JSON.parse(texte), plusieurs = !!o && o.app === FICHIER;
    if (!plusieurs || !Array.isArray(o.plans)) {
      await Plans.nouveau(() => M.importJSON(texte));
      return { ajoutes: 1, connus: 0, refuses: 0 };
    }
    const r = { ajoutes: 0, connus: 0, refuses: 0 }, connus = new Set();
    for (const f of Plans.liste()) connus.add(JSON.stringify(await lire(f.id)));
    for (const p of o.plans.slice().reverse()) {
      const t = JSON.stringify(p);
      if (connus.has(t)) r.connus++;
      else {
        try {
          await Plans.nouveau(() => M.importJSON(t));
          r.ajoutes++;
        } catch (e) {
          r.refuses++;
        }
      }
    }
    return r;
  };
})();
