# Maquetto

Un logiciel pour Windows et Mac, pour dessiner son logement en 2D, le visiter en 3D et essayer des meubles à la bonne taille.

**[Télécharger pour Windows](https://github.com/Wicaonith/maquetto/releases/latest/download/Maquetto.exe)** (105 Mo) ·
**[Télécharger pour Mac](https://github.com/Wicaonith/maquetto/releases/latest/download/Maquetto-mac.zip)** ·
[toutes les versions](https://github.com/Wicaonith/maquetto/releases)

![Le plan 2D et la maquette 3D de l'appartement d'exemple](docs/apercu.png)

Le programme n'est pas signé.

- Windows : double-cliquez sur `Maquetto.exe`, sans installation. Le démarrage prend une dizaine de secondes. Si Windows bloque le premier
  lancement, cliquez « Informations complémentaires », puis « Exécuter quand même ».
- Mac (puces Apple et Intel) : ouvrez le zip et glissez Maquetto dans Applications. Au premier lancement, macOS le bloque. Ouvrez Réglages
  système, Confidentialité et sécurité, puis cliquez « Ouvrir quand même ». Si macOS dit que l'application est endommagée, tapez dans le
  Terminal `xattr -cr /Applications/Maquetto.app`.

## Fonctions

- Murs, pièces, portes, fenêtres et baies vitrées, sur plusieurs étages. On tape les cotes au clavier.
- Mesure d'une distance en deux clics, et alerte quand deux meubles se chevauchent ou entrent dans un mur.
- Vue 3D de l'extérieur ou visite à pied.
- Peinture des murs et du plafond, y compris sur une partie de mur (soubassement, bande, diagonale…).
- Un catalogue de plus de 900 meubles redimensionnables. Armoires, cuisines, canapés, lits et bureaux se composent dans le panneau de droite.
- Création de meubles sur mesure, à retrouver dans « Mes meubles » et à exporter dans un fichier.
- Plan à l'échelle en PDF (A4 ou A3), images, et liste des meubles par pièce à imprimer ou à ouvrir dans un tableur.
- En option, création d'un meuble à partir d'une photo, ou d'un plan à partir d'une image, avec Claude. Il faut sa propre clé API.

Les modèles inspirés d'IKEA, Conforama, BUT, Leroy Merlin, Castorama et Decathlon sont simplifiés et leurs dimensions approximatives.
Vérifiez-les avant d'acheter. Maquetto n'est lié à aucune de ces marques.

## Données

Les plans et les meubles restent sur l'ordinateur, dans `%APPDATA%\Maquetto` (Windows) ou `~/Library/Application Support/Maquetto` (Mac). Pour changer de PC, enregistrez votre plan et exportez
« Mes meubles ».

L'import par photo envoie l'image et vos indications à l'API Claude, avec votre clé. Anthropic vous facture chaque analyse. La clé est
chiffrée par le système (Windows, ou le trousseau du Mac).

## Développement

Il faut Node.js 24.

```bash
npm install
npm run app          # ouvre l'application
npm run lint         # vérifie le code (ESLint)
npm test             # tests, avec un seuil de couverture
npm run interface    # clics et saisies dans Chrome ou Edge sans fenêtre
npm run three        # refait vendor/three.bundle.js, après un changement de version de three dans package.json
npm run portable     # fabrique dist/Maquetto.exe
npm run essai        # ouvre dist/Maquetto.exe et le vérifie
npm run mac          # fabrique dist/Maquetto-mac.zip (sur un Mac)
```

On peut aussi ouvrir `index.html` dans un navigateur. Sur GitHub, ESLint, les tests et l'essai de l'interface tournent à chaque envoi sur master.

| Dossier | Contenu |
| --- | --- |
| `js/` | Plan 2D, vue 3D, catalogue et interface |
| `app/` | Application de bureau (Electron) |
| `lib/` | Appel à Claude, commun à l'application et au serveur |
| `test/` | Tests |
| `tools/` | Essais de l'application et de l'interface, notes de version, serveur local |
| `vendor/` | [three.js](https://threejs.org), sous licence MIT |

Dans `js/`, les fichiers `editor2d*.js` sont le plan 2D, `ui-*.js` les panneaux et les fenêtres, `formes-*.js` les dessins 3D des meubles et
`cat-*.js` les listes de modèles. `reglages.js` contient ce que partagent les meubles réglables. L'ordre de chargement est dans `index.html`.

### Publier une version

Sur GitHub, *Actions → release → Run workflow*, puis choisir correctif, mineure ou majeure. Le workflow fabrique `Maquetto.exe` et `Maquetto-mac.zip`, les essaie,
pose le tag et publie la version. Les notes reprennent les commits `feat`, `fix` et `perf`. « Essai à blanc » fait tout sauf publier. Ne pas
changer la version de `package.json` à la main.

### Mettre en ligne

`npm start` sert le site sur le port 5173. Avec la variable `ANTHROPIC_API_KEY`, les visiteurs peuvent importer des photos avec votre clé,
sans la voir et avec une limite par jour. Les réglages sont en haut de [`server.js`](server.js).

`js/cle-protegee.js` sert à fournir une clé protégée par un mot de passe. Il n'est pas dans le dépôt et ne doit pas être publié.
