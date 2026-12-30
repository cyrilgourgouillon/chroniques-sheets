# Chroniques : portraits

Un plugin local pour Obsidian. Il tire des personnages non joueurs, avec un visage en pixels et un jeton, sans quitter la
note. Rien n’est téléchargé : tout est dessiné par le plugin.

## Le fabriquer

Depuis la racine du dépôt, avec la version Node de `.nvmrc`, exécuter `npm ci` à la première installation.

```
npm run build:obsidian
```

Le résultat est dans `apps/obsidian-portraits/dist/chroniques-portraits/` : `main.js`, `manifest.json` et `styles.css`. Ce
dossier n’est pas suivi par git.

## L’installer

1. Copier le dossier `chroniques-portraits` dans `.obsidian/plugins/`, à la racine du coffre.
2. Dans Obsidian : Réglages, Modules complémentaires, recharger la liste, puis activer « Chroniques : portraits ».

Pour le mettre à jour, remplacer les trois fichiers et relancer Obsidian. `data.json`, qu’Obsidian ajoute à côté, garde
les réglages.

## S’en servir

1. Placer le curseur dans la note, puis lancer la commande « Tirer un PNJ », ou cliquer sur le masque de la barre latérale.
2. Choisir un métier et une espèce, ou rien du tout. « Tirer huit personnes » en propose d’autres.
3. Cliquer sur quelqu’un, lui donner un nom, choisir l’anneau du jeton, puis « Ajouter à la note ».

Le portrait arrive au curseur, sous les propriétés de la note s’il y était encore. Une note en lecture le reçoit à la fin.
Le jeton est enregistré à côté, avec le même nom. Sans note ouverte, les images sont seulement enregistrées.

### Retoucher

« Copier pour retoucher » donne un texte à coller dans Chroniques Portraits, avec « Importer ». Une fois la personne
changée, « Emporter », puis « Copier le compagnon », ou « Copier le style » pour quelqu’un sans nom. « Coller un portrait »,
dans la fenêtre du plugin, prend les deux. Un portrait copié dans Chroniques Sheets s’y colle aussi.

## Avec d’autres plugins

Le réglage « Écrire aussi dans les propriétés » ajoute deux liens en tête de la note :

```yaml
portrait: "[[berenice-du-port.png]]"
token: "[[berenice-du-port-jeton.png]]"
```

[Portrait Stage](https://community.obsidian.md/plugins/atlas-portrait-stage), pour Atlas VTT, cherche ses images sous ces
noms. Il est coupé au départ, parce qu’il modifie la note.

## Réglages

- **Dossier des images** : vide, elles vont avec les autres pièces jointes, là où Obsidian les range.
- **Écrire aussi dans les propriétés** : voir plus haut.

Le choix des images et de l’anneau est retenu d’une fois à l’autre.

## Organisation

- `src/modal.ts` est la fenêtre, `src/images.ts` écrit dans le coffre et dans la note, `src/note.ts` trouve où.
- `src/choice.ts` décrit les réglages, `src/settings.ts` les montre, et `src/words.ts` porte les textes.
- Le dessin et le tirage viennent de `@chroniques/portrait` et de `@chroniques/portrait/crowd`, sans l’éditeur ni React.
- `src/obsidian.d.ts` décrit les API utilisées. À chaque nouvelle version, aligner le manifeste public et le `package.json` du plugin.
