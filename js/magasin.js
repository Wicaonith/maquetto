/* Rangement des plans dans le navigateur ou l'application (IndexedDB). Il a bien plus de place que localStorage, mais répond plus tard.
   Deux tiroirs : les fiches (nom, date, aperçu), lues d'un coup pour la liste, et les plans complets, lus un par un. */
(function () {
  'use strict';
  const S3D = window.S3D;

  const attendre = (req) => new Promise((ok, ko) => {
    req.onsuccess = () => ok(req.result);
    req.onerror = () => ko(req.error);
  });
  // une opération sur les deux tiroirs, finie quand tout est écrit
  const faire = (db, mode, f) => new Promise((ok, ko) => {
    const t = db.transaction(['fiches', 'plans'], mode), r = f(t.objectStore('fiches'), t.objectStore('plans'));
    t.oncomplete = () => ok(r && r.result);
    t.onerror = t.onabort = () => ko(t.error);
  });

  /** @returns {Promise<{lister, lire, ecrire, effacer}>} échoue si le stockage est bloqué */
  S3D.ouvrirMagasin = async function () {
    const req = window.indexedDB.open('maquetto', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('fiches', { keyPath: 'id' });
      req.result.createObjectStore('plans', { keyPath: 'id' });
    };
    const db = await attendre(req);
    return {
      lister: () => faire(db, 'readonly', (fiches) => fiches.getAll()),
      lire: (id) => faire(db, 'readonly', (fiches, plans) => plans.get(id)),
      // texte absent : seule la fiche change
      ecrire: (fiche, texte) => faire(db, 'readwrite', (fiches, plans) => {
        fiches.put(fiche);
        if (texte != null) plans.put({ id: fiche.id, texte });
      }),
      effacer: (id) => faire(db, 'readwrite', (fiches, plans) => {
        fiches.delete(id);
        plans.delete(id);
      }),
    };
  };
})();
