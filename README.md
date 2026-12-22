# Chroniques Sheets — Fiche de personnage

<https://github.com/cyrilgourgouillon/chroniques-sheets>

Chroniques Sheets permet de gérer plusieurs fiches de personnage dans un navigateur. Les fiches sont
enregistrées localement et peuvent être exportées ou importées en JSON. L’interface est disponible
en français et en anglais.

## Fonctionnalités

- Fiche complète : stats, compétences, armes (maîtrise et jets d’attaque/dégâts), sorts, capacités de classe, équipement, quêtes et notes. Les sorts, capacités et armes acceptent des expressions de dés personnalisées.
- Portrait pixel-art personnalisable.
- Calculs automatiques pour bonus et emplacements de sorts, y compris la magie de pacte de l’occultiste.
- Dés 3D, jets et historique des derniers lancers, avec avantage et dés à garder (`4d6kh3`).
- Recherche et navigation rapide par sections.
- Tour rapide guidé des blocs de la fiche et des principaux outils, accessible depuis l’aide des raccourcis clavier et proposé à la création ou à l’import du premier personnage.
- Paramètres de mise en page, thèmes, affichage des zones de texte et réduction des animations.
- Sauvegarde auto, import/export JSON et mode hors ligne.
- Liaison directe avec un fichier JSON sur Chrome, Edge et Vivaldi pour ordinateur.

### Nouveautés de la 5.2.0

- Après une attaque, le résultat propose de lancer les dégâts, déjà réglés sur « critique » après un 20 naturel. Rien n’est imposé : ignorez le bouton pour vous en tenir à l’attaque. « Attaque et dégâts » lance les deux ensemble ; un critique propose alors d’ajouter les dés manquants.
- Nouveaux jets : attaque de sort, sauvegarde contre la mort (la case est cochée à l’arrivée du dé) et dés de vie pendant un repos court (les PV et la réserve sont mis à jour).
- Les expressions acceptent `kh` et `kl` : `4d6kh3` garde les trois meilleurs dés, `2d20kl1` le moins bon. L’avantage et le désavantage s’appliquent aussi aux jets personnalisés qui contiennent un d20.
- `{{dex}}` ajoute le modificateur de Dextérité dans n’importe quelle expression, par exemple `1d8+{{dex}}`. Cela vaut pour les six caractéristiques, en français ou en anglais (`{{for}}`, `{{str}}`, `{{sagesse}}`), pour le bonus de maîtrise (`{{maitrise}}`) et pour le niveau (`{{niveau}}`). Le jet suit les valeurs de la fiche. Le champ affiche aussitôt ce que cela donne.
- Nouveaux dés en résine marbrée, avec arêtes polies et chiffres incrustés : chaque type de dé a sa gemme, et le d20 suit le thème de la fiche. Ils sont dessinés avec three.js, s’arrêtent toujours à plat, et un lancer à la main garde la vitesse du geste. Tenus en main, ils tournent chacun à leur façon, roulent avec le geste et ne montrent jamais le résultat avant d’être lancés.
- Un 20 naturel fait bondir le dé dans une gerbe de lumière et de confettis ; un 1 naturel le foudroie et le réduit en cendres. La réduction des animations les coupe.
- Résumé de combat repensé sur toute la page : bandeau de PV, défenses et repos, puis attaques, capacités, sorts rangés avec leurs emplacements, tests de caractéristique, sauvegardes et compétences. Chaque jet se lance en un clic, y compris ceux des sorts. La barre du bas choisit le mode du prochain d20, lance un dé seul et garde le dernier jet sous la main. Les sauvegardes contre la mort n’apparaissent qu’à 0 PV, et la magie seulement pour les personnages qui lancent des sorts.
- Objets en combat : chaque objet de l’inventaire peut avoir ses dés. Une potion avec `2d4+2` rejoint aussitôt le résumé de combat, avec son jet et son stock.
- Une seule recherche pour tout faire, sur la fiche comme en combat (`Ctrl`/`⌘` + `K` ou `/`). Tapez un nom et choisissez quoi en faire (attaquer, lancer, dépenser, voir), ou écrivez directement `-12`, `+8 pv`, `+10 po`, `-1 potion`, `2d6+3`, `athlétisme av`, `+ sort boule de feu`. `>` liste les commandes. L’ancienne syntaxe `>t:`, `>a:`, `>r:`, `>g:`, `>o:` disparaît.
- Nouveaux raccourcis : `R` passe de la fiche au résumé de combat, `Ctrl` + `Z` annule la dernière modification, `H`, `P` et `B` ouvrent l’historique, les paramètres et l’organisation des blocs. Dans le résumé, `1` à `9` attaquent avec l’arme correspondante, `Maj` y ajoute les dégâts, `V` et `X` préparent un avantage ou un désavantage. `?` affiche la liste complète.
- Les blocs de la fiche se déplacent par glissement sur une vue réduite, ouverte depuis les paramètres ou avec `B`. À la souris, au doigt ou avec les flèches.
- Les armes, capacités, sorts, quêtes et objets se réordonnent en tirant leur poignée, sans mode à activer. Pendant le déplacement, chaque ligne se réduit à son titre. Les flèches et un menu font la même chose, y compris quand un filtre est actif.
- Page d’erreur refaite : si la fiche ne peut plus s’afficher, elle confirme que les personnages sont toujours enregistrés, propose une sauvegarde que le menu Fichier sait réimporter et permet d’ouvrir un autre personnage.
- Interface revue : les zones de texte grandissent avec leur contenu ; les textes sont plus lisibles et les icônes homogènes.
- La réduction des animations et les réglages des dés appartiennent désormais au navigateur, et non plus au personnage. Les jets favoris suivent au contraire le personnage et ses exports. Les réglages et favoris existants sont repris.

### Nouveautés de la 5.1.0

- Le sommaire permanent suit l’ordre des blocs visibles et fait défiler la fiche jusqu’au bloc sélectionné, qu’il déplie si nécessaire. Il affiche les libellés sur grand écran, se réduit aux icônes sur écran intermédiaire et passe en bas sur mobile. Le sommaire et les outils ont chacun leur panneau. Le lanceur de dés est accessible directement. Sur mobile, « Sections » ouvre le sommaire complet et « Outils » donne accès à la référence rapide et à l’apparence. La recherche et les raccourcis ont leur propre emplacement.
- Appuyez sur `N` pour accéder au sommaire au clavier. Les boutons « Tout replier » et « Tout déplier » se trouvent dans les paramètres de disposition.

### Nouveautés de la 5.0.0

- Le résumé de combat présente les armes, capacités et sorts sous forme de cartes avec un aperçu des descriptions ; le bouton de détail ouvre la description complète.
- Les dégâts des armes se lancent depuis la fiche ou le résumé de combat. Un clic droit sur ordinateur, ou le menu sur mobile, permet de choisir un jet normal ou critique ; le critique double les dés, pas les modificateurs.
- Les jets personnalisés des armes, sorts et capacités peuvent recevoir un nom, affiché avec le résultat.
- Les résultats signalent les réussites et échecs critiques.
- Dans les paramètres des dés, réglez la puissance du lancer, la rotation et la taille des dés. L’option « Lancer les dés à la main » permet de saisir un dé, de le déplacer et de le relâcher ; pour un jet multiple, tous les dés sont regroupés et lancés ensemble, avec des collisions.

### Nouveautés de la 4.2.3

- Jets personnalisés pour les sorts, les capacités et les armes, lançables depuis la fiche ou le résumé de combat.

### Nouveautés de la 4.2.2

- Tour rapide guidé des sections de la fiche et des outils, lancé depuis l’aide des raccourcis clavier. Chaque étape met en évidence la zone concernée, assombrit le reste de l’écran et fait défiler la page si nécessaire; le parcours s’adapte aussi au résumé de combat.
- Après la création ou l’import du premier personnage, une invitation permet de lancer le tour ou de le refuser.

### Nouveautés de la 4.2.1

- Portrait pixel-art personnalisable avec des visages, vêtements et couvre-chefs redessinés, ainsi que des couleurs réglables séparément pour les cheveux, les sourcils et la barbe.

### Nouveautés de la 4.2.0

- Compteurs d’utilisation pour les capacités de classe, avec récupération configurable lors des repos et suivi dans le résumé de combat.

### Nouveautés de la 4.1.3

- Les adresses des fiches (`#/characters/<id>`) et des résumés de combat (`#/characters/<id>/combat`) utilisent un identifiant de 8 caractères. Les anciens liens redirigent vers la nouvelle adresse.

### Nouveautés de la 4.1.2

- Chaque personnage dispose d’une adresse de fiche (`#/personnages/<id>`) et d’une adresse de résumé de combat (`#/personnages/<id>/combat`). Ces liens ouvrent la fiche dans le navigateur où elle est enregistrée. Les boutons précédent et suivant permettent de retrouver les vues visitées.

### Nouveautés de la 4.1.1

- Le site GitHub Pages passe à `/chroniques-sheets/`. Sur le même domaine, les fiches du navigateur et les liaisons de fichiers existantes restent accessibles.

### Nouveautés de la 4.0.0

- Sélecteur de personnages dans le header, avec création, duplication et suppression confirmée.
- Sauvegarde JSON individuelle ou de la collection complète, avec fusion ou remplacement à l’import.
- Migration automatique de la fiche 3.3.0 et compatibilité avec ses fichiers JSON.

### Autres fonctionnalités récentes

- Recherche et commandes rapides.
- Navigation de sections.
- Référence rapide de carac. et compétences.
- Paramètres avancés de disposition.
- Résumé de combat et apparence personnalisable.

## Démarrage rapide

Le projet utilise Node.js 26.14.0 (voir `.nvmrc`).

```bash
npm install
npm run dev      # http://localhost:5173/chroniques-sheets/
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
npm run preview
```

Les dépendances principales sont React 19, Vite, three.js pour le rendu des dés et cannon-es pour leur physique. ESLint applique les règles Airbnb adaptées à TypeScript
et React, et `npm run typecheck` vérifie les types avec `tsc` (la CI lance les deux). Les tests
utilisent le runner natif de Node.js. Les polices sont embarquées via Fontsource, sans appel
réseau, pour que l’application fonctionne hors ligne dès le premier lancement.

Les tests E2E utilisent Playwright sur Chromium bureau et mobile émulé. `npm run test:e2e`
construit l’application et la sert en local pour vérifier aussi le chemin de production et le mode hors ligne.
Installez le navigateur une fois avec `npx playwright install chromium`.

## Organisation du code

Le code suit une organisation par fonctionnalité, inspirée de Bulletproof React : le code d’une
fonctionnalité vit ensemble, tandis que l’application et le code réellement partagé ont leurs propres
espaces.

- `src/app/` assemble l’application : écran principal, barre d’outils, fournisseurs React, gestion
  globale des raccourcis, limite d’erreur et intégrations navigateur comme le service worker.
- `src/features/` contient les domaines fonctionnels (`character`, `campaign`, `combat`, `inventory`,
  `magic`, `appearance`, `navigation`, `quick-reference`, `search`, `file-actions`, `history`,
  `settings`, `shortcuts` et `dice`). Les modèles, hooks, données et API propres à un domaine restent
  dans son dossier. Les composants publics sont exposés par `index.ts`, et les opérations métier pures
  par `model/index.ts` quand le domaine en a besoin.
- `src/shared/` contient le code utilisé par plusieurs fonctionnalités. `shared/ui/` regroupe les
  éléments d’interface, `shared/sheet/` le modèle et l’état de fiche partagés, `shared/preferences/` les
  réglages propres au navigateur, `shared/hooks/` les hooks
  communs et `shared/utils/` les utilitaires indépendants du domaine.
- Une fonctionnalité peut utiliser les exports publics d’une autre fonctionnalité ou les modules de
  `shared/`. Évitez d’importer ses fichiers internes directement ; si un module est utilisé par
  plusieurs domaines, déplacez-le vers `shared/` ou exposez-le depuis l’index du domaine propriétaire.
- Les fichiers `*.test.ts` restent près des modules qu’ils couvrent. `npm test` les exécute avec le
  runner natif de Node.js.
- `src/styles/foundations/` contient les styles globaux. Les styles associés aux fonctionnalités
  vivent dans leur dossier. `style.css` reste le manifeste CSS : son ordre d’import définit la cascade.
- `public/` contient les ressources statiques copiées telles quelles dans la sortie de production.
  Les fichiers de `dist/` sont générés par Vite et ne doivent pas être modifiés à la main.

Les imports `@/…` partent de `src/`. Gardez les modules proches du domaine qui en est responsable et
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
  "metadata": { "version": "5.2.0", "formatVersion": "2.0" },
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
  "quests": [{ "titre": "Gnomes en garde", "statut": "terminee" }]
}
```

Les cases à cocher restent enregistrées sous forme de chaînes `'true'` et `'false'`.
Les exports utilisent la version définie dans `package.json` pour `metadata.version` et ajoutent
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
