# Chroniques — Fiche de personnage

<https://github.com/cyrilgourgouillon/chroniques-sheets>

Chroniques est une fiche de personnage 100 % navigateur : aucune inscription, aucun serveur,
aucune base de données. La fiche est enregistrée dans le navigateur et peut être exportée
ou importée au format JSON. L’interface est entièrement en français.

## Fonctionnalités

- Fiche complète : stats, compétences, armes (maîtrise et jets d’attaque/dégâts), sorts, équipement, quêtes et notes.
- Portrait pixel-art personnalisable.
- Calculs automatiques pour bonus et emplacements de sorts, y compris la magie de pacte de l’occultiste.
- Dés, jets et historique des derniers lancers.
- Recherche et navigation rapide par sections.
- Paramètres de mise en page, thèmes, affichage des zones de texte et réduction des animations.
- Sauvegarde auto, import/export JSON et mode hors ligne.
- Liaison directe avec un fichier JSON sur Chrome, Edge et Vivaldi pour ordinateur.

### Nouveautés

- Recherche rapide.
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

Les dépendances sont React 19 et Vite. ESLint applique les règles Airbnb adaptées à TypeScript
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
  éléments d’interface, `shared/sheet/` le modèle et l’état de fiche partagés, `shared/hooks/` les hooks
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

La fiche est enregistrée sous la clé `perso_sheet` du navigateur, quelques centaines de millisecondes
après la dernière frappe (et immédiatement quand l’onglet est masqué ou fermé). Une fiche modifiée
dans un autre onglet est reprise automatiquement. Le format v2 regroupe les
attributs selon les modules de la fiche : `character`, `life`, `characteristics`, `combat`,
`spells`, `spellSlots`, `weapons`, `classFeatures`, `equipment`, `proficiencies`, `quests`, `notes`
et `settings`. Les collections liées à un module sont stockées dans ce module sous forme de tableaux.

```json
{
  "metadata": { "version": "2.0" },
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

Les cases à cocher restent enregistrées sous forme de chaînes `'true' / 'false'`. À l’import, les
nombres et booléens sont convertis en texte et les valeurs inutilisables (objets, `null`) ignorées.
L’export téléchargé contient `metadata.generatedAt` ; la sauvegarde locale et le fichier lié n’en ont
pas, pour ne changer que lorsque la fiche change. Les tableaux
utilisent un objet par ligne pour conserver ensemble les champs d’une même entrée.

L’import accepte ce format, l’ancien format de production `{ metadata, data }`, les anciennes maps
de champs et la première forme de travail v2 `{ metadata, character, lists }`. Les données importées
sont converties vers le modèle utilisé par l’interface ; les prochaines sauvegardes et exports sont
écrits au format v2 groupé.

Sur les navigateurs de bureau compatibles avec la File System Access API, « Lier un fichier »
permet de lire et d’écrire directement la fiche liée. Les changements sont enregistrés après
300 ms et les modifications faites ailleurs sont détectées toutes les 2 secondes ou au retour
du focus. À la liaison ou à la reconnexion, si la fiche du navigateur diffère du fichier, l’application demande
laquelle garder. Pendant la liaison, si le fichier change ailleurs, le fichier sur disque prévaut. Le lien est mémorisé dans IndexedDB ;
après redémarrage, utilisez « Reconnecter » si le navigateur redemande l’autorisation. Sur les
autres navigateurs, l’import et l’export JSON habituels restent disponibles.

