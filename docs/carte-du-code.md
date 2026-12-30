# Carte du code

Où se trouve quoi, pour qui arrive dans le projet, humain ou assistant. Le [readme](../README.md) dit ce que fait l’application, [decisions.md](decisions.md) pourquoi elle est faite ainsi, [regles-interface.md](regles-interface.md) ce que tout écran respecte, et [structure-json-personnage.md](structure-json-personnage.md) décrit le format des fiches.

`apps/sheets/src/codeMap.test.ts` vérifie que chaque chemin cité ici existe et qu’aucune fonctionnalité ne manque : en ajouter une sans la décrire fait échouer `npm test`.

## Les projets du dépôt

- `apps/sheets/` conserve les fiches, les préférences, les textes et la résolution des références comme `{{dex}}`.
- `apps/dice/src/` contient le lanceur autonome : la boîte à dés d’un côté de l’écran (`Table.tsx`, branché sur le moteur partagé), le panneau de l’autre (`Controls.tsx` pour composer un jet, `Lists.tsx` pour les favoris et les derniers jets). `Panels.tsx` contient l’apparence et les réglages, dans un volet qui s’ouvre par-dessus le panneau, jamais par-dessus les dés. `backup.ts` met les favoris dans un fichier et les ramène. `tray.ts` prépare les jets et `storage.ts` lit ce que garde le navigateur : `chroniques-dice.settings`, `chroniques-dice.history`, `chroniques-dice.favorites` et `chroniques-dice.formula`.
- `apps/portraits/src/` contient l’atelier de portraits : le mur (`Wall.tsx`), et à côté le tirage et ceux qu’on garde (`Crowd.tsx`) ou la personne choisie (`Person.tsx`). `Take.tsx` emporte des images, `PosterForm.tsx` et `poster.ts` font l’avis de recherche, `Bring.tsx` importe un personnage et `sheets.ts` lit ceux de Sheets, `Options.tsx` porte les réglages et la sauvegarde. `people.ts`, `shelf.ts` et `storage.ts` calculent et lisent ce que garde le navigateur : `chroniques-portraits.settings`, `chroniques-portraits.draws` et `chroniques-portraits.shelf`. `images.ts` nomme les PNG et `zip.ts` les rassemble. Sur téléphone, le mur prend l’écran, et ce qui est à côté ailleurs s’ouvre depuis la barre du bas (`Crowd.tsx`).
- `apps/dice-e2e/`, `apps/portraits-e2e/` et `apps/sheets-e2e/` vérifient les trois applications web avec Playwright.
- `packages/common/src/` contient ce qui sert à toutes les applications sans parler de dés. L’entrée `@chroniques/common/pixels` dessine en pixels, `@chroniques/common` donne la trame, les pauses, la préférence de mouvement, la langue de la première visite, les fichiers à enregistrer, le texte des images et le tracé du logo, et `@chroniques/common/offline` ajoute le mode hors ligne à un build. `scripts/drawIcons.tsx` dessine les icônes des trois applications web, et `scripts/gatherSite.mjs` rassemble leurs builds pour la mise en ligne.
- `packages/ui/src/` porte l’apparence de toutes les applications : `tokens.css` (couleurs, rayons, polices nommées), `themes.css` (les palettes), `fonts.css`, le logo, et la liste des 24 thèmes classiques avec leurs noms. `packages/ui/src/controls/` contient les contrôles communs : icônes, sélecteur, choix, interrupteur, fenêtre, volet et liens vers les autres applications, avec le style de la barre, des onglets, des boutons et des champs. Ce qui accorde les dés d’une fiche à son thème reste dans `apps/sheets/src/styles/foundations/diceColors.css`.
- `packages/portrait/src/` dessine un personnage. `packages/portrait/src/pixels/` contient le dessin (visage, coiffures, tenues, objets, décors, jeton), `packages/portrait/src/choices.ts` et `packages/portrait/src/colors.ts` les réponses de l’atelier avec leurs noms, `packages/portrait/src/appearance.ts` passe des champs d’une fiche au dessin, `packages/portrait/src/format.ts` dit où chaque champ s’écrit, et `packages/portrait/src/style.ts` passe une apparence d’un personnage à un autre. L’entrée `@chroniques/portrait/crowd` tire des gens par métier, `@chroniques/portrait/editor` est l’éditeur, seul à utiliser React.
- `packages/dice-core/src/` calcule les résultats. Son point d’entrée est `@chroniques/dice-core`.
- `packages/dice-3d/src/` fournit les modèles visuels, les photos et les scènes. L’entrée `@chroniques/dice-3d/throw` anime un résultat connu. L’entrée `@chroniques/dice-3d/interactive` ajoute le lancer manuel.
- `packages/dice-react/src/` fournit les composants et hooks React, dont `useThrowAnimation`. Les deux applications web y partagent les formes, les puces de dés (`chips.css`) et les composants de résultat. Sheets et Dice lui fournissent les traductions des contrôles.
- `apps/obsidian-dice/src/` adapte le rendu à Dice Roller. Sheets, Dice et le plugin partagent les noms des jeux et des gemmes dans `packages/dice-3d/src/names.ts`.
- `apps/obsidian-portraits/src/` tire des personnages dans une fenêtre d’Obsidian (`modal.ts`), met leurs images dans le coffre (`images.ts`) et dans la note (`note.ts`). Le dessin et le tirage viennent de `packages/portrait/`.

### Système de design des jets

La fiche, son lanceur et Chroniques Dice utilisent les composants de `@chroniques/dice-react`. Les applications importent `shapes.css` et `results.css` depuis ce paquet, et leurs couleurs de `@chroniques/ui`. Le jeu de dés choisi détermine les matières de la carte.

| Élément | Composant | Rôle |
| --- | --- | --- |
| Dernier jet | `RollCard` | Bandeau, mode du jet, total et détail. La fiche positionne la carte au-dessus ou au-dessous des dés. Les deux lanceurs l’intègrent à leur interface. |
| Historique | `RollLine` | Présentation compacte avec libellé, total et détail quand il est connu. Les anciennes entrées de Dice conservent leur total. |
| Détail | `FallenDice` | Formes et valeurs, dés écartés ou remplacés estompés, modificateur signé. Seuls les dés du jet en cours peuvent être relancés. |

Modifier la présentation commune dans `packages/dice-react/src/RollCard.tsx` et `RollCard.css`, les matières dans `ThrowResultCard.css`. Les actions de combat, les séries et les annonces de la fiche restent dans Sheets. Les deux lanceurs conservent chacun leur historique et délèguent le calcul à `dice-core`.

## Le chemin d’une modification

1. `apps/sheets/src/app/CharacterWorkspace.tsx` assemble la page, les volets et les fenêtres. C’est le meilleur endroit pour voir ce qui est branché sur quoi.
2. Un composant lit la fiche avec `useSheet()` (`apps/sheets/src/shared/sheet/SheetContext.ts`) et la change avec `update` pour un champ, ou `apply` pour une transformation.
3. `apps/sheets/src/features/character/hooks/useCharacterSheet.ts` garde le brouillon, l’historique et l’enregistrement.
4. `apps/sheets/src/shared/sheet/model/characterCollection.ts` écrit la collection, et `apps/sheets/src/shared/sheet/model/sheetSerializer.ts` lit et écrit les fichiers.

En mémoire, une fiche est un objet plat dont les valeurs sont des chaînes (`points_vie_actuel: "38"`). Le JSON exporté est groupé. Le passage de l’un à l’autre est dans le sérialiseur.

## L’ouverture

1. `apps/sheets/index.html` montre d’abord un dé qui roule, seul : à ce moment, rien de l’application n’est arrivé. Il ne paraît que si l’attente se voit.
2. `packages/common/offline/worker.js` sert la page déjà gardée si le réseau tarde plus d’une seconde, et garde la nouvelle version pour l’ouverture suivante.
3. `apps/sheets/src/app/lib/opening.ts` retire le dé quand la fiche est là, et retient les couleurs du thème pour la prochaine fois.

Le dé est dessiné par `apps/sheets/scripts/drawOpening.mjs` : `npm run opening` l’écrit dans `apps/sheets/index.html`.

## Les fonctionnalités

| Dossier | Ce qu’on y trouve |
| --- | --- |
| `apps/sheets/src/features/appearance/` | Ce que le portrait montre de la fiche (`apps/sheets/src/features/appearance/avatarLook.ts`), et toutes les scènes en pixels, dessinées par le code : feu de camp, halte, tablée des compagnons. Le dessin et l’éditeur viennent de `packages/portrait/`. |
| `apps/sheets/src/features/campaign/` | Les blocs Capacités, Quêtes et Notes. |
| `apps/sheets/src/features/character/` | Le bandeau, les caractéristiques, les compétences, l’histoire du personnage, et les règles : repos, niveau, états, tour de combat. |
| `apps/sheets/src/features/collection/` | Le carnet et ce qu’il garde : dés gagnés, rencontres, secrets, chat. |
| `apps/sheets/src/features/combat/` | Les attaques et la barre de suivi du tour. |
| `apps/sheets/src/features/companions/` | Les compagnons de table : partage du portrait, invitation, fenêtre, photo de groupe. |
| `apps/sheets/src/features/dice/` | La fiche prépare les lancers et affiche leur résultat. Un dé relancé : `packages/dice-core/src/reroll.ts` pour les règles, `packages/dice-3d/src/scene/rerollControls.ts` pour le halo et le clic. |
| `apps/sheets/src/features/editing/` | Le volet latéral et tous ses panneaux. |
| `apps/sheets/src/features/file-actions/` | Import, export, fichier lié, rappel de sauvegarde. |
| `apps/sheets/src/features/history/` | L’historique des modifications : `apps/sheets/src/features/history/model/actionLine.ts` dit ce qu’était chaque action, `apps/sheets/src/features/history/model/changeNames.ts` ce qu’elle a changé. |
| `apps/sheets/src/features/inventory/` | Le sac et la bourse. |
| `apps/sheets/src/features/json/` | Le JSON de la fiche : l’arbre, le texte, la recherche et les erreurs situées. |
| `apps/sheets/src/features/layout/` | La place des blocs sur la page. |
| `apps/sheets/src/features/magic/` | Les sorts et leurs emplacements. |
| `apps/sheets/src/features/navigation/` | Les chapitres sur téléphone, le tour rapide et les guides. |
| `apps/sheets/src/features/search/` | La recherche et ses commandes. |
| `apps/sheets/src/features/session/` | Le bilan de séance, l’album de celles qui sont finies (`apps/sheets/src/features/session/model/album.ts`) et les statistiques complètes. `apps/sheets/src/features/session/cardParts.ts` sert à toutes les images à partager. |
| `apps/sheets/src/features/settings/` | La fenêtre des paramètres. |
| `apps/sheets/src/features/shortcuts/` | Les raccourcis clavier et la fenêtre d’aide. |
| `apps/sheets/src/features/surprises/` | Ce qui ne s’annonce pas. |

Le code commun est dans `apps/sheets/src/shared/` : `apps/sheets/src/shared/sheet/` (modèle de la fiche), `apps/sheets/src/shared/i18n/` (textes), `apps/sheets/src/shared/ui/` (éléments d’interface), `apps/sheets/src/shared/theme/` (thèmes), `apps/sheets/src/shared/preferences/` (réglages du navigateur), `apps/sheets/src/shared/hooks/` et `apps/sheets/src/shared/utils/`. Les plugins Obsidian vivent dans `apps/obsidian-dice/`, avec le même moteur 3D que Sheets, et dans `apps/obsidian-portraits/`.

## Pour ajouter…

| Quoi | Fichiers à toucher |
| --- | --- |
| Un texte | `apps/sheets/src/shared/i18n/messages/`, toujours en français et en anglais. |
| Un champ de la fiche | `apps/sheets/src/shared/sheet/model/sheetSerializer.ts`, le nom lisible dans `apps/sheets/src/features/history/model/changeNames.ts`, puis `docs/structure-json-personnage.md`, `docs/exemple-personnage.json` et `docs/exemple-personnage.en.json`. |
| Un objet, une tenue, une coiffure du portrait | Le dessin dans `packages/portrait/src/pixels/` (`held.ts` pour les objets, `outfit.ts` pour les vêtements), son nom dans `packages/portrait/src/choices.ts`, son code dans `docs/structure-json-personnage.md`. Un test le demande. |
| Un champ du portrait | `ADDED_FIELDS` dans `packages/portrait/src/format.ts`, `packages/portrait/src/appearance.ts`, une question dans `packages/portrait/src/editor/PortraitEditor.tsx`, puis la documentation et l’exemple. |
| Un métier du tirage | `packages/portrait/src/crowd.ts`. |
| Une colonne d’arme, de sort, de quête… | `apps/sheets/src/shared/sheet/sheetLists.ts`, puis comme pour un champ. |
| Un panneau du volet | `apps/sheets/src/shared/sheet/editing.ts`, `apps/sheets/src/features/editing/EditDrawer.tsx` et `apps/sheets/src/features/editing/panels/`. |
| Une fenêtre | `apps/sheets/src/app/hooks/useSheetTools.ts` et `apps/sheets/src/app/CharacterWorkspace.tsx`. |
| Un bloc de la page | `apps/sheets/src/shared/sheet/sections.ts`, `apps/sheets/src/shared/sheet/tileLayout.ts` et `apps/sheets/src/app/SheetPage.tsx`. |
| Une commande de recherche | `apps/sheets/src/features/search/model/paletteCommands.ts`. Ses mots ne doivent évoquer aucun secret : `apps/sheets/src/features/search/model/palette.test.ts` le vérifie. |
| Un réglage du navigateur | `apps/sheets/src/shared/preferences/preferences.ts`, `apps/sheets/src/features/settings/SettingsModal.tsx`, puis `TOGGLES` dans `apps/sheets/src/features/search/model/paletteCommands.ts`. |
| Un raccourci clavier | `apps/sheets/src/features/shortcuts/shortcuts.ts`, puis `runShortcut` dans `apps/sheets/src/app/CharacterWorkspace.tsx`. |
| Un thème | `packages/ui/src/themes.css`, `packages/ui/src/index.ts` s’il est offert partout ou `apps/sheets/src/shared/theme/themes.ts` s’il se découvre avec des dés, `apps/sheets/src/styles/foundations/diceColors.css` pour ses dés, et `apps/sheets/src/styles/themes/` pour ce que les couleurs ne disent pas. |
| Un jeu de dés | `packages/dice-3d/src/model/diceSets.ts` (avec `ownHue` si tous ses dés peuvent prendre la même couleur), `packages/dice-3d/src/scene/triumphs/` et `packages/dice-3d/src/scene/disasters/` (`plane.ts` pour une image calculée point par point, `grains.ts` pour des milliers de grains), `apps/sheets/src/features/collection/model/deeds.ts`, puis `npm run photos`. |
| Une trouvaille du carnet | `apps/sheets/src/features/collection/model/keepsakes.ts`, `apps/sheets/src/features/collection/model/notebookPages.ts`, `apps/sheets/src/features/collection/model/clues.ts`. |
| Une surprise | Comme une trouvaille, et elle se tait quand `plainSheet` est actif : `apps/sheets-e2e/plain.spec.js` en provoque la plupart, à compléter avec la nouvelle. |
| Un lieu pour la tablée | `apps/sheets/src/features/appearance/pixels/party/`, `apps/sheets/src/features/appearance/pixels/sights.ts` et `apps/sheets/src/features/companions/model/whereabouts.ts`, puis comme pour une trouvaille. |
| Une étape de guide | `apps/sheets/src/features/navigation/tours.ts`. |
| Un contrôle | `packages/ui/src/controls/` s’il sert à deux applications et ne parle ni de dés ni de fiche, avec ses textes en propriétés. Sinon il reste dans son application. |
| Un écran | Les contrôles de `packages/ui/src/controls/`, en suivant `docs/regles-interface.md`. |
| Une application | Un dossier dans `apps/`, avec son `project.json` et `"paths": {}` dans son `tsconfig.json`, puis sa ligne en haut de cette page. Elle s’habille avec les fichiers CSS de `@chroniques/ui` et prend ses contrôles dans `@chroniques/ui/controls`. ESLint la sépare des autres sans rien ajouter. Hors ligne, elle prend `offline` de `@chroniques/common/offline` dans son `vite.config.ts`. Publiée sous Sheets, elle s’ajoute aux `neighbours` de `apps/sheets/vite.config.ts`, à `scripts/gatherSite.mjs` et à `packages/ui/src/controls/Family.tsx`. |

## Ce que garde le navigateur

| Clé | Contenu | Code |
| --- | --- | --- |
| `perso_characters` | Tous les personnages. | `apps/sheets/src/shared/sheet/model/characterCollection.ts` |
| `perso_preferences` | Réglages de confort. | `apps/sheets/src/shared/preferences/preferences.ts` |
| `chroniques-language` | Langue. Dice et Portraits la suivent à leur première ouverture. | `apps/sheets/src/shared/i18n/index.ts` |
| `chroniques-des` | Le carnet. | `apps/sheets/src/features/collection/model/collectionStore.ts` |
| `chroniques-statistiques` | Statistiques complètes. | `apps/sheets/src/features/session/model/tallyStore.ts` |
| `chroniques-seance:<id>` | Séance en cours d’un personnage. | `apps/sheets/src/features/session/model/sessionStore.ts` |
| `chroniques-album:<id>` | Séances finies d’un personnage. | `apps/sheets/src/features/session/model/album.ts` |
| `chroniques-copies` | Date des dernières copies. | `apps/sheets/src/features/file-actions/model/copies.ts` |
| `chroniques-opening` | Couleurs du dé qui roule à l’ouverture. | `apps/sheets/src/app/lib/opening.ts` |

## Les tests

- À côté de chaque module, `*.test.ts` pour ce qui se calcule. `npm test` les lance tous.
- `apps/sheets-e2e/` pour les parcours entiers, sur ordinateur et téléphone émulé. Un test qui donnerait la même chose sur tous les écrans porte `ANY_SCREEN` : il ne tourne que sur ordinateur. `apps/sheets-e2e/fixtures.js` contient la fiche de test et les gestes communs, `apps/sheets-e2e/helpers/` les commandes et les dés truqués.
- `packages/portrait/src/former.test.ts` compare des portraits d’avant la 6.5.0 à leur empreinte : s’il échoue, des personnages ont changé de visage.
- Avant de livrer : `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`.
