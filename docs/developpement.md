# Développer

La [carte du code](carte-du-code.md) dit où se trouve quoi et quels fichiers toucher, [origine et décisions](decisions.md) pourquoi c’est fait ainsi.

## Les commandes

Toutes se lancent depuis la racine, avec Node.js 26.14.0 (voir `.nvmrc`).

| Commande | Ce qu’elle fait |
| --- | --- |
| `npm run dev` | Sheets en développement, sur <http://localhost:5173/chroniques-sheets/> |
| `npm run dev:dice` | Dice en développement, sur <http://localhost:5174/chroniques-sheets/dice/> |
| `npm run dev:portraits` | Portraits en développement, sur <http://localhost:5175/chroniques-sheets/portraits/>. Les trois peuvent tourner ensemble. |
| `npm run lint`, `npm run typecheck`, `npm test` | Les contrôles de tous les projets |
| `npm run test:e2e`, `npm run test:e2e:dice`, `npm run test:e2e:portraits` | Les parcours dans un vrai navigateur |
| `npm run build`, `npm run build:dice`, `npm run build:portraits` | Un build par application web |
| `npm run build:obsidian` | Les deux plugins Obsidian |
| `npm run preview`, `npm run preview:dice`, `npm run preview:portraits` | Le build, servi comme en ligne |
| `npm run build:site`, `npm run preview:site` | Les trois applications web ensemble, comme GitHub Pages les sert, sur <http://localhost:4173/chroniques-sheets/> |
| `npm run photos` | Refait les images des jeux de dés, après un changement de leur matière |
| `npm run icons` | Refait les icônes des trois applications web, après un changement du logo |
| `npm run opening` | Refait le dé qui roule pendant l’ouverture de Sheets, dans son `index.html` |

Les dépendances principales sont React 19, Vite, three.js pour le rendu des dés et cannon-es pour leur physique. ESLint applique les règles Airbnb adaptées à TypeScript
et React, et `npm run typecheck` vérifie les types avec `tsc` (la CI lance les deux). Les tests
utilisent le runner natif de Node.js. Les polices sont embarquées via Fontsource, sans appel
réseau, pour que l’application fonctionne hors ligne dès le premier lancement.

Les tests E2E s’ouvrent dans un navigateur en français, sauf ceux qui vérifient la première visite. Ils utilisent Playwright sur Chromium bureau, et sur mobile émulé pour ce qui dépend de l’écran. Ils se limitent à ce que les tests
unitaires ne peuvent pas prouver : parcours complets, gestes, téléphone et sécurité des données. Un nouveau test suit
un parcours. Il ne mesure ni pixels, ni couleurs, ni durées : ces valeurs changent avec la machine. `npm run test:e2e`
construit l’application et la sert en local pour vérifier aussi le chemin de production et le mode hors ligne.
Installez le navigateur une fois avec `npx playwright install chromium`.

## L’espace de travail

Lancez les commandes depuis la racine. npm relie les applications et les paquets avec un seul fichier de verrouillage.
Nx 24.0.0 orchestre les scripts avec son cache local. Le dépôt utilise TypeScript 7. Vérifiez la compatibilité
des dépendances avant toute mise à niveau de Nx : à partir de la 24.1, il demande TypeScript 6 au plus. En attendant,
`overrides`, dans `package.json`, corrige les failles connues de trois de ses dépendances. À retirer avec la mise à niveau. Les paquets sont privés et leurs versions sont indépendantes.

| Projet Nx | Rôle | Commande ciblée |
| --- | --- | --- |
| `sheets` | Fiches et données du navigateur | `npx nx dev sheets` |
| `dice` | Boîte à dés autonome | `npx nx dev dice` |
| `portraits` | Portraits et jetons des personnages non joueurs | `npx nx dev portraits` |
| `sheets-e2e` | Parcours Playwright de Sheets | `npx nx e2e sheets-e2e` |
| `dice-e2e` | Parcours Playwright de Dice | `npx nx e2e dice-e2e` |
| `portraits-e2e` | Parcours Playwright de Portraits | `npx nx e2e portraits-e2e` |
| `obsidian-dice` | Intégration à Dice Roller | `npx nx build obsidian-dice` |
| `obsidian-portraits` | Portraits et jetons dans les notes d’Obsidian | `npx nx build obsidian-portraits` |
| `common` | Pixel art et petits outils du navigateur, sans rien sur les dés | `npx nx typecheck common` |
| `ui` | Couleurs, thèmes, polices, logo et contrôles de toutes les applications | `npx nx typecheck ui` |
| `portrait` | Dessin d’un personnage, jetons, tirage par métier et éditeur | `npx nx test portrait` |
| `dice-core` | Expressions, calculs, relances | `npx nx test dice-core` |
| `dice-3d` | Physique, rendu, jeux de dés et photos | `npx nx test dice-3d` |
| `dice-react` | Composants et hooks du lanceur | `npx nx typecheck dice-react` |

Les bibliothèques exposent leurs sources TypeScript à Vite. Les consommateurs passent par les points
d’entrée déclarés dans chaque manifeste. Les imports dynamiques du rendu préservent le chargement différé.
`npx nx graph` montre les dépendances. Pour vérifier les projets concernés par une branche après avoir actualisé
`origin/main`, utilisez `npx nx affected -t lint typecheck test build --base=origin/main --head=HEAD`.
Sur une demande de fusion, la CI fait de même : une modification de Dice ne relance pas les parcours de Sheets.
Avant une mise en ligne, elle contrôle tout. GitHub Pages sert le contenu de `dist/site/`
sous `/chroniques-sheets/` : Sheets à la racine, Dice dans `dice/` et Portraits dans `portraits/`. `scripts/gatherSite.mjs`
les y rassemble, et refuse un build fait pour une autre adresse. Les dossiers installables des plugins restent distincts.

## L’organisation de Sheets

Le code de Sheets suit une organisation par fonctionnalité, inspirée de Bulletproof React : le code d’une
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
- `apps/sheets/public/` contient les ressources statiques copiées telles quelles dans la sortie de production.
  Les fichiers de `apps/sheets/dist/` sont générés par Vite et ne doivent pas être modifiés à la main.

Les imports `@/…` partent de `apps/sheets/src/`. Gardez les modules proches du domaine qui en est responsable et
limitez `shared/` au code qui a réellement plusieurs consommateurs.
