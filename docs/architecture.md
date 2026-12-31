# Comment Maquetto est fait

Pour modifier le code sans tout relire. Les commandes sont dans le [README](../README.md#développement).

## En bref

- Des scripts ordinaires, sans module ni étape de fabrication : `index.html` s'ouvre d'un double-clic. Chaque fichier est une fonction fermée
  qui range ce qu'elle partage dans `window.S3D`.
- L'ordre de chargement est celui de `index.html`. Les tests le lisent aussi : un nouveau fichier ne s'ajoute qu'à cet endroit.
- three.js est dans `vendor/three.bundle.js`, refait par `npm run three`. Rien ne vient d'Internet : seul l'import par photo a besoin d'une connexion.
- L'application de bureau (`app/`) affiche la même page dans Electron. Elle ajoute la clé Claude chiffrée et les appels à Claude.

## Du clic à l'écran

`S3D.Model` (`js/model.js` et `js/model-*.js`) contient le plan. Tout le monde le lit et le modifie directement, puis prévient :

| Appel | Effet |
| --- | --- |
| `M.commit()` | Changement fini : recolle les murs, recalcule les pièces, enregistre, ajoute une étape à l'historique |
| `M.touch()` | Pendant un glisser : recalcule et redessine, sans enregistrer ni toucher à l'historique |
| `M.select({ kind, id })` | Change la sélection. `kind` : `wall`, `opening`, `furniture`, `room`, ou `multi` avec `ids` pour plusieurs meubles |

Pour les meubles, passer plutôt par `M.selFurn()` et `M.selectFurn(ids)` (`selection.js`), qui marchent pour un seul comme pour plusieurs.

Le modèle émet alors un signal (`M.on('change', …)`), et le plan 2D, la vue 3D et les panneaux se mettent à jour. Autres signaux : `select`,
`level`, `load`, `history`, `tool`, `viewmode`, `soleil`, `cursor`, `garde` et `enregistre` (écriture du plan).

`M.derived` contient ce qui se calcule : les jonctions des murs (`joints`) et les pièces (`rooms`). Rien de tout ça n'est enregistré.

## Unités et repères

- Le modèle est en **mètres** et en degrés. L'interface affiche des **centimètres**.
- Plan : `x` vers la droite, `y` vers le bas de l'écran. En 3D, `y` du plan devient `z`, et `y` est la hauteur.
- Un meuble est dessiné autour de son centre, posé au sol : largeur en `x`, profondeur en `z`, dos du côté `-z`, hauteur en `y`.
- Les côtés d'un mur s'appellent `L` et `R`, vus depuis son bout `a` en regardant son bout `b`, sur un repère où `y` monte.
  À l'écran, `L` est donc à droite quand on va de `a` vers `b`. `M.derived.joints.get(id).n` pointe toujours vers `L`.

## Où sont gardés les plans

Chaque `M.commit()` écrit le plan ouvert dans `localStorage`, sur-le-champ. Moins d'une seconde après, `plans.js` l'écrit aussi dans IndexedDB
(`magasin.js`), avec les autres plans. La première écriture survit à une fermeture brutale, la seconde n'a pas de limite de place : les images à
décalquer n'entrent pas toujours dans `localStorage`. Au démarrage, la plus récente des deux gagne. `Plans.enregistre()` dit si le plan est à l'abri.

L'application de bureau écrit en plus une copie par jour dans Documents. `sauvegarde.js` décide quand et donne le texte, `lib/copies.js` écrit le
fichier et range les anciens. La page ne choisit ni le dossier ni le nom. Pour un essai, la variable `MAQUETTO_COPIES` donne un autre dossier.

Pour charger un autre plan, passer par `UI.nouveauPlan(fn)` ou `Plans.ouvrir(id)`. Un `M.load` seul remplace le plan ouvert.

## Le fichier d'un plan

Un fichier de plan est du JSON, et le même texte sert dans IndexedDB. Le nom `simu3d` est celui des débuts : les plans déjà enregistrés le portent, il ne faut pas le changer.

```jsonc
{
  "app": "simu3d", "version": 1,
  "state": {
    "name": "Mon appartement", "cur": 0,           // cur : niveau affiché
    "settings": { "wallThickness": 0.15, "grid": 0.05 /* … */ },
    "custom": [],                                    // meubles sur mesure utilisés par ce plan
    "levels": [{
      "id": "…", "name": "Rez-de-chaussée", "height": 2.5,
      "walls": [{ "id": "…", "a": { "x": 0, "y": 0 }, "b": { "x": 4, "y": 0 }, "t": 0.15, "h": 2.5, "colorL": "#f4f1ea", "colorR": "#f4f1ea" }],
      "openings": [{ "id": "…", "wall": "…", "kind": "door", "pos": 1.2, "w": 0.87, "h": 2.04, "sill": 0, "hinge": "a", "swing": 1 }],
      "furniture": [{ "id": "…", "type": "sofa3", "x": 2, "y": 1, "rot": 90, "w": 2.2, "d": 0.95, "h": 0.8, "elev": 0, "color": "#8d969c", "opt": {}, "groupe": "…" }],
      "notes": [{ "id": "…", "x": 1, "y": 3, "texte": "Gaine ici", "taille": "normale", "fond": "#fff3b8", "fx": 0.2, "fy": 3 }],
      "rooms": [{ "x": 2, "y": 2, "name": "Séjour", "floor": "parquet", "floorColor": "#c49a6c" }]
    }]
  },
  "bgs": {}                                          // images à décalquer, par niveau
}
```

- `a` et `b` sont sur l'**axe** du mur. Deux murs se touchent quand un bout a les mêmes coordonnées.
- `pos` est la distance entre le bout `a` du mur et le milieu de l'ouverture.
- `fx` et `fy` sont la pointe de la flèche d'une note. Sans flèche, ils sont absents.
- Les pièces se déduisent des murs. `rooms` ne garde que leur nom et leur style, avec un point qui est à l'intérieur.
- Un réglage absent d'un ancien fichier prend sa valeur par défaut (`sanitize`, dans `model.js`). Un nouveau champ doit donc rester facultatif.

## Les fichiers

| Fichiers | Rôle |
| --- | --- |
| `util.js` | Géométrie, nombres, couleurs, création d'éléments de page |
| `model.js`, `model-*.js` | Le plan : état, historique, niveaux, puis murs, pièces, requêtes et éditions |
| `peinture.js`, `habillage.js` | Les parties peintes des murs, leur papier peint et leur soubassement |
| `catalog.js`, `symboles.js`, `textures.js`, `papiers.js` | Déclaration des meubles, symboles du plan, sols, motifs des papiers peints |
| `reglages.js`, `formes-*.js`, `gammes.js` | Dessins 3D des meubles et leurs réglages |
| `cat-*.js`, `filtres.js` | Listes de modèles, recherche |
| `cat-elec.js`, `cat-eau.js`, `cat-tuyaux.js` | Rubriques Électricité et Plomberie, leurs symboles, et les tuyaux |
| `notes.js` | Notes sur le plan |
| `selection.js` | Sélection de meubles, groupes, copier-coller |
| `groupes.js` | « Mes groupes » |
| `plans.js`, `magasin.js` | « Mes plans » et leur enregistrement |
| `sauvegarde.js` | Tout dans un fichier, copie automatique |
| `assemblage.js`, `biblio.js` | Meubles faits de pièces simples, « Mes meubles » |
| `chevauchements.js`, `hauteur.js`, `inventaire.js`, `impression.js` | Alertes, hauteur de pose, liste des meubles, PDF |
| `visite.js` | Visite à pied : murs, escaliers, étages |
| `comparaison.js` | Différences entre deux plans |
| `face.js` | Mur vu de face : ce qui est contre lui, ses cotes, sa place sur la feuille |
| `soleil.js` | Place du soleil, pièces éclairées, toit qui l'arrête |
| `editor2d*.js` | Plan 2D. État commun dans `E.base.etat` |
| `view3d*.js` | Vue 3D. État commun dans `V.base.etat` |
| `ui*.js` | Panneaux, fenêtres, menus. La visite guidée est dans `ui-accueil.js` |
| `meuble-photo.js`, `plan-image.js` | Demande envoyée à Claude, lecture d'un plan |
| `main.js` | Démarrage, appartement d'exemple, raccourcis clavier |

Les gros ensembles sont coupés en plusieurs fichiers. Le premier (`model.js`, `editor2d.js`, `view3d.js`, `ui-base.js`) crée un objet `base`, les
suivants y ajoutent leurs fonctions.

## Les outils partagés

Avant d'écrire une petite fonction d'aide, regarder si elle existe :

| Où | Ce qu'on y trouve |
| --- | --- |
| `S3D.U` (`util.js`) | Points, vecteurs, polygones, cotes écrites à la française, couleurs, `U.el` pour créer un élément de page |
| `C.atelier`, pour la 3D (`catalog.js`) | `mat`, `box`, `cyl`, `ball`, `tube`, `legs` : matières et pièces simples |
| `C.atelier`, pour le plan (`symboles.js`) | `ln`, `ell`, `rr`, `contour`, `rectangle`, `pointilles`, `emprise` : traits, contours, pointillés |
| `C.atelier`, pour les réglages (`reglages.js`) | `listeDeChoix`, `reglable`, `symboleRegle`, `decoupe` |
| `UI.base` (`ui-base.js`) | `$`, `ligne`, `ligneHaute`, `avecUnite`, `bouton` pour les formulaires, `lire` et `garder` pour ce qui reste sur l'ordinateur |
| `S3D.UI` | `toast`, `modal`, `champs` (champs de nombre, de texte, de choix), `posable` (vignette à glisser sur le plan) |

## Écrire du code

- Les noms et les commentaires nouveaux sont en français. Les noms anglais déjà là (`M.commit`, `E.setTool`…) restent : d'autres fichiers
  les appellent.
- Une phrase au-dessus d'une fonction dit ce qu'elle fait ou ce qu'elle rend, sauf quand son nom suffit. Une fonction appelée depuis un autre
  fichier a un bloc `/** … */` avec ses paramètres.
- `npm run lint` refuse, dans le code de l'application, une fonction de plus de 60 lignes, de plus de 15 embranchements ou de plus de
  4 niveaux d'imbrication. Quand une fonction grossit, en sortir un morceau qui porte un nom.
- Le code qui tourne hors de la page (`server.js`, `app/`, `lib/`, et `js/meuble-photo.js` qu'ils chargent) écrit ses types dans ses
  commentaires : `@param`, `@returns`, `@type`. `npm run types` les vérifie avec TypeScript, sans rien compiler, et refuse un paramètre sans
  type. La demande envoyée à Claude y est comparée aux types du SDK.
- Une suite de `if` sur un genre ou un outil devient une table, une fonction par cas : `GLISSER` et `SAISIR` dans `editor2d-souris.js`,
  `ZONE` dans `formes-pax.js`, `DESSIN_TETE` dans `formes-lit.js`.
- Un dessin de meuble long se coupe en parties (pour un lit : `tete`, `dessous`, `couchage`). Elles reçoivent le même objet `k`, qui porte le
  groupe three.js, les réglages, les mesures et les matières.
- Le dessin d'un modèle ne change pas sans raison : les plans déjà faits l'utilisent. En découpant, garder l'ordre de création des pièces
  et les mêmes mesures. `npm run empreinte` le vérifie.

## Le soleil

`soleil.js` calcule où il est, `view3d-soleil.js` éclaire la scène, `ui-soleil.js` tient le panneau. `settings.nord` (0 en haut du plan, 90 à droite)
et `settings.ville` sont gardés avec le plan. Sans `nord`, le plan n'a pas de flèche.

Ce que la 3D ne montre pas doit quand même faire de l'ombre : murs masqués, étage du dessus, plafonds. `montrer(objet, vu)` les rend transparents
au lieu de les retirer, et `So.toit(i)` donne les plafonds et les pentes, percés des trémies et des fenêtres de toit (`toiture: true`).

## Un mur vu de face

`F.lire(mur, côté)` (`face.js`) donne ce qu'il porte, en mètres depuis son coin bas gauche. `V.face` (`view3d-face.js`) en fait l'image avec le moteur
de la 3D, sans perspective, puis trace un trait entre deux morceaux différents. `E.dessinerFace` (`editor2d-face.js`) y ajoute les cotes, à l'écran
comme sur le PDF. Sans 3D, les meubles sont de simples cadres.

## Lire un plan sans l'ouvrir

`M.lirePlan(texte)` lit un autre plan, et `M.avecPlan(plan, fn)` fait `fn` comme s'il était ouvert : tout ce qui lit `M` marche tel quel. `fn` ne doit ni
attendre, ni modifier le plan. La comparaison s'en sert pour dessiner les deux plans avec le même éditeur et le même moteur 3D, l'un après l'autre.

## Ajouter un meuble

Le plus simple est une ligne dans une gamme (`cat-ikea.js`, `cat-enseignes.js`…), avec une forme de `gammes.js`. Pour une forme nouvelle, on
déclare le modèle avec `def`, par exemple dans `cat-sejour.js` :

```js
const { def, box, legs, mat } = C.atelier;

// identifiant, nom, rubrique, largeur, profondeur, hauteur (en mètres), reste de la fiche
def('banc_simple', 'Banc simple', 'salon', 1.2, 0.35, 0.45, {
  c1: '#c19a6b', labels: ['Bois'], sym: 'table',
  // g : groupe three.js à remplir ; o : { w, d, h, c1, c2, opt }, la taille voulue, pas celle de la fiche
  build: (g, o) => {
    const m = mat(o.c1, 0.7);
    box(g, o.w, 0.04, o.d, 0, o.h - 0.04, 0, m); // largeur, hauteur, profondeur, puis x, bas, z
    legs(g, o.w, o.d, o.h - 0.04, m, 0.06, 0.02);
  },
});
```

- `sym` est le symbole sur le plan, pris dans `symboles.js`.
- L'identifiant est écrit dans les plans : **ne jamais le changer**. Dans les gammes, il vient du nom du modèle, qui ne se change donc pas non plus.
- Un modèle dont on ne veut plus passe dans `cat-retires.js` : il disparaît du catalogue, et les plans qui l'utilisent restent entiers.
- `wall: true` : l'objet se tourne dos au mur. `plafond: true` : il se pose au plafond et le suit. `reseau: 'elec'` ou `'eau'` : il se dessine par-dessus les
  murs, se choisit par son symbole, et ne compte ni comme meuble ni comme chevauchement.
- `bas(f, haut)` : parties du sol, dans le repère du meuble, où il reste moins de `haut` sous lui. Elles ne comptent pas dans la surface loi
  Carrez. Les escaliers et la sous-pente l'ont. `dessous(f, q)` est la hauteur sous une pente, pour s'y baisser pendant la visite.
- `test/catalogue.test.js` vérifie tout seul que chaque modèle se construit et tient dans ses dimensions.
- Le modèle ajouté, `npm run empreinte -- --noter` écrit sa ligne dans la référence des dessins (voir « Les tests »).

## Ajouter un réglage à un meuble

Un réglage est une ligne dans `params`. Il apparaît dans le panneau, et sa valeur arrive dans `o.opt`.

```js
params: [
  { k: 'pied', label: 'Hauteur des pieds', min: 5, max: 40, def: 0.12 },                        // longueur : en mètres, bornes en cm
  { k: 'dossier', label: 'Dossier', type: 'check', def: false },                                // case à cocher
  { k: 'style', label: 'Style', type: 'choix', options: [['droit', 'Droit'], ['rond', 'Rond']], def: 'droit',
    si: (q) => q.dossier },                                                                      // affiché seulement si…
],
```

Pour un meuble qui existait sans réglages, passer par `reglable(params, ancien, dessiner)` (`reglages.js`). Tant que personne n'y touche, il garde
son dessin d'origine : les plans déjà faits ne changent pas.

## Les tests

- `npm test` charge le code dans Node, sans navigateur : modèle, catalogue, calculs. Les fichiers de calcul doivent rester couverts à 100 % des lignes.
- `npm run interface` ouvre la vraie page dans Chrome ou Edge et y clique. Un essai est une ligne dans `ESSAIS` (`tools/essai-interface.js`).
- `npm run essai:code` ouvre l'application de bureau depuis le code, avec un dossier de données jetable et un faux service Claude : 3D,
  catalogue, plan rouvert, import par photo, copie automatique. `npm run essai` fait le même contrôle sur `dist/Maquetto.exe` ; la publication
  le joue avant de publier.
- `npm run lint` cherche les variables oubliées et les noms inconnus, et refuse les fonctions trop longues (voir « Écrire du code »).
- `npm run types` vérifie les types de `server.js`, `app/` et `lib/`. Les réglages sont dans `tsconfig.json`.
- `npm run empreinte` construit chaque meuble du catalogue, avec chaque valeur de chacun de ses réglages, et compare ses pièces 3D, son symbole
  de plan et sa fiche à la référence `test/dessin-des-meubles.json`. Il nomme les modèles dont le dessin a bougé. Compter deux minutes.
  GitHub le lance à chaque envoi. Quand le changement est voulu (meuble ajouté, forme retouchée), `npm run empreinte -- --noter` réécrit la
  référence, à envoyer avec le changement.
- Pour voir ce qui a bougé dans un modèle : `npm run empreinte -- empreinte-avant.json` avant de toucher au code, la même commande avec
  `empreinte-apres.json` après, puis `npm run empreinte -- empreinte-avant.json empreinte-apres.json` nomme les variantes changées.
  `--detail "identifiant|variante"` montre tout ce qui est relevé pour l'une d'elles.
  Avec `--paires "^lit$"`, il relève à la place toutes les combinaisons de deux réglages, pour un modèle sur huit de la famille.
- Une fonction de calcul a sa place dans un fichier sans page ni canvas, pour pouvoir être testée. `impression.js` et `editor2d-impression.js` en
  sont un exemple.
