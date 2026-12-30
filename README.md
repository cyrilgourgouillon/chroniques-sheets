# Chroniques

Des outils de jeu de rôle qui vivent dans le navigateur. Ni compte, ni serveur : tout reste chez la personne qui joue, et tout marche hors ligne. L’interface est en français et en anglais, et suit d’abord la langue du navigateur.

| | | |
| --- | --- | --- |
| **[Chroniques Sheets](#chroniques-sheets)** | La fiche de personnage, avec ses jets, ses repos et sa table de compagnons. | [Ouvrir](https://cyrilgourgouillon.github.io/chroniques-sheets/) |
| **[Chroniques Dice](#chroniques-dice)** | Une boîte à dés 3D, sans fiche, pour lancer tout de suite. | [Ouvrir](https://cyrilgourgouillon.github.io/chroniques-sheets/dice/) |
| **[Chroniques Portraits](#chroniques-portraits)** | Des portraits et des jetons en pixels, pour tous ceux qu’on croise en chemin. | [Ouvrir](https://cyrilgourgouillon.github.io/chroniques-sheets/portraits/) |
| **[Les plugins Obsidian](#dans-obsidian)** | Les mêmes dés et les mêmes visages, dans les notes. | À fabriquer |

## Chroniques Sheets

![La fiche d’Isolde, barde de niveau 7, sur ordinateur et sur téléphone](docs/images/fiche.webp)

Toute la fiche tient sur une page : points de vie, défenses, caractéristiques, compétences, attaques, sorts, sac, quêtes et notes. Une forme de dé se lance, un rond se dépense, un nom s’ouvre, et chaque chose se modifie là où elle se lit.

- **Plusieurs personnages**, enregistrés à mesure, exportés et importés en JSON. Sur Chrome, Edge et Vivaldi pour ordinateur, une fiche peut rester liée à un fichier.
- **Les calculs se font seuls** : bonus, emplacements de sorts selon la classe, magie de pacte, bourse qui fait la monnaie. Une valeur saisie passe toujours devant.
- **Des jets liés à la fiche** pour les armes, les sorts et les objets : `1d8+{{dex}}` suit le modificateur de Dextérité.
- **Rien ne se perd** : l’historique garde les 100 dernières modifications, dit chacune en clair (« Dégâts −7 », « Bourse +10 po »), et ce qu’on annule peut se rétablir.
- **Un tour rapide** avec le premier personnage, puis un guide pour chaque moment : faire un jet, se battre, lancer un sort, se reposer, monter de niveau.

Les fichiers JSON de toutes les versions précédentes s’ouvrent tels quels. Pour voir une fiche remplie, choisissez « Essayer avec un exemple » tant qu’il n’y a aucun personnage, ou importez [docs/exemple-personnage.json](docs/exemple-personnage.json).

### Sur téléphone

La fiche se lit par chapitres, avec les PV et la CA toujours en vue et le d20 au centre de la barre du bas.

![Les chapitres de la fiche sur téléphone : combat, tests, magie, et le lancer de dés](docs/images/telephone.webp)

### À la table

- La recherche (`Ctrl`/`⌘` + `K` ou `/`) trouve et agit. Elle comprend ce qui se dit en jeu : `-12/2`, `rapière x3`, `athlétisme dd 15`, `+empoisonné 3`, `20 po en pp`, `note Brok nous a trahis`. Elle répond aussi aux questions rapides (`ca`, `perception passive`, `xp`), ouvre chaque réglage, et change le thème ou les dés avec un aperçu.
- Le bouton « Combat » (`T`) compte les tours, les actions qu’il reste et la durée des effets.
- Les états, la concentration, les munitions, les repos et la montée de niveau proposent le bon jet et montrent ce qui change avant de valider.
- Le bilan de séance (`S`) retient les 20, les 1, les dégâts, les soins et l’or, et tient sur une image à partager. Les 60 dernières séances restent dans un album, avec la photo de ceux qui étaient à la table. Les statistiques complètes comptent tout depuis le premier lancer, comme un bloc du bestiaire. La créature, c’est vous.
- « Garder l’écran allumé » évite qu’une tablette s’endorme entre deux tours.

![Quatre recherches, le suivi d’un tour, un bilan de séance et le haut des statistiques complètes](docs/images/a-la-table.webp)

### Les dés

- Une barre en bas de la page garde les dés seuls, les jets favoris et le dernier résultat sous la main.
- Lancés à la main, ils prennent la force et la rotation du geste, même à plusieurs.
- Au doigt, toucher un bonus propose l’avantage, le jet normal ou le désavantage. Et si on y pense trop tard, « J’avais l’avantage », sous le résultat, lance le second d20 sans toucher au premier.
- Un dé arrêté se relance d’un clic, sans bouger les autres : le 1 d’une attaque, le 1 ou le 2 d’une arme lourde.
- Des jeux de dés se gagnent en jouant. Chacun fête le 20 naturel et rate le 1 naturel à sa façon, dans sa matière et son écriture, et le plus rare ne se donne pas.
- Le d20 porte la couleur du thème, celle de son jeu ou l’une de six gemmes.

![Le 20 naturel de cinq jeux de dés, et un sixième qui reste à trouver](docs/images/des.webp)

### Le personnage et ses compagnons

- Le portrait, toujours en pixels, vit ce que la fiche raconte. L’atelier (`A`) a des émotions, des coiffures, des tenues, des décors, et de quoi remplir les deux mains : une épée et une chope, par exemple.
- Un repos long se passe au coin du feu, un repos court à l’ombre d’un chêne. Un sur cinq a quelque chose à montrer.
- « Coller un style », dans l’atelier, donne au personnage un visage trouvé dans Portraits, sans toucher au reste de sa fiche.
- « Copier mon portrait » donne un texte à envoyer à ses amis. Coller le leur, ou leur fiche entière, les fait asseoir à sa table (`C`), à huit au plus. Rien ne se synchronise tout seul : recoller un portrait le met à jour.
- À chaque repos, l’un d’eux dort de l’autre côté du feu ou partage le repas, et « Photo de groupe » met toute la tablée sur une image.

![La liste des personnages, l’atelier d’avatar et les scènes des deux repos](docs/images/personnage.webp)

![Une tablée qui trinque, puis un repos long et un repos court à deux](docs/images/compagnons.webp)

### L’apparence

- Un thème par classe, ceux des éditeurs de code les plus connus et quelques ambiances, sur tuiles claires ou sombres. Chacun a ses barres, son métal et la coupe de ses blocs.
- Les blocs s’arrangent dans les paramètres, sur une vue réduite de la page (`B`).
- Les raccourcis clavier (`?` pour la liste) peuvent se couper.
- Le JSON de la fiche se lit et se modifie sur place, en arbre ou en texte, sur ordinateur comme sur téléphone.

![La même fiche dans huit thèmes, et d’autres qui ne sont pas montrés](docs/images/themes.webp)

### Ce qui ne s’annonce pas

La première trouvaille ouvre un carnet, qui garde les dés, les rencontres et les secrets. « Afficher les indices » aide pour le reste. Qui préfère s’en passer a la « Fiche sobre », dans les paramètres : ni trouvailles, ni surprises, et le carnet attend là où on l’a laissé.

## Chroniques Dice

![La boîte à dés sur ordinateur, un 20 naturel sur le velours, et sur téléphone](docs/images/dice.webp)

La boîte prend tout un côté de l’écran, et le jet se prépare de l’autre. Sur téléphone, elle est en haut, et les réglages sont sous le pouce.

- **Composer** : touchez les dés, ou écrivez une formule comme `4d6kh3 − 2` ou `d20 + d4 + 3`. Le compteur retire un dé, le clic droit aussi. L’avantage et le désavantage sont à un clic dès qu’il y a un seul d20.
- **Lancer** : touchez les dés dans la boîte, « Lancer », ou la barre d’espace. Ou prenez-les, et lancez-les d’un geste.
- **Relancer un seul dé** : touchez-le sur le velours, ou sa valeur dans le résultat.
- **Garder** : l’étoile met une formule dans les favoris, avec un nom. Les 30 derniers jets restent là, et un clic les relance.
- **Habiller** : le thème du panneau, le velours, les dés, leur couleur et leur taille se choisissent sans quitter la boîte des yeux.

Elle s’installe comme une application et marche hors ligne. Les réglages coupent les effets des critiques ou l’animation, pour voir le résultat aussitôt, et mettent les favoris dans un fichier.

## Chroniques Portraits

![Huit personnes au mur sur ordinateur, un avis de recherche, et le même mur sur téléphone](docs/images/portraits.webp)

Un aubergiste, trois gardes et un bandit de grand chemin, avec un visage chacun.

- **Tirer** : un métier, une espèce, ou rien du tout, et huit personnes s’accrochent au mur. On garde ceux qui plaisent, ou on en tire huit autres. Un groupe passé trop vite se retrouve d’un clic.
- **Retoucher** : l’éditeur est celui de Sheets, avec les mêmes émotions, tenues et objets.
- **Dans le même genre** : toute une patrouille en uniforme à partir d’un seul garde.
- **Emporter** : un portrait, ou un jeton rond pour une carte de combat, avec un anneau allié, neutre ou ennemi, un numéro et un état. Un groupe entier tient dans un seul fichier.
- **Afficher** : un avis de recherche, avec la raison et la prime, à montrer à la table.
- **Ranger** : ceux qu’on garde vont dans des dossiers, et une sauvegarde les ramène dans n’importe quel navigateur.
- **D’une application à l’autre** : dans le même navigateur, un personnage de Sheets vient d’un clic pour avoir son jeton. Dans l’autre sens, « Copier le style » habille votre personnage, et un portrait nommé s’invite à sa table.

Elle s’installe comme une application et marche hors ligne.

## Dans Obsidian

Deux plugins locaux, à fabriquer et à copier dans son coffre. Chacun a son mode d’emploi : [les dés](apps/obsidian-dice/README.md) et [les portraits](apps/obsidian-portraits/README.md).

- **Les dés** : ceux de Chroniques à la place de ceux de [Dice Roller](https://github.com/Obsidian-TTRPG-Community/dice-roller), qui garde la main sur les formules et les résultats.
- **Les portraits** : tirer un PNJ sans quitter la note, le nommer, et y mettre son portrait. Son jeton va dans le coffre, pour une carte de combat.

## Développer

```bash
npm ci
npm run dev           # Sheets, sur http://localhost:5173/chroniques-sheets/
npm run dev:dice      # Dice, sur http://localhost:5174/chroniques-sheets/dice/
npm run dev:portraits # Portraits, sur http://localhost:5175/chroniques-sheets/portraits/
```

Le dépôt est un espace de travail Nx : cinq applications en TypeScript, et six paquets qu’elles partagent. Il demande Node.js 26.14.0 (voir `.nvmrc`).

| Pour… | Lire |
| --- | --- |
| lancer, tester, construire | [Développer](docs/developpement.md) |
| trouver un fichier | [Carte du code](docs/carte-du-code.md) |
| comprendre un choix | [Origine et décisions](docs/decisions.md) |
| dessiner un écran | [Règles de l’interface](docs/regles-interface.md) |
| écrire une fiche en JSON | [Structure du JSON](docs/structure-json-personnage.md) |
| savoir ce que garde le navigateur | [Ce que gardent les applications](docs/donnees.md) |
