# Chroniques : dés 3D

Un plugin local pour Obsidian. Il montre les dés de Chroniques Sheets à la place de ceux de
[Dice Roller](https://github.com/Obsidian-TTRPG-Community/dice-roller), qui reste nécessaire : c’est lui qui lit les
formules, calcule et affiche les résultats. Fantasy Statblocks et Initiative Tracker continuent de parler à Dice Roller,
sans rien changer.

## Le fabriquer

Depuis la racine du dépôt, avec la version Node de `.nvmrc`, exécuter `npm ci` à la première installation.

```
npm run build:obsidian
```

Le résultat est dans `apps/obsidian-dice/dist/chroniques-des/` : `main.js`, `manifest.json` et `styles.css`. Ce dossier
n’est pas suivi par git.

## L’installer

1. Copier le dossier `chroniques-des` dans `.obsidian/plugins/`, à la racine du coffre.
2. Dans Obsidian : Réglages, Modules complémentaires, recharger la liste, puis activer « Chroniques : dés 3D ».

Pour le mettre à jour, remplacer les trois fichiers et relancer Obsidian. `data.json`, qu’Obsidian ajoute à côté, garde
ce qui a été choisi.

## Choisir ses dés

- Dans le panneau de Dice Roller, avec les listes « Dés » et « Couleur ».
- Dans les réglages du plugin, en photo, avec des boutons pour les voir rouler.

La couleur est celle du d20, comme sur la fiche : l’accent d’Obsidian, ramené à la gemme la plus proche, l’une des six
gemmes, ou celle du jeu de dés, comme ses autres dés. Avec les Gemmes, les Pixels et le Billard, un autre dé change
aussi, pour ne pas en avoir deux pareils. Éclipse fait exception : son d20 est toujours le soleil.

Neuf jeux se teignent en entier : Braise, Obsidienne, Destin, Pluie de code, Papier, Phylactère, Kintsugi, Gelée et
L’Enluminé. Ceux-là prennent la couleur choisie sur tous leurs dés, avec leur 20 et leur 1 naturels. « Celle du jeu de
dés » leur rend leurs couleurs d’origine.

Tous les jeux de la fiche sont là dès le départ, même ceux qui s’y gagnent. « Au hasard » en sort un différent à chaque
lancer, effets compris.

La taille des dés et le temps qu’ils restent à l’écran viennent des réglages de Dice Roller, sous « Graphical Dice ».
Ses réglages de couleur et de police ne concernent plus que les dés qu’il montre encore lui-même.

## Quand les dés apparaissent

Dice Roller décide quand montrer des dés :

- <kbd>Maj</kbd> + clic sur un jet, toujours ;
- d’un simple clic dans les notes, avec son réglage « Always Render Dice » ;
- depuis son panneau, avec « Display graphics for Dice Tray Rolls » ;
- dans les blocs de Fantasy Statblocks, avec son réglage « Render Dice Rolls ».

Un clic pendant le lancer fait partir les dés et donne le résultat.

## Les effets

Un 20 naturel lance la fête du jeu de dés choisi, et un 1 naturel la même en ratée. La page s’assombrit le temps de l’effet, et un
clic l’arrête. Le résultat, lui, n’attend pas : il s’affiche dès que les dés sont posés.

Éclipse a les siens : la table s’éteint quand les dés roulent, et sur un 1, le soleil devient une lune qui rougit. Avec
avantage ou désavantage, l’un des deux d20 est la lune. S’il tombe un 1 et un 20 ensemble, ils viennent côte à côte, et
le dé qui compte passe devant l’autre.

Les effets suivent la règle de la fiche : un seul d20 compte dans le jet, seul, avec avantage ou avec désavantage
(`1d20+5`, `2d20kh1`). Ils se coupent dans les réglages du plugin, et ne se montrent pas à qui demande moins d’animations
à son système.

## Limites

- Les d4, d6, d8, d10, d12, d20 et d100 sont les nôtres. Dice Roller garde les siens pour les dés Fudge, Genesys et
  Fantasy AGE, et au-delà de 80 dés à la fois.
- Un dé relancé ou explosif (`r`, `!`) roule après les autres, et prend leur place à l’écran. Le résultat les compte tous.
- Le plugin remplace une fonction interne de Dice Roller (`getValue`, écrit pour la version 11.4.2). Si elle disparaît,
  il prévient et laisse à Dice Roller ses propres dés.

## Organisation

- `src/diceRoller.ts` se branche sur Dice Roller, `src/table.ts` lance les dés, `src/panel.ts` et `src/settings.ts`
  donnent le choix. Les imports passent par les points d’entrée de `@chroniques/dice-3d`.
- `src/choice.ts` décrit les réglages, `src/photos.ts` charge les images et `src/words.ts` adapte les noms communs à la langue d’Obsidian.
- L’entrée `@chroniques/dice-3d/throw` anime les résultats fournis. Le lancer manuel et React restent hors du plugin.
- Vite intègre les images et le moteur dans `main.js`. Seul le module `obsidian` est fourni par l’hôte. Les utilisateurs installent les trois fichiers sans npm.
- `src/obsidian.d.ts` décrit les API utilisées. À chaque nouvelle version, aligner le manifeste public et le `package.json` du plugin.
