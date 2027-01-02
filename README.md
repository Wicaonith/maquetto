# Maquetto

Dessinez votre logement en 2D, visitez-le en 3D et essayez des meubles à la bonne taille. Pour Windows et Mac.

**[Télécharger pour Windows](https://github.com/Wicaonith/maquetto/releases/latest/download/Maquetto.exe)** (105 Mo) ·
**[Télécharger pour Mac](https://github.com/Wicaonith/maquetto/releases/latest/download/Maquetto-mac.zip)** (220 Mo) ·
[toutes les versions](https://github.com/Wicaonith/maquetto/releases)

![Le plan 2D et la maquette 3D de l'appartement d'exemple](docs/apercu.png)

## Installer

Le programme n'est pas signé : Windows et macOS demandent une confirmation au premier lancement.

- Windows : double-cliquez sur `Maquetto.exe`, sans installation. Le démarrage prend une dizaine de secondes. Si Windows bloque le premier
  lancement, cliquez « Informations complémentaires », puis « Exécuter quand même ».
- Mac (puces Apple et Intel) : ouvrez le zip et glissez Maquetto dans Applications. Au premier lancement, macOS le bloque. Ouvrez Réglages
  système, Confidentialité et sécurité, puis cliquez « Ouvrir quand même ». Si macOS dit que l'application est endommagée, tapez dans le
  Terminal `xattr -cr /Applications/Maquetto.app`.

## Fonctions

- Murs, pièces, portes, passages, fenêtres et baies vitrées, sur plusieurs étages. On tape les cotes au clavier, d'axe en axe ou de mur à mur.
- Plan à décalquer : on importe l'image d'un plan, on règle son échelle et on trace les murs par-dessus.
- Escaliers droits, tournants ou en colimaçon. La trémie suit leur forme et des garde-corps la ferment à l'étage. Sous-pentes et fenêtres de toit.
- Surface totale et surface loi Carrez de chaque pièce. La seconde laisse de côté les marches et ce qui a moins de 1,80 m de plafond.
- Mesure d'une distance en deux clics, et alerte quand deux meubles se chevauchent ou entrent dans un mur.
- Prises, interrupteurs, lampes et tableau électrique, avec leur symbole sur le plan.
- Arrivées d'eau, évacuations et gaz, de la même façon.
- Tuyaux d'eau et de gaz, évacuations, gaines de ventilation, conduits et goulottes, droits ou coudés, au diamètre voulu. Le PDF en donne la longueur.
- Évacuations enterrées et regards : en pointillés sur le plan, avec le sens de l'écoulement, la pente et la profondeur.
- Notes sur le plan, avec une flèche au besoin.
- Vue 3D de l'extérieur ou visite à pied. Les murs arrêtent et les escaliers se montent.
- Le vrai soleil dans la 3D, selon la ville, le jour et l'heure, et les heures où chaque pièce en a.
- Visite guidée au premier lancement, à revoir depuis l'aide. La touche « ? » ouvre l'aide, avec tous les raccourcis.
- Peinture des murs et du plafond, y compris sur une partie de mur (bande, moitié, diagonale…).
- Onze papiers peints, dont on choisit les couleurs et la taille du motif. Soubassements moulurés, lames de bois et plinthes, qui s'arrêtent aux portes et
  peuvent suivre un escalier.
- Un catalogue de plus de 900 meubles redimensionnables, où l'on cherche par nom, par pièce ou par enseigne. Armoires, cuisines, canapés, lits et
  bureaux se composent dans le panneau de droite.
- Matériel informatique et multimédia : écrans, ordinateurs, claviers, imprimantes, réseau, son, projection.
- Matériel de sport et jeux : appareils de musculation et de cardio, bancs, haltères, ping-pong, baby-foot, billard.
- Un rond autour du meuble pour le tourner sur le plan, une flèche au-dessus de lui pour le monter ou le descendre en 3D.
- Étagères murales avec équerres au choix, à crémaillère ou d'angle.
- Sélection de plusieurs meubles pour les aligner, les répartir, les grouper ou les copier d'un plan à l'autre.
- « Mes groupes », pour reposer d'un clic une table et ses chaises.
- Autant de plans qu'on veut dans « Mes plans », enregistrés tout seuls. On peut dupliquer un plan pour essayer un autre aménagement.
- Deux plans côte à côte, en 2D ou en 3D, avec la liste de ce qui a été déplacé, changé, ajouté ou retiré.
- Création de meubles sur mesure, à retrouver dans « Mes meubles » et à exporter dans un fichier.
- Plan à l'échelle en PDF (A4 ou A3), avec les quantités de l'électricité et de la plomberie pour un artisan. Le même fichier
  peut réunir tous les étages et plusieurs plans : meublé, murs seuls, électricité, plomberie, ou les deux réseaux ensemble.
- Un mur vu de face avec ses meubles, ses prises et leurs cotes, en image ou à l'échelle. Le PDF peut prendre tous ceux d'une pièce.
- Images du plan et de la 3D, et liste des meubles par pièce à imprimer ou à ouvrir dans un tableur.
- En option, création d'un meuble à partir d'une photo, ou d'un plan à partir d'une image, avec Claude. Il faut sa propre clé API.

Les modèles inspirés d'IKEA, Conforama, BUT, Leroy Merlin, Castorama et Decathlon sont simplifiés et leurs dimensions approximatives.
Vérifiez-les avant d'acheter. La surface loi Carrez est une estimation : pour une vente,
faites mesurer. Les symboles d'électricité et de plomberie sont ceux qu'on voit d'habitude, et Maquetto ne vérifie aucune norme. Maquetto n'est lié à aucune de ces marques.

## Données

Les plans et les meubles restent sur l'ordinateur, dans `%APPDATA%\Maquetto` (Windows) ou
`~/Library/Application Support/Maquetto` (Mac). Ils ne partent nulle part.
Mettre Maquetto à jour n'y touche pas.

L'application en fait aussi une copie par jour dans `Documents/Maquetto`. Elle garde les dix dernières, et une par mois sur un an. Ça se
désactive dans « Mes plans ».

Pour changer d'ordinateur ou garder une copie ailleurs : « Mes plans », puis « Tout copier dans un fichier ». Ce
fichier prend aussi « Mes meubles » et « Mes groupes ». « Ouvrir un fichier… » le reprend, comme une copie automatique, sans rien remplacer.

Au démarrage, l'application demande à GitHub le numéro de la dernière version, pour proposer la mise à jour. Elle n'envoie rien sur vous ni
sur vos plans. Ça se désactive au bas de l'aide.

L'import par photo envoie l'image et vos indications à l'API Claude, avec votre clé. Anthropic vous facture chaque analyse. La clé est
chiffrée par le système (Windows, ou le trousseau du Mac).

## Développement

Il faut Node.js 24. On peut aussi ouvrir `index.html` dans un navigateur, sans rien installer.

```bash
npm install
npm run app          # ouvre l'application
npm run lint         # vérifie le code et la taille des fonctions (ESLint)
npm run types        # vérifie les types du serveur et de l'application de bureau (TypeScript)
npm test             # teste les calculs, avec un seuil de couverture
npm run interface    # clique, tape et glisse dans Chrome ou Edge, sans fenêtre
```

GitHub lance ces quatre vérifications à chaque envoi sur `master`, et vérifie que le dessin d'aucun meuble n'a changé.
Une fois par mois, il propose les mises à jour des paquets dans une demande de fusion. three.js et esbuild n'en font pas partie :
ils se mettent à jour à la main, avec `npm run three`.

Le format des plans, le rôle de chaque fichier, les règles d'écriture et la façon d'ajouter un meuble ou un réglage sont dans
**[Comment Maquetto est fait](docs/architecture.md)**.

| Dossier | Contenu |
| --- | --- |
| `js/`, `css/` | Plan 2D, vue 3D, catalogue et interface |
| `app/` | Application de bureau (Electron) |
| `lib/` | Appel à Claude, copies automatiques, recherche d'une nouvelle version |
| `test/` | Tests des calculs, référence du dessin des meubles |
| `tools/` | Essais de l'application et de l'interface, empreinte du catalogue, notes de version, serveur local, recette de three.js |
| `vendor/` | [three.js](https://threejs.org), sous licence MIT |

Autres commandes :

```bash
npm run portable     # fabrique dist/Maquetto.exe
npm run essai        # ouvre dist/Maquetto.exe et le vérifie
npm run essai:code   # même vérification sur le code, sans fabriquer l'application
npm run mac          # fabrique dist/Maquetto-mac.zip (sur un Mac)
npm run three        # refait vendor/three.bundle.js, après un changement de version de three dans package.json
npm run empreinte    # vérifie que le dessin d'aucun meuble n'a changé ; avec -- --noter, accepte un changement voulu
```

### Publier une version

Sur GitHub, *Actions → release → Run workflow*, puis choisir correctif, mineure ou majeure. Le workflow fabrique
`Maquetto.exe`, l'essaie, pose le tag et publie la version. `Maquetto-mac.zip` s'y ajoute dès que GitHub a un Mac libre ; s'il n'en
trouve pas, cliquer *Re-run failed jobs*. Les notes reprennent les commits `feat`, `fix` et `perf`. « Essai à blanc » fait tout
sauf publier. Ne pas changer la version de `package.json` à la main.

### Mettre en ligne

`npm start` sert le site sur le port 5173. Avec la variable `ANTHROPIC_API_KEY`, les visiteurs peuvent importer des photos avec votre clé,
sans la voir et avec une limite par jour. Les réglages sont en haut de [`server.js`](server.js).

`js/cle-protegee.js` sert à fournir une clé protégée par un mot de passe. Il n'est pas dans le dépôt et ne doit pas être publié.

## Licence

[MIT](LICENSE) : vous pouvez utiliser, modifier et partager Maquetto, en gardant la mention de son auteur. Les noms de marques cités
appartiennent à leurs propriétaires.
