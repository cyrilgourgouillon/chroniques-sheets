# Origine et décisions

Ce que le code ne dit pas de lui-même : d’où vient l’application, et les choix qu’il ne faut pas défaire sans y penser. Une ligne par choix suffit. Quand l’un d’eux change, corrigez-le ici au lieu d’en ajouter un autre à la suite.

## D’où elle vient

Le projet commence le 3 août 2026 sous le nom de « Fiche Perso » : une fiche de personnage de jeu de rôle, en français, qui tient entièrement dans le navigateur, sans compte ni serveur, et voyage en fichier JSON. Elle est publiée sur GitHub Pages le jour même.

| Version | Date | Ce qui change |
| --- | --- | --- |
| 1.x | septembre et octobre 2026 | Avatar, colonnes à arranger, actions rapides. |
| 2.0.0 | 27 octobre 2026 | Passage à TypeScript. |
| 3.0.0 | 5 décembre 2026 | Code rangé par fonctionnalité, premiers tests dans un vrai navigateur, éditeur JSON. L’anglais arrive en 3.2.0. |
| 4.0.0 | 7 décembre 2026 | Plusieurs personnages. Le nom « Chroniques Sheets » suit en 4.1.1, le guide du format JSON en 4.2.1. |
| 5.0.0 | 19 décembre 2026 | Plusieurs dés lancés à la main d’un seul geste. Ils passent à three.js en 5.2.0. |
| 6.0.0 | 22 décembre 2026 | Une seule page remplace la fiche et le résumé de combat. |
| 6.1.x | 22 et 23 décembre 2026 | Jeux de dés à gagner, carnet, suivi du combat. |
| 6.2.0 | 24 décembre 2026 | Thèmes, statistiques complètes, guides, plugin Obsidian. |
| 6.3.0 | 24 décembre 2026 | Compagnons de table. |
| 6.3.1 | 25 décembre 2026 | Avantage au doigt sur iPhone et iPad, réglages de confort, fiche sobre. |
| 6.4.0 | 25 décembre 2026 | Un dé arrêté se relance d’un clic. L’historique se lit d’un coup d’œil, et ce qu’on annule se rétablit. |
| 6.5.0 | 30 décembre 2026 | Émotions, objets et tenues de plus dans l’atelier, partagé avec la nouvelle application Portraits. |
| 6.6.0 | 30 décembre 2026 | Album des séances, fiche d’exemple et langue du navigateur dès la première visite. |
| 6.7.0 | 30 décembre 2026 | Un style copié dans Portraits se colle sur son personnage. |

## Les données d’abord

- **Tout reste chez la personne qui joue.** Ni compte, ni serveur, ni mesure d’audience. Partager, c’est envoyer un fichier ou un texte.
- **Une fiche ancienne s’ouvre toujours.** Tous les formats passés restent importables, et ce qu’on ne reconnaît pas est conservé si possible. Un nouveau champ se garde en texte, pour qu’une version plus ancienne le transporte sans le comprendre.
- **Un nouveau champ du portrait s’écrit dans `other`.** Une version plus ancienne efface ce qu’elle ne connaît pas dans `avatar` quand elle enregistre une fiche, et garde tout `other`. Chez un compagnon, elle ne garde que les colonnes qu’elle connaît : rien n’y peut changer.
- **Un personnage garde son visage.** Le dessin peut gagner des tenues et des objets, jamais changer ceux d’avant. Un test compare des fiches de la 6.4.4 à leur empreinte, au pixel près.
- **La fiche propose, la personne décide.** Les valeurs calculées s’effacent devant celles qu’on saisit. Un repos ou un niveau montre ce qu’il change avant de valider, et tout peut s’annuler.
- **Annuler ne perd rien.** Ce qu’on annule reste au-dessus dans l’historique, jusqu’au prochain changement, et peut revenir : aucune confirmation n’est donc demandée. L’historique se montre en entier, sans filtre : une action cachée serait annulée avec les autres sans que personne ne le sache. Une action rétablie ne compte pas deux fois dans le carnet. Un texte écrit avec des pauses est une seule action, coupée toutes les deux minutes : sinon, quelques notes chasseraient les dégâts et les soins. L’historique garde 100 actions, le temps de quelques combats, et ne survit pas à la fermeture : il ne fait pas partie de la fiche.
- **Un avantage oublié s’ajoute, il ne relance pas.** Le premier d20 garde sa valeur, et le jet n’est compté qu’une fois. Rien n’est proposé quand le résultat a déjà changé la fiche, comme une sauvegarde contre la mort.
- **Un dé relancé ne remplace que lui-même.** On clique dessus, sur la table ou dans le résultat, et l’application ne demande pas pourquoi : la table le sait. Les autres dés gardent leur valeur, le jet n’est compté qu’une fois, et ce que le dé montrait avant reste affiché, estompé, pour que personne ne s’y perde. Une attaque qui touche enfin apporte ses dégâts, une attaque qui rate les perd. Même limite que pour l’avantage : rien ne se relance quand la fiche a déjà changé.
- **Le confort appartient au navigateur, pas à la fiche.** Langue, animations et taille des dés ne voyagent pas avec un personnage.
- **L’album des séances reste sur l’appareil.** Comme le bilan, c’est un souvenir de la table, pas une partie de la fiche. Il garde de quoi redessiner chaque carte (qui était là, à quoi ils ressemblaient), au lieu des images, trop lourdes. Quelques dés lancés chez soi ne font pas une séance, et la plus ancienne laisse sa place après la soixantième. La photo se passe toujours à l’auberge : un autre lieu se mérite sur le moment.
- **Rien d’inventé.** Un compagnon n’affiche ni points de vie ni état : sans synchronisation, ce serait faux au bout d’un tour.

## L’application

- **Elle marche hors ligne.** Polices embarquées, service worker, aucun appel réseau.
- **La première visite parle la langue du navigateur.** Ensuite, c’est celle qu’on a choisie. Qui avait déjà une fiche avant la 6.6.0 reste en français : c’était la seule langue tant qu’on n’en changeait pas.
- **Un réseau lent ne retient pas la fiche.** Passé une seconde, on ouvre la version déjà là. Une nouvelle version sert alors à l’ouverture d’après, et seulement si tous ses fichiers sont arrivés.
- **Peu de dépendances.** React, three.js et cannon-es pour les dés, et le CSS écrit à la main. Une bibliothèque de plus doit rendre un service qu’on ne peut pas écrire simplement.
- **Le téléphone compte autant que l’ordinateur.** Une fenêtre doit tenir à l’écran sans défiler quand c’est possible.
- **Au doigt, un d20 demande avant de se lancer.** Le menu s’ouvre sous le doigt, « Normal » au milieu : deux touches au même endroit font un jet normal. Une souris lance tout de suite, puisqu’elle a le clic droit. C’est l’écran qui dit s’il est tactile, jamais le clic : sur iPhone et iPad, tous les navigateurs font passer le doigt pour une souris. Un réglage supprime la question, sauf pour les dégâts critiques, qui n’ont pas d’autre chemin au doigt. Pas d’appui long pour la remplacer : rien ne l’annonce, et quand le doigt se relève, Safari clique sur le menu qui vient de s’ouvrir dessous.
- **Tant que les dés sont sur la table, la fiche attend.** Un clic à côté les range, sans rien toucher dessous : un dé manqué de peu ne doit pas retirer des points de vie. La page défile quand même, et le clavier reste libre.
- **Les dés 3D montrent un résultat, ils ne le décident pas.** Le nombre est tiré d’abord, puis le dé est préparé pour tomber dessus.

## L’allure

- **Le portrait et les scènes sont en pixel art, dessinés par le code.** Pas d’images à télécharger. Seules les photos des jeux de dés sont des fichiers, refaits avec `npm run photos`.
- **Des animations courtes, qui ne bloquent rien.** Deux secondes suffisent pour dire qu’un repos est fini. Avec moins d’animations demandées, une image fixe dit la même chose.
- **Un jeu de dés d’une seule couleur la garde tant qu’on n’en demande pas une autre.** Ensuite, tout suit : les dés, le 20, le 1 et la carte. Les scènes sont écrites une fois, dans la teinte du jeu, et recolorées au moment du dessin. Seule cette teinte bouge : l’or qui répare reste de l’or.
- **Les scènes du 20 et du 1 restent autour du dé, et ne touchent pas au fond de la page.** Le fond est le même du lancer à la fin. Seule Éclipse prend tout l’écran, et la pluie de code et la nuit débordent exprès. Un test le vérifie.
- **Une scène ne s’arrête que quand plus rien n’y bouge.** À la fin de sa durée, la dernière image reste à l’écran : ce qui bougeait encore s’y figerait. Celles qui restent vivantes continuent jusqu’à la fermeture du résultat. Un test le vérifie pour chaque 20 et chaque 1.
- **Le 1 est le 20 qui tourne mal.** Même symbole, même matière, autre fin. Des effets et des symboles, pas de gros objets modélisés. Les particules accompagnent la scène, elles ne la forment pas. Aucune lumière ne clignote.
- **Un jeu de dés peut changer de visage, jamais d’identifiant.** Les fiches et les carnets qui l’ont déjà le gardent, et les mots qui y menaient avant y mènent encore.
- **Aucun effet ne coûte plus cher que le 20 naturel du Trésor de dragon.** On mesure sur un téléphone ralenti avant de livrer.

## Ce qui ne s’annonce pas

- **Un secret ne se devine pas à l’interface.** La recherche ne propose jamais un mot secret, et le carnet n’existe pas avant la première trouvaille. Ensuite, une tuile « ? » tient la place de chacun.
- **On peut s’en passer.** « Fiche sobre » fait taire tout ce qui surprend et arrête le suivi : rien ne s’ajoute au carnet, et rien n’arrive en retard quand on y revient. Le réglage n’est proposé qu’après la première trouvaille, sinon il l’annoncerait. Il ne débloque rien.
- **Un thème qui manque ne se montre pas.** Ni case vide, ni compteur.
- **La documentation ne dévoile rien.** Pas de liste des secrets ni de façon de les trouver, ici ou dans le readme. Les images laissent un « ? » à la place.
- **Ce qui dépend des dés les plus rares ne compte pas dans « tout trouvé ».** Personne n’est censé les avoir.

## Les applications et les dés

- Les cinq applications et les six paquets partagent un dépôt Nx et des versions indépendantes. Les paquets privés sont consommés directement par les applications. Chaque build Vite contient ses dépendances.
- `packages/common/` porte ce qui ne parle pas de dés : de quoi dessiner en pixels, la trame, les pauses, la préférence de mouvement, la langue du navigateur, les fichiers et le tracé du logo. Une application sans dés n’a pas à dépendre du moteur 3D.
- `packages/ui/` est le système de design commun. Il porte l’apparence (couleurs, thèmes, polices, logo) et les contrôles que deux applications au moins utilisent : barre, onglets, sélecteur, choix, interrupteur, boutons, champs, fenêtre, volet. Un contrôle n’y entre pas en prévision, il y entre quand il sert deux fois. Il reçoit ses textes en propriétés, parce que chaque application traduit à sa façon. Les blocs et les cartes de la fiche n’y entrent pas, les puces de dés non plus : elles sont dans `packages/dice-react/`. Ce que tout écran respecte tient sur une page, [regles-interface.md](regles-interface.md).
- `packages/portrait/` dessine un personnage et porte son éditeur. Il reçoit les champs d’une fiche et ne sait rien d’elle : les blessures, l’inspiration et le niveau, c’est Sheets qui les lit. Les scènes de repos, le chat et ce qui ne s’annonce pas y restent aussi. Le dessin n’a pas besoin de React : le plugin Obsidian s’en sert dans les notes.
- **C’est le doigt qui compte, pas la largeur de l’écran.** Une tablette est aussi large qu’une fenêtre, et recevait donc des boutons faits pour une souris. Les tailles suivent `pointer: coarse`, et une fenêtre étroite garde celles du téléphone. Sous une souris, rien ne grandit.
- Dice et Portraits offrent les 24 thèmes classiques. Ceux qui se découvrent avec des dés restent à Sheets. Le thème habille le panneau, jamais la boîte ni le mur : leur bois et leur velours sont un autre choix, et un dé rouge se perdrait sur un velours rouge.
- Sur une demande de fusion, la CI ne contrôle que les projets touchés, directement ou par un paquet. Avant une mise en ligne, elle contrôle tout.
- Les suites Playwright sont des projets Nx distincts dans `apps/`. Chacune dépend uniquement de l’application web qu’elle teste.
- Chroniques Dice utilise les mêmes trois paquets que Sheets. La boîte à dés occupe tout un côté de l’écran, bord à bord, et l’autre côté porte les réglages : à gauche sur ordinateur et tablette couchée, en bas sur ce qui se tient debout. Ce panneau reprend le style de Sheets (barre, parchemin, sélecteur de mode, puces), pour que les deux applications aient un air de famille. Le résultat se pose sur le velours, et rien ne s’ouvre par-dessus les dés.
- **Dans Dice, les dés n’ont qu’un état.** Ils sont toujours saisissables, avant un jet comme après, et chacun part de là où il est : un geste les lance tous, une touche avant le jet aussi, une touche après n’en relance qu’un. Il n’y a donc pas de mode « à la main ». Sheets garde le sien, parce que ses dés n’attendent pas sur la page.
- **La carte du résultat ne dit rien deux fois.** Un dé seul, sans bonus, est déjà sur la table : elle ne le répète pas. Au-delà de dix dés, elle ne donne que le total. L’ancienne préférence de forme est ignorée à la lecture.
- **Sheets ne mène pas à Dice.** Les applications se relient entre elles, sauf là : Dice montre d’emblée tous les jeux de dés, y compris ceux que Sheets fait découvrir. Qui a une fiche a déjà ses dés.
- Dice est un outil, pas une collection : tous les jeux de dés y sont dès le départ, et rien ne s’y gagne. La documentation et les images ne montrent pas ceux que Sheets fait découvrir.
- **Portraits sert à ceux qu’on ne joue pas.** On choisit quelqu’un dans un groupe au lieu de régler un hasard : c’est plus rapide, et les surprises viennent toutes seules. Un métier resserre le hasard sur des tenues et des outils, sans quoi tout le monde a l’air déguisé.
- **Portraits ne fait ni noms, ni caractères, ni statistiques.** D’autres outils le font bien, et ses images y entrent. Pas de monstres non plus : chacun serait un dessin à part entière.
- **Portraits lit les personnages de Sheets, et n’y écrit jamais.** En ligne, les applications ont la même adresse, donc le même stockage : un clic suffit pour faire un jeton. Installées chacune de leur côté, elles peuvent être séparées par le système, donc coller un portrait marche toujours.
- **Un style ne dit pas qui on est.** « Coller un style » remplace toute l’apparence et ne touche ni au nom, ni à la classe, ni à l’espèce écrite sur la fiche. Ce que l’autre portrait laissait à son espèce ou à sa classe est fixé au passage, sinon il ne se ressemblerait plus. Un collage est un seul geste, et compte pour un.
- **Un avis de recherche n’est pas un nouveau dessin.** C’est le portrait, vieilli, et les mots de la personne qui joue. Les cartes d’objets et de sorts restent aux outils qui les font bien.
- **Le plugin de portraits tire et range, il ne retouche pas.** L’éditeur demande React et une grande fenêtre. On copie, on retouche dans Portraits, on recolle.
- **L’état d’un jeton reste dans Portraits.** Dans Sheets, il vient de la fiche. L’envoyer avec un portrait serait faux au premier soin.
- **Un jeton est rond, et un chapeau en dépasse.** « Sans anneau » laisse la place à l’outil qui ajoute le sien.
- Chaque application possède ses données. Le calcul des expressions reste indépendant du navigateur. Le rendu accepte un résultat déjà tiré afin que Dice Roller garde la maîtrise des nombres.
- Le chemin de GitHub Pages, les clés de stockage, le format JSON et la portée du service worker restent stables pendant la migration. Seule la version de Sheets accompagne les exports.
- Dice et Portraits sont publiées dans un sous-dossier de Sheets, `/chroniques-sheets/dice/` et `/chroniques-sheets/portraits/`, donc dans la portée de son service worker. Il les laisse passer : sans cela, il servirait la fiche à leur place hors ligne. La liste est dans `apps/sheets/vite.config.ts`. Les trois applications partagent le même service worker, `packages/common/offline/worker.js`, chacune avec son cache. Dans leurs manifestes, `id` est une adresse complète : `./` se lit depuis l’origine du site, et les ferait passer pour une seule application.
- Le cache reste local. Pour revenir en arrière après fusion, annuler la migration par un commit de réversion et laisser le workflow Pages republier la version précédente. Conserver les données du navigateur.
