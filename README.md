# Chroniques Sheets — Fiche de personnage

<https://github.com/cyrilgourgouillon/chroniques-sheets>

Chroniques Sheets permet de gérer plusieurs fiches de personnage dans un navigateur. Les fiches sont
enregistrées localement et peuvent être exportées ou importées en JSON. L’interface est disponible
en français et en anglais.

![La fiche d’Isolde, barde de niveau 7, sur ordinateur et sur téléphone](docs/images/fiche.webp)

## Fonctionnalités

- Toute la fiche sur une seule page : points de vie, défenses, caractéristiques, compétences, attaques, capacités, sorts avec leurs emplacements, sac, quêtes et notes. Chaque jet est à un clic, et chaque chose se modifie là où elle se lit.
- Expressions de dés personnalisées pour les armes, les sorts, les capacités et les objets, liées à la fiche si on veut : `1d8+{{dex}}` suit le modificateur de Dextérité.
- Portrait pixel-art personnalisable, à partager avec sa table : les compagnons s’assoient autour d’une même table et viennent aux repos.
- Calculs automatiques pour bonus et emplacements de sorts, y compris la magie de pacte de l’occultiste.
- Dés 3D, jets et historique des derniers lancers, avec avantage et dés à garder (`4d6kh3`).
- Une recherche qui trouve et qui agit : un nom, un nombre signé, des dés ou une commande.
- Sur téléphone, la fiche se lit par chapitres, avec les PV et la CA toujours en vue.
- Tour rapide guidé, proposé avec le premier personnage, et des guides pour chaque moment : faire un jet, se battre, lancer un sort, se reposer, monter de niveau, remplir sa fiche. Ils éclairent les bons endroits sans rien changer, depuis l’aide (`?`) ou la recherche.
- Suivi du combat tour par tour, pour qui le veut, et bilan de séance à partager en image.
- Un thème par classe, ceux des éditeurs de code les plus connus et quelques ambiances, sur tuiles claires ou sombres.
- Des paramètres rangés en cinq sections (apparence, affichage, dés, lancers, organisation des blocs) et des raccourcis clavier (`?` pour la liste), qu’on peut couper.
- Sauvegarde auto, import/export JSON et mode hors ligne.
- Le JSON de la fiche se lit et se modifie sur place, en arbre ou en texte, sur ordinateur comme sur téléphone (`Fichier`, ou `json` dans la recherche).
- Liaison directe avec un fichier JSON sur Chrome, Edge et Vivaldi pour ordinateur.

## Nouveautés depuis la 6.0

Les fichiers JSON des versions précédentes s’ouvrent tels quels.

**La fiche**

- Une seule page remplace la fiche et le résumé de combat : un bandeau avec les PV, les défenses et les repos, puis un bloc par arme, capacité, sort et quête. Une forme de dé se lance, un rond se dépense, un nom s’ouvre.
- Chaque chose se modifie dans son volet, avec le résultat en direct et « Annuler » pour revenir en arrière. L’historique garde les 100 dernières modifications, dit chacune en clair (« Dégâts −7 », « Bourse +10 po »), et ce qu’on annule peut se rétablir.
- Les états, la concentration, les munitions, les repos et la montée de niveau proposent le bon jet et montrent ce qui change avant de valider.
- Les emplacements de sorts suivent le rythme de la classe, ou le nombre qu’on veut pour un multiclassage.
- La bourse fait la monnaie, convertit les pièces et compte le tout en or.
- Sur téléphone, la fiche se lit par chapitres, avec le d20 au centre de la barre du bas.

![Les chapitres de la fiche sur téléphone : combat, tests, magie, et le lancer de dés](docs/images/telephone.webp)

**À la table**

- Le bouton « Combat » (`T`) compte les tours, les actions qu’il reste et la durée des effets.
- La recherche (`Ctrl`/`⌘` + `K` ou `/`) comprend ce qui se dit en jeu : `-12/2`, `rapière x3`, `athlétisme dd 15`, `+empoisonné 3`, `20 po en pp`, `note Brok nous a trahis`.
- « Garder l’écran allumé » évite qu’une tablette s’endorme entre deux tours.
- Le bilan de séance (`S`) retient les 20, les 1, les dégâts, les soins et l’or, et tient sur une image à partager.
- Elle répond aussi aux questions rapides (`ca`, `perception passive`, `xp`), ouvre chaque panneau et chaque réglage, et change le thème, les dés ou leur couleur avec un aperçu.
- Les statistiques complètes, depuis le bilan ou la recherche, comptent tout depuis le premier lancer : la moyenne de chaque dé, les 1 sauvés par un avantage, la plus longue attente d’un 20. Elles se lisent comme un bloc du bestiaire, et la créature, c’est vous.

![Quatre recherches, le suivi d’un tour, un bilan de séance et le haut des statistiques complètes](docs/images/a-la-table.webp)

**Les dés**

- Une barre en bas de la page garde les dés seuls, les jets favoris et le dernier résultat sous la main.
- À la main, la force et la rotation viennent du geste, même avec plusieurs dés. Et sans « Animer les dés », le résultat s’affiche aussitôt.
- Au doigt, toucher un bonus propose l’avantage, le jet normal ou le désavantage. Et si on y pense trop tard, « J’avais l’avantage », sous le résultat, lance le second d20 sans toucher au premier. Un réglage fait partir le dé aussitôt, pour qui préfère choisir le mode avant ou après.
- Un dé qui s’est arrêté se relance d’un clic ou d’un toucher : le 1 d’une attaque, le 1 ou le 2 d’une arme lourde. Un halo blanc montre celui qu’on vise, les autres ne bougent pas, et le jet ne compte qu’une fois. Les petits dés du résultat font la même chose, même sans « Animer les dés ».
- Des jeux de dés se gagnent en jouant. Chacun fête le 20 naturel et rate le 1 naturel à sa façon, et le plus rare ne se donne pas. Le résultat s’affiche dans la matière et l’écriture des dés lancés. « Voir le 20 naturel » et « Voir le 1 naturel » les montrent sans rien compter, et un réglage coupe ces effets.
- Le d20 porte la couleur du thème, celle de son jeu ou l’une de six gemmes : c’est au choix. Un jeu qui n’a qu’une couleur la prend en entier, jusqu’à son 20 et son 1 naturels. « Au hasard » sort d’autres dés à chaque lancer.

![Le 20 naturel de cinq jeux de dés, et un sixième qui reste à trouver](docs/images/des.webp)

**Le personnage**

- Le portrait, toujours en pixels, vit ce que la fiche raconte. L’atelier (`A`) a plus de coiffures, de barbes, de tenues et de décors.
- Un repos long se passe au coin du feu, un repos court à l’ombre d’un chêne. Un sur cinq a quelque chose à montrer. Une fois le repos fini, une lumière passe sur la fiche et ce qui est revenu s’allume.

![La liste des personnages, l’atelier d’avatar et les scènes des deux repos](docs/images/personnage.webp)

**Les compagnons**

- Dans l’atelier d’avatar (`A`), « Copier mon portrait » copie le JSON du portrait à envoyer à ses amis. « Partager mon portrait », dans la fenêtre Compagnons, utilise le même format.
- Il suffit de coller celui d’un ami, ou sa fiche entière, pour le faire asseoir à sa table (`C`). Huit places, et ses propres personnages y ont droit aussi. Recoller un portrait le met à jour : rien ne se synchronise tout seul.
- À chaque repos, l’un d’eux dort de l’autre côté du feu ou partage le repas.
- « Photo de groupe » met toute la tablée, ses noms et la date sur une image à partager.
- L’auberge n’est que leur point de rendez-vous. Selon ce que vit le personnage, on les retrouve parfois ailleurs.

![Une tablée qui trinque, puis un repos long et un repos court à deux](docs/images/compagnons.webp)

**L’apparence**

- Chaque thème a ses barres, son métal, la coupe de ses blocs et un bandeau qui coule d’une de ses couleurs à l’autre. Darkula, Monokai, Solarized, Commit et Synthwave écrivent la fiche avec leur coloration syntaxique.
- « Tuiles sombres » assombrit les blocs et les fenêtres de tous les thèmes qui n’ont pas les leurs.
- Les blocs s’arrangent dans les paramètres, sur une vue réduite de la page (`B`).

![La même fiche dans huit thèmes, et d’autres qui ne sont pas montrés](docs/images/themes.webp)

**Ce qui ne s’annonce pas**

- La première trouvaille ouvre un carnet, qui garde les dés, les rencontres et les secrets. Une pastille signale ce qu’on n’y a pas encore lu, et « Afficher les indices » aide pour le reste.
- La recherche comprend quelques mots qu’elle ne propose jamais, et le générique a un mot pour qui a tout trouvé.
- Qui préfère s’en passer a la « Fiche sobre », dans les paramètres : ni trouvailles, ni surprises, et le carnet attend là où on l’a laissé.

## Chroniques Dice

Le lanceur autonome fonctionne sans fiche. Depuis la racine, lancez `npm run dev:dice` et ouvrez
[Chroniques Dice](http://localhost:5174/chroniques-sheets/dice/). Sheets peut rester ouvert sur le port 5173.

- Dans **Apparence**, cliquez sur le nom du velours pour changer la couleur du plateau carré ou sur le nom du jeu de dés pour en choisir un autre. Sur téléphone en portrait, l’icône de palette en haut ouvre ces réglages.
- Composez un jet en cliquant sur les icônes colorées. Le compteur ou le clic droit retire un dé. Vous pouvez aussi saisir une formule comme `4d6kh3 − 2` ou `d20 + d4 + 3`. Les références à une fiche comme `{{dex}}` sont réservées à Sheets.
- La boîte montre les dés du prochain lancer. Par exemple, `3d20` affiche trois d20, un d20 avec avantage en affiche deux et un d100 se joue avec deux d10. Effacez la formule pour vider la boîte.
- Ajustez **Taille des dés** entre 50 et 200 %. Le réglage, initialement à 100 % comme dans Sheets, est mémorisé. Cliquez sur le pourcentage pour revenir à 100 %. Les grands groupes se réduisent pour tenir dans la boîte.
- Cliquez sur les dés dans la boîte, appuyez sur Espace ou utilisez le bouton **Lancer**. En mode manuel, faites glisser un dé puis relâchez-le. Pour relancer un seul dé, cliquez dessus ou sur sa valeur.
- L’historique local garde les 30 derniers résultats. Cliquez sur une ligne pour relancer la formule. Les réglages permettent de changer de langue, de couper les effets critiques ou d’obtenir le résultat immédiatement.

## Démarrage rapide

Le projet utilise Node.js 26.14.0 (voir `.nvmrc`).

```bash
npm ci
npm run dev      # http://localhost:5173/chroniques-sheets/
npm run dev:dice # http://localhost:5174/chroniques-sheets/dice/
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run test:e2e:dice
npm run build
npm run build:dice
npm run build:obsidian
npm run preview
npm run photos   # refait les images des jeux de dés, après un changement de leur matière
npm run icons    # refait le favicon et les icônes de l’application, après un changement du logo
npm run opening  # refait le dé qui roule pendant l’ouverture, dans index.html
```

Les dépendances principales sont React 19, Vite, three.js pour le rendu des dés et cannon-es pour leur physique. ESLint applique les règles Airbnb adaptées à TypeScript
et React, et `npm run typecheck` vérifie les types avec `tsc` (la CI lance les deux). Les tests
utilisent le runner natif de Node.js. Les polices sont embarquées via Fontsource, sans appel
réseau, pour que l’application fonctionne hors ligne dès le premier lancement.

Les tests E2E utilisent Playwright sur Chromium bureau, et sur mobile émulé pour ce qui dépend de l’écran. Ils se limitent à ce que les tests
unitaires ne peuvent pas prouver : parcours complets, gestes, téléphone et sécurité des données. `npm run test:e2e`
construit l’application et la sert en local pour vérifier aussi le chemin de production et le mode hors ligne.
Installez le navigateur une fois avec `npx playwright install chromium`.

## Espace de travail Nx

Lancez les commandes depuis la racine. npm relie les applications et les paquets avec un seul fichier de verrouillage.
Nx 24.0.0 orchestre les scripts avec son cache local. Le dépôt utilise TypeScript 7. Vérifiez la compatibilité
des dépendances avant toute mise à niveau de Nx. Les paquets sont privés et leurs versions sont indépendantes.

| Projet Nx | Rôle | Commande ciblée |
| --- | --- | --- |
| `sheets` | Fiches et données du navigateur | `npx nx dev sheets` |
| `dice` | Boîte à dés autonome | `npx nx dev dice` |
| `sheets-e2e` | Parcours Playwright de Sheets | `npx nx e2e sheets-e2e` |
| `dice-e2e` | Parcours Playwright de Dice | `npx nx e2e dice-e2e` |
| `obsidian-dice` | Intégration à Dice Roller | `npx nx build obsidian-dice` |
| `dice-core` | Expressions, calculs, relances | `npx nx test dice-core` |
| `dice-3d` | Physique, rendu, jeux de dés et photos | `npx nx test dice-3d` |
| `dice-react` | Composants et hooks du lanceur | `npx nx typecheck dice-react` |

Les bibliothèques exposent leurs sources TypeScript à Vite. Les consommateurs passent par les points
d’entrée déclarés dans chaque manifeste. Les imports dynamiques du rendu préservent le chargement différé.
`npx nx graph` montre les dépendances. Pour vérifier les projets concernés par une branche après avoir actualisé
`origin/main`, utilisez `npx nx affected -t lint typecheck test build --base=origin/main --head=HEAD`.
La CI exécute les contrôles complets. GitHub Pages sert uniquement le contenu de `apps/sheets/dist/`
sous `/chroniques-sheets/`. Le dossier installable du plugin reste distinct.
Le build de Dice produit `apps/dice/dist/`. Pour le tester sans publication, lancez `npm run build:dice`
puis `npm run preview:dice` et ouvrez [la prévisualisation](http://localhost:4175/chroniques-sheets/dice/).

## Organisation du code

Pour s’y retrouver vite : la [carte du code](docs/carte-du-code.md) dit où se trouve quoi et quels fichiers toucher,
[origine et décisions](docs/decisions.md) pourquoi l’application est faite ainsi.

Le code suit une organisation par fonctionnalité, inspirée de Bulletproof React : le code d’une
fonctionnalité vit ensemble, tandis que l’application et le code réellement partagé ont leurs propres
espaces.

- `apps/sheets/src/app/` assemble l’application : la page (`SheetPage`), la barre du haut, fournisseurs React, gestion
  globale des raccourcis, limite d’erreur et intégrations navigateur comme le service worker.
- `apps/sheets/src/features/` contient les domaines fonctionnels : ceux qui remplissent la page (`character`, `combat`,
  `campaign`, `magic`, `inventory`), ceux qui la modifient ou l’arrangent (`editing` pour les volets,
  `layout`, `appearance`, `settings`, `history`), et le reste (`dice`, `search`, `shortcuts`,
  `navigation`, `file-actions`, `session`, `collection` pour le carnet et `surprises` pour ce qui ne s’annonce pas). Les modèles, hooks, données et API propres à un domaine restent
  dans son dossier. Les composants publics sont exposés par `index.ts`, et les opérations métier pures
  par `model/index.ts` quand le domaine en a besoin.
- `apps/sheets/src/shared/` contient le code utilisé par plusieurs fonctionnalités. `shared/ui/` regroupe les
  éléments d’interface (dont `blocks/`, les blocs et cartes de la page), `shared/sheet/` le modèle et l’état de fiche partagés, `shared/preferences/` les
  réglages propres au navigateur, `shared/hooks/` les hooks
  communs et `shared/utils/` les utilitaires indépendants du domaine.
- Une fonctionnalité peut utiliser les exports publics d’une autre fonctionnalité ou les modules de
  `shared/`. Évitez d’importer ses fichiers internes directement ; si un module est utilisé par
  plusieurs domaines, déplacez-le vers `shared/` ou exposez-le depuis l’index du domaine propriétaire.
- Les fichiers `*.test.ts` restent près des modules qu’ils couvrent. `npm test` les exécute avec le
  runner natif de Node.js.
- `apps/sheets/src/styles/` contient les styles globaux et les contrôles communs. Les styles associés aux fonctionnalités
  vivent dans leur dossier. `apps/sheets/style.css` reste le manifeste CSS : son ordre d’import définit la cascade.
- `apps/obsidian-dice/` contient un plugin pour Obsidian, qui donne à Dice Roller les dés de l’application. Il a son propre
  [mode d’emploi](apps/obsidian-dice/README.md) et se fabrique avec `npm run build:obsidian`.
- `apps/sheets/public/` contient les ressources statiques copiées telles quelles dans la sortie de production.
  Les fichiers de `apps/sheets/dist/` sont générés par Vite et ne doivent pas être modifiés à la main.

Les imports `@/…` partent de `apps/sheets/src/`. Gardez les modules proches du domaine qui en est responsable et
limitez `shared/` au code qui a réellement plusieurs consommateurs.

## Fonctionnement des données

Au premier lancement de la 4.0.0, l’application migre automatiquement la fiche de `perso_sheet` et la
sélectionne. La valeur d’origine est conservée. La sauvegarde se poursuit dans `perso_characters`,
qui contient `schemaVersion`, `activeCharacterId` et `characters`. Chaque entrée est identifiée par
un UUID et contient `id`, `createdAt`, `updatedAt` et `data` (les champs de la fiche et ses
réglages). Une collection vide est conservée après la suppression de la dernière fiche.

Le menu **Fichier** permet de choisir une fiche individuelle ou la collection complète dans les
menus **Charger** et **Sauvegarder**. L’import individuel ajoute une fiche et la sélectionne.
L’import de collection propose la fusion par défaut. Une collision d’UUID entre deux fiches
différentes crée un nouvel UUID. Le remplacement demande une confirmation et restaure le
personnage actif de la sauvegarde.

Le JSON individuel conserve la structure groupée historique. Le
[guide de création d’un personnage en JSON](docs/structure-json-personnage.md) fournit un
exemple à copier, décrit chaque champ et détaille les valeurs calculées par la fiche. Pour essayer
l’application avec une fiche remplie, importez
[docs/exemple-personnage.json](docs/exemple-personnage.json).

```json
{
  "metadata": { "version": "6.3.1", "formatVersion": "2.0" },
  "character": {
    "identity": { "characterName": "Kresk", "class": "Guerrier" },
    "traits": ["Endurance implacable"]
  },
  "life": { "level": "5", "hitPoints": { "maximum": "49", "current": "36" } },
  "characteristics": {
    "abilities": { "force": "20" },
    "savingThrows": { "force": "true" },
    "skills": { "perception": { "proficient": "true" } }
  },
  "spells": {
    "casting": { "ability": "intelligence" },
    "known": [{ "nom": "Bouclier", "niveau": "1" }]
  },
  "spellSlots": {
    "levels": [{ "level": 1, "slots": [{ "number": 1, "used": "true" }] }]
  },
  "weapons": [{ "nom": "Pique", "degats": "1d10 perforant" }],
  "equipment": {
    "currency": { "gold": "238" },
    "inventory": [{ "nom": "Potion", "quantite": "2" }],
    "magicItems": ["Hache en argent"]
  },
  "quests": [{ "titre": "Gnomes en garde", "statut": "terminee" }],
  "companions": [{ "nom": "Brok", "classe": "Guerrier", "niveau": "5", "espece": "Nain", "avatar_weapon": "axe" }]
}
```

Les cases à cocher restent enregistrées sous forme de chaînes `'true'` et `'false'`.
Les exports utilisent la version définie dans `apps/sheets/package.json` pour `metadata.version` et ajoutent
`metadata.generatedAt`. Le format individuel et le format de collection ont leur propre
`metadata.formatVersion`. Les exports 3.3.0, dont `metadata.version` vaut `"2.0"`, restent
importables, tout comme les anciens formats `{ metadata, data }` et `{ metadata, character, lists }`.

### Plusieurs onglets

La sauvegarde locale relit la collection sous un verrou Web Locks et vérifie la dernière version du
personnage. Chaque onglet conserve son personnage ouvert tant qu’il existe. Le dernier personnage
sélectionné dans le navigateur s’ouvre au rechargement. Une modification concurrente sur la même
fiche laisse le brouillon disponible au téléchargement. À la fermeture, un brouillon en attente
peut être conservé temporairement puis récupéré au prochain démarrage. En cas de conflit, il peut
être récupéré comme nouveau personnage.

Sans Web Locks, la vérification et l’écriture suivent immédiatement la relecture. Deux écritures
exactement simultanées gardent une fenêtre de concurrence sur ces navigateurs. Quand les deux
stockages du navigateur sont indisponibles ou pleins, le brouillon reste en mémoire tant que
l’onglet est ouvert.

Sur les navigateurs de bureau compatibles avec la File System Access API, le lien vers un fichier
JSON reste associé au personnage. Le lien 3.3.0 est conservé pour le personnage migré. Les liens
vers des fichiers restent dans le navigateur. Au retour sur une fiche liée, une divergence avec le
fichier demande de choisir la version à conserver.
