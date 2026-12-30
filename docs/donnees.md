# Ce que gardent les applications

Pour Sheets, où vont les fiches, comment elles s’exportent, et ce qui se passe avec plusieurs onglets. Ce que gardent [Dice](#dice) et [Portraits](#portraits) est à la fin. Les clés du navigateur sont dans la [carte du code](carte-du-code.md#ce-que-garde-le-navigateur).

## Les fiches et les fichiers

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
[guide de création d’un personnage en JSON](structure-json-personnage.md) fournit un
exemple à copier, décrit chaque champ et détaille les valeurs calculées par la fiche. Pour essayer
l’application avec une fiche remplie, importez
[exemple-personnage.json](exemple-personnage.json), ou choisissez « Essayer avec un exemple » à la première visite.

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

## Plusieurs onglets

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

## L’album des séances

Cinq heures sans jouer terminent une séance. Au premier jet ou changement suivant, elle rejoint `chroniques-album:<id>`, la
plus récente d’abord et soixante au plus. Chaque page garde les comptes de la séance, le portrait du personnage et de ses
compagnons ce jour-là, et rien d’autre de la fiche. L’album ne fait partie ni des exports ni des sauvegardes : ses images se
téléchargent une à une. Il s’en va avec le personnage.

## Dice

Tout est sous `chroniques-dice.*` : les réglages, la dernière formule, les 30 derniers jets et 24 favoris au plus. Dans les
réglages, « Sauvegarder » écrit les favoris dans `chroniques-dice-AAAA-MM-JJ.json`. « Restaurer » n’ajoute que ceux qui
manquent.

## Portraits

Tout reste dans le navigateur, sous `chroniques-portraits.*` : les réglages, les dix derniers groupes tirés, et ceux
qu’on garde, à quatre cents au plus. Vider les données du site efface tout, et l’application le rappelle tant que des
changements ne sont que là.

« Importer » montre aussi les personnages de Sheets quand ils sont dans le même navigateur. Portraits lit `perso_characters`
et n’y écrit jamais.

« Sauvegarder » écrit un fichier `chroniques-portraits-AAAA-MM-JJ.json` avec tous ceux qu’on garde, leurs dossiers et
leurs jetons. Le restaurer ne ramène que ceux qui manquent : qui est déjà là reste comme il est, puisqu’il a pu changer
depuis.

```text
{
  "application": "chroniques-portraits",
  "version": 1,
  "savedAt": "2026-12-30T10:00:00.000Z",
  "people": [{ "id": "…", "trade": "guard", "folder": "Le port", "token": { "ring": "foe", "number": 1, "state": "well" }, "poster": { "cause": "missing", "reason": "Parti chercher du sel", "reward": "10 po" }, "fields": { "classe": "Garde", "avatar_race": "dwarf" } }]
}
```

`fields` a les mêmes clés qu’un compagnon de Sheets. Entre les deux applications, un portrait voyage sous la forme décrite
dans [Partager un portrait](structure-json-personnage.md#partager-un-portrait) : l’état et l’anneau du jeton n’en font pas partie, ni l’avis de recherche. `poster` manque tant que personne n’a rien écrit dessus.
