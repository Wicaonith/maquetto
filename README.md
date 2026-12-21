# Maquetto

Maquetto — dessinez votre logement en plan 2D, visitez-le en 3D et testez votre déco avec des meubles à vos mesures. Application Windows (Electron, three.js), tout en local, avec import optionnel de meubles et de plans par photo grâce à Claude (votre propre clé API).

![Le plan 2D et la maquette 3D de l'appartement d'exemple](docs/apercu.png)

## Ce que ça fait

- **Le plan** : murs, pièces, portes, fenêtres et baies vitrées, sur plusieurs étages. Les cotes se tapent directement.
- **La 3D** : la maquette vue de dehors, ou la visite à hauteur d'yeux.
- **La peinture** : chaque face de mur, le plafond, ou seulement une partie d'un mur (soubassement, moitié, bande, rectangle, diagonale).
- **Les meubles** : un catalogue de formes redimensionnables, et un atelier pour créer les siens. Ils restent dans « Mes meubles »,
  communs à tous les plans, et s'exportent dans un fichier.
- **L'import par photo** (facultatif) : un meuble modélisé pièce par pièce d'après une photo, ou un plan d'après une image. Le résultat est une proposition à vérifier.

Les modèles inspirés de gammes du commerce (IKEA, Conforama, BUT, Leroy Merlin, Castorama, Decathlon) ont des formes simplifiées et des
dimensions approximatives, à vérifier avant un achat. Maquetto n'est lié à aucune de ces enseignes.
Maquetto n'est affilié à aucune marque.

## L'application

**[Télécharger la dernière version](https://github.com/Wicaonith/maquetto/releases/latest/download/Maquetto.exe)** (Windows, 105 Mo) ·
[toutes les versions](https://github.com/Wicaonith/maquetto/releases)

Un seul fichier, `Maquetto.exe`, à double-cliquer : rien à installer. L'ouverture prend une dizaine de secondes. Le programme n'est pas signé :
au premier lancement, Windows peut demander une confirmation (« Informations complémentaires », puis « Exécuter quand même »).

Les plans et la clé sont rangés dans le profil Windows de l'utilisateur (`%APPDATA%\Maquetto`), pas à côté du fichier. Pour changer
d'ordinateur, enregistrez le plan et exportez « Mes meubles ».

## Vos données

Les plans et les meubles restent sur l'ordinateur : ni compte, ni serveur. Seul l'import par photo envoie quelque chose : l'image réduite
et les indications saisies partent vers l'API Claude, avec votre clé, et chaque analyse vous est facturée par Anthropic. Dans
l'application, la clé est chiffrée par Windows.

## Démarrer depuis les sources

Prérequis : Node.js 24.

```bash
npm install
npm run app          # l'application
npm run portable     # la version portable, dans dist/Maquetto.exe
```

`index.html` s'ouvre aussi directement dans un navigateur, sans rien installer.

## Publier une version

Sur GitHub, *Actions → release → Run workflow* : choisir le numéro à avancer (correctif, mineure ou majeure). La pipeline fabrique
`Maquetto.exe`, l'ouvre et l'essaie, puis pose le tag et publie la Release. Les notes viennent des commits `feat`, `fix` et `perf`.
« Essai à blanc » fait tout sauf publier. La version de `package.json` ne se change pas à la main.

`npm test` vérifie les calculs (murs, pièces, surfaces, cotes, enregistrement, bibliothèque, appel à Claude) : toutes leurs lignes doivent
être exécutées, sinon il échoue. `npm run essai` lance le contrôle de l'application sur ce PC, après `npm run portable`.

## Mettre en ligne (facultatif)

`npm start` sert le site sur le port 5173. Avec la variable `ANTHROPIC_API_KEY`, il relaie les imports par photo sans montrer la clé aux
visiteurs, dans la limite d'un quota par jour. Les réglages sont décrits en tête de [`server.js`](server.js).

`js/cle-protegee.js` est absent du dépôt : il ne sert qu'à fournir une clé verrouillée par mot de passe, et ne doit pas être publié.

## Où se trouve quoi

| Dossier | Contenu |
| --- | --- |
| `js/` | L'éditeur : modèle, plan 2D, vue 3D, catalogue, bibliothèque, interface |
| `app/` | L'application Windows (Electron) |
| `lib/` | L'appel à Claude, partagé par l'application et le serveur |
| `test/` | Les tests des calculs et du serveur en ligne |
| `vendor/` | [three.js](https://threejs.org), sous licence MIT |

Dans `js/`, le début du nom dit le rôle du fichier : `ui-*.js` pour les panneaux et les fenêtres, `formes-*.js` pour les dessins 3D des
meubles, `cat-*.js` pour les listes de modèles. `reglages.js` regroupe ce que partagent les meubles réglables. `index.html` donne
l'ordre de chargement.
