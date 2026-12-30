# Règles de l’interface

Ce que chaque application Chroniques respecte, pour qu’on passe de l’une à l’autre sans rien réapprendre. Les contrôles de `packages/ui/` en appliquent déjà une bonne part : cette page aide à composer un écran avec eux. Une règle qui gêne se change ici, pour toutes les applications, au lieu d’être contournée dans une seule.

## L’écran

- **L’essentiel prend la place.** La fiche, la boîte à dés ou le mur de portraits occupe la page. Ce qui la modifie s’ouvre sur un côté (`.drawer`), et on voit le résultat pendant qu’on choisit. Une fenêtre (`.app-modal`) arrête tout : elle sert à ce qui se consulte à part, comme les paramètres ou un bilan, et aux décisions.
- **Bandeau sombre pour la structure, parchemin pour le contenu.** La barre, les onglets et les titres sont taillés dans `--band`. Ce qu’on lit est sur `--parch` ou `--section-bg`, et ce qu’on remplit sur `--paper`.
- **Sur téléphone, la navigation est en bas** (`.tabs`), sous le pouce, et ce qui s’ouvre monte du bas. À partir de 320 px de large, rien ne dépasse.
- **On passe d’une application à l’autre.** Les réglages de Dice et de Portraits, et l’aide de Sheets, mènent aux voisines (`Family`). Installée, une application n’a ni barre d’adresse ni retour : ce lien est le seul chemin.
- **On peut toujours sortir.** Échap ferme ce qui est ouvert. Une fenêtre a aussi une croix et se ferme d’un clic à côté, sauf quand une réponse est indispensable.

## Les actions

- **Un seul bouton plein à la fois** (`.primary`), pour ce qu’on est venu faire. Les autres sont encadrés (`.framed`), nus (`.secondary`) ou discrets (`.quiet`).
- **Un choix se fait en un clic.** Les réponses sont toutes en vue : `Segments` pour quelques mots que tout le monde connaît, `Choice` pour le reste, `Switch` pour oui ou non. Une liste déroulante ne sert que si les réponses sont trop nombreuses. Quand une réponse se dessine, on la montre au lieu de la nommer, et une seule question reste ouverte à la fois.
- **Annuler plutôt que confirmer.** Ce qui peut revenir se fait tout de suite, et « Annuler » reste à portée. On ne demande confirmation que pour ce qui serait perdu pour de bon, comme un personnage supprimé.

## Les couleurs et les lettres

- **Ce qui suit le thème prend ses couleurs dans `packages/ui/src/tokens.css`**, jamais à la main. Un thème peut avoir une barre pâle : sur `--band`, on écrit avec `--on-band`, pas en blanc.
- **`--accent` est la couleur des actions et de ce qui est choisi.** `--gold` est pour les filets et les icônes, trop clair pour du texte : un texte doré prend `--gold-text`.
- **La couleur d’un dé ne sert qu’aux dés** et à ce qui les lance. Dans Sheets, le d20 prend celle du thème, sauf si on lui en choisit une.
- **Les titres sont en `--display-font`, le reste en `--ui-font`.** Un thème peut changer les deux, donc on ne nomme pas la police. Rien ne descend sous 12 px, sauf un chiffre dans un petit dé et quelques mots sur les écrans les plus étroits. Rien n’est en capitales, sauf l’annonce d’un critique.

## Pour tout le monde

- **Tout texte se lit dans tous les thèmes**, avec un contraste d’au moins 4,5 pour 1. `--ink-light` est le plus pâle pour ce qui se lit, `--faint` ne sert qu’aux champs vides et à ce qui est inactif.
- **Ce qui se touche fait au moins 42 px**, sur tablette comme sur téléphone. `--finger` donne cette taille au doigt et vaut zéro sous une souris : on écrit `max(30px, var(--finger))`. Un nom qu’on peut toucher garde sa taille et répond un peu autour de lui (`.reach`). Il y a deux exceptions. Les points d’une réserve ne sont grands qu’en hauteur, puisqu’ils font tous la même chose. Dans Dice, la pastille qui retire un dé partage le coin de ce dé, et les plus petits téléphones serrent un peu les dés et les signes de la formule.
- **On voit où est le clavier**, et une icône seule porte un nom (`aria-label`).
- **Qui demande moins d’animations en a moins**, que ce soit au système ou à l’application. `packages/ui/src/helpers.css` arrête celles des styles, et `prefersStillness` de `packages/common/src/stillness.ts` répond à celles du code.
- **Chaque texte existe en français et en anglais.** La première visite suit le navigateur, et une langue s’écrit dans sa propre langue.
