# Carte du code

Où se trouve quoi, pour qui arrive dans le projet, humain ou assistant. Le [readme](../README.md) dit ce que fait l’application, [decisions.md](decisions.md) pourquoi elle est faite ainsi, et [structure-json-personnage.md](structure-json-personnage.md) décrit le format des fiches.

`src/codeMap.test.ts` vérifie que chaque chemin cité ici existe et qu’aucune fonctionnalité ne manque : en ajouter une sans la décrire fait échouer `npm test`.

## Le chemin d’une modification

1. `src/app/CharacterWorkspace.tsx` assemble la page, les volets et les fenêtres. C’est le meilleur endroit pour voir ce qui est branché sur quoi.
2. Un composant lit la fiche avec `useSheet()` (`src/shared/sheet/SheetContext.ts`) et la change avec `update` pour un champ, ou `apply` pour une transformation.
3. `src/features/character/hooks/useCharacterSheet.ts` garde le brouillon, l’historique et l’enregistrement.
4. `src/shared/sheet/model/characterCollection.ts` écrit la collection, et `src/shared/sheet/model/sheetSerializer.ts` lit et écrit les fichiers.

En mémoire, une fiche est un objet plat dont les valeurs sont des chaînes (`points_vie_actuel: "38"`). Le JSON exporté est groupé. Le passage de l’un à l’autre est dans le sérialiseur.

## L’ouverture

1. `index.html` montre d’abord un dé qui roule, seul : à ce moment, rien de l’application n’est arrivé. Il ne paraît que si l’attente se voit.
2. `public/sw.js` sert la page déjà gardée si le réseau tarde plus d’une seconde, et garde la nouvelle version pour l’ouverture suivante.
3. `src/app/lib/opening.ts` retire le dé quand la fiche est là, et retient les couleurs du thème pour la prochaine fois.

Le dé est dessiné par `scripts/drawOpening.mjs` : `npm run opening` l’écrit dans `index.html`.

## Les fonctionnalités

| Dossier | Ce qu’on y trouve |
| --- | --- |
| `src/features/appearance/` | Le portrait et toutes les scènes en pixels, dessinés par le code : feu de camp, halte, tablée des compagnons. |
| `src/features/campaign/` | Les blocs Capacités, Quêtes et Notes. |
| `src/features/character/` | Le bandeau, les caractéristiques, les compétences, l’histoire du personnage, et les règles : repos, niveau, états, tour de combat. |
| `src/features/collection/` | Le carnet et ce qu’il garde : dés gagnés, rencontres, secrets, chat. |
| `src/features/combat/` | Les attaques et la barre de suivi du tour. |
| `src/features/companions/` | Les compagnons de table : partage du portrait, invitation, fenêtre, photo de groupe. |
| `src/features/dice/` | Les lancers, les jeux de dés, la physique et les scènes 3D. Un dé relancé : `src/features/dice/model/reroll.ts` pour les règles, `src/features/dice/scene/rerollControls.ts` pour le halo et le clic. |
| `src/features/editing/` | Le volet latéral et tous ses panneaux. |
| `src/features/file-actions/` | Import, export, fichier lié, rappel de sauvegarde. |
| `src/features/history/` | L’historique des modifications : `src/features/history/model/actionLine.ts` dit ce qu’était chaque action, `src/features/history/model/changeNames.ts` ce qu’elle a changé. |
| `src/features/inventory/` | Le sac et la bourse. |
| `src/features/json/` | Le JSON de la fiche : l’arbre, le texte, la recherche et les erreurs situées. |
| `src/features/layout/` | La place des blocs sur la page. |
| `src/features/magic/` | Les sorts et leurs emplacements. |
| `src/features/navigation/` | Les chapitres sur téléphone, le tour rapide et les guides. |
| `src/features/search/` | La recherche et ses commandes. |
| `src/features/session/` | Le bilan de séance et les statistiques complètes. `src/features/session/cardParts.ts` sert à toutes les images à partager. |
| `src/features/settings/` | La fenêtre des paramètres. |
| `src/features/shortcuts/` | Les raccourcis clavier et la fenêtre d’aide. |
| `src/features/surprises/` | Ce qui ne s’annonce pas. |

Le code commun est dans `src/shared/` : `src/shared/sheet/` (modèle de la fiche), `src/shared/i18n/` (textes), `src/shared/ui/` (éléments d’interface), `src/shared/theme/` (thèmes), `src/shared/preferences/` (réglages du navigateur), `src/shared/hooks/` et `src/shared/utils/`. Le plugin Obsidian vit dans `obsidian_plugin/` et réutilise les dés de l’application.

## Pour ajouter…

| Quoi | Fichiers à toucher |
| --- | --- |
| Un texte | `src/shared/i18n/messages/`, toujours en français et en anglais. |
| Un champ de la fiche | `src/shared/sheet/model/sheetSerializer.ts`, le nom lisible dans `src/features/history/model/changeNames.ts`, puis `docs/structure-json-personnage.md` et `docs/exemple-personnage.json`. |
| Une colonne d’arme, de sort, de quête… | `src/shared/sheet/sheetLists.ts`, puis comme pour un champ. |
| Un panneau du volet | `src/shared/sheet/editing.ts`, `src/features/editing/EditDrawer.tsx` et `src/features/editing/panels/`. |
| Une fenêtre | `src/app/hooks/useSheetTools.ts` et `src/app/CharacterWorkspace.tsx`. |
| Un bloc de la page | `src/shared/sheet/sections.ts`, `src/shared/sheet/tileLayout.ts` et `src/app/SheetPage.tsx`. |
| Une commande de recherche | `src/features/search/model/paletteCommands.ts`. Ses mots ne doivent évoquer aucun secret : `src/features/search/model/palette.test.ts` le vérifie. |
| Un réglage du navigateur | `src/shared/preferences/preferences.ts`, `src/features/settings/SettingsModal.tsx`, puis `TOGGLES` dans `src/features/search/model/paletteCommands.ts`. |
| Un raccourci clavier | `src/features/shortcuts/shortcuts.ts`, puis `runShortcut` dans `src/app/CharacterWorkspace.tsx`. |
| Un thème | `src/shared/theme/themes.ts`, `src/styles/foundations/themes.css`, et `src/styles/themes/` pour ce que les couleurs ne disent pas. |
| Un jeu de dés | `src/features/dice/model/diceSets.ts` (avec `ownHue` si tous ses dés peuvent prendre la même couleur), `src/features/dice/scene/triumphs/` et `src/features/dice/scene/disasters/` (`plane.ts` pour une image calculée point par point, `grains.ts` pour des milliers de grains), `src/features/collection/model/deeds.ts`, puis `npm run photos`. |
| Une trouvaille du carnet | `src/features/collection/model/keepsakes.ts`, `src/features/collection/model/notebookPages.ts`, `src/features/collection/model/clues.ts`. |
| Une surprise | Comme une trouvaille, et elle se tait quand `plainSheet` est actif : `e2e/plain.spec.js` en provoque la plupart, à compléter avec la nouvelle. |
| Un lieu pour la tablée | `src/features/appearance/pixels/party/`, `src/features/appearance/pixels/sights.ts` et `src/features/companions/model/whereabouts.ts`, puis comme pour une trouvaille. |
| Une étape de guide | `src/features/navigation/tours.ts`. |

## Ce que garde le navigateur

| Clé | Contenu | Code |
| --- | --- | --- |
| `perso_characters` | Tous les personnages. | `src/shared/sheet/model/characterCollection.ts` |
| `perso_preferences` | Réglages de confort. | `src/shared/preferences/preferences.ts` |
| `chroniques-language` | Langue. | `src/shared/i18n/index.ts` |
| `chroniques-des` | Le carnet. | `src/features/collection/model/collectionStore.ts` |
| `chroniques-statistiques` | Statistiques complètes. | `src/features/session/model/tallyStore.ts` |
| `chroniques-seance:<id>` | Séance en cours d’un personnage. | `src/features/session/model/sessionStore.ts` |
| `chroniques-copies` | Date des dernières copies. | `src/features/file-actions/model/copies.ts` |
| `chroniques-opening` | Couleurs du dé qui roule à l’ouverture. | `src/app/lib/opening.ts` |

## Les tests

- À côté de chaque module, `*.test.ts` pour ce qui se calcule. `npm test` les lance tous.
- `e2e/` pour les parcours entiers, sur ordinateur et téléphone émulé. Un test qui donnerait la même chose sur tous les écrans porte `ANY_SCREEN` : il ne tourne que sur ordinateur. `e2e/fixtures.js` contient la fiche de test et les gestes communs, `e2e/helpers/` les commandes et les dés truqués.
- Avant de livrer : `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`.
