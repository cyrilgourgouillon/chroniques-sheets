# Chroniques Sheets — Fiche de personnage

<https://github.com/cyrilgourgouillon/chroniques-sheets>

Chroniques Sheets permet de gérer plusieurs fiches de personnage dans un navigateur. Les fiches sont
enregistrées localement et peuvent être exportées ou importées en JSON. L’interface est disponible
en français et en anglais.

## Fonctionnalités

- Toute la fiche sur une seule page : points de vie, défenses, caractéristiques, compétences, attaques, capacités, sorts avec leurs emplacements, sac, quêtes et notes. Chaque jet est à un clic, et chaque chose se modifie là où elle se lit.
- Expressions de dés personnalisées pour les armes, les sorts, les capacités et les objets.
- Portrait pixel-art personnalisable.
- Calculs automatiques pour bonus et emplacements de sorts, y compris la magie de pacte de l’occultiste.
- Dés 3D, jets et historique des derniers lancers, avec avantage et dés à garder (`4d6kh3`).
- Une recherche qui trouve et qui agit : un nom, un nombre signé, des dés ou une commande.
- Sur téléphone, la fiche se lit par chapitres, avec les PV et la CA toujours en vue.
- Tour rapide guidé, accessible depuis l’aide et proposé à la création ou à l’import du premier personnage.
- Suivi du combat tour par tour, pour qui le veut, et bilan de séance à partager en image.
- Thèmes, place des blocs et réduction des animations.
- Sauvegarde auto, import/export JSON et mode hors ligne.
- Liaison directe avec un fichier JSON sur Chrome, Edge et Vivaldi pour ordinateur.

### Nouveautés de la 6.1.0

Les fichiers JSON des versions précédentes s’ouvrent tels quels. Une version antérieure ignore le suivi du combat et le rythme des emplacements de sorts, et ne les réexporte pas.

- « Suivre le combat », en haut des attaques (ou `T`), ouvre une barre au-dessus des dés : le numéro du tour, l’action, l’action bonus et la réaction qu’il reste, et « Nouveau tour ». Rien ne s’affiche tant qu’on ne l’a pas demandé.
  - Pendant un combat, une attaque prend l’action. Un sort prend ce que dit son temps d’incantation. Chaque pastille se dépense ou se rend aussi d’un clic.
  - Un état, une concentration ou un effet peut durer un nombre de tours. Il en perd un à chaque nouveau tour, et prend fin de lui-même. Un repos met fin à tout ce qui se compte en tours.
  - Les effets se nomment librement dans le volet des états, ou depuis la recherche : `effet bénédiction 10`, `+empoisonné 3`.
- La bourse fait la monnaie. Payer 5 po avec 3 po et 2 pp casse une pièce de platine et rend la différence ; une bourse trop légère refuse. Le volet des pièces donne les équivalences, casse ou regroupe les pièces, et compte le tout en or. Depuis la recherche : `-5 po`, `20 po en pp`, ou `15 pa` pour savoir ce que cela vaut.
- Le bilan de séance (`S`, ou la coupe dans la barre du haut) compte tout seul les 20 et les 1 naturels, le plus gros coup, les dégâts, les soins, les sorts et l’or. Il décerne un titre et tient sur une image à copier, télécharger ou partager. Ce qu’on annule n’est plus compté. Une nouvelle séance commence après cinq heures sans jouer. Le bilan reste sur l’appareil : il ne fait partie ni de la fiche, ni de ses exports.
- Pendant un repos long, le personnage s’endort près d’un feu de camp. Il dort encore un instant dans son portrait une fois le repos fini. À force de nuits dehors, il pourrait ne plus dormir seul : quelque chose le regarde déjà, entre les arbres.
- Pendant un repos court, il casse la croûte à l’ombre d’un chêne. Chaque dé de vie dépensé est une bouchée. Tous les repos ne se ressemblent pas : gardez un œil sur le ciel, et sur le fromage.
- Le portrait est plus grand sur la fiche, et il vit ce qu’elle raconte. Il encaisse les dégâts, reprend des couleurs avec les soins et n’est pas très fier d’un 1 naturel. À 0 PV, trois bougies veillent sur le personnage : un échec en souffle une, une réussite ravive les autres.
- Au troisième échec contre la mort, une petite colline dit au revoir au personnage. Les nuits et les jours y passent. On peut le laisser reposer ou le ramener à 1 PV, et y revenir avec « Se recueillir ».
- Un nouveau niveau s’affiche avec le portrait du personnage. Aux niveaux 5, 11 et 17, on voit le nouveau métal couler dans son cadre.
- Les emplacements de sorts ont leur propre volet. Il s’ouvre depuis le titre de chaque niveau de sort, depuis le DD en haut du bloc Magie ou depuis la recherche. On y choisit le rythme de la classe : complet pour un magicien, demi pour un paladin ou un rôdeur, tiers pour un chevalier occulte, ou pacte pour un occultiste. La fiche le propose d’elle-même quand la classe et les emplacements ne vont pas ensemble. Chaque niveau reçoit aussi le nombre qu’on veut, pour un multiclassage ou une règle de la table.
- Le champ des PV comprend `12/2` pour des dégâts résistés, comme la recherche.
- Les fiches sont mieux protégées. L’application demande au navigateur de ne pas effacer ce qu’elle enregistre, et rappelle de faire une copie quand un personnage a changé et que la dernière date de plus d’un mois.
- Les en-têtes des blocs tiennent sur une seule ligne, du plus petit téléphone au grand écran.
- La face du 20 porte l’emblème du jeu de dés : une étoile pour les gemmes. Les autres sont à découvrir.
- Les expressions de jet acceptent jusqu’à 40 dés, tous groupes confondus.
- Chaque jeu de dés fête le 20 naturel à sa façon.
- Un 1 naturel attire toujours la foudre et la pluie, mais ne fend plus la table.
- Les compétences se lisent d’un trait : le même hexagone plein et la même graisse sur chaque ligne. Un point signale une maîtrise, deux points une expertise.
- Un clic en dehors du volet de modification le ferme, comme Échap. Ce qui a été tapé est gardé ; un repos ou un niveau qu’on n’a pas validé n’est pas pris.
- On raconte que certains exploits laissent des dés sur la table, et qu’une boîte entière s’ouvre à qui connaît le vieux code, ou à qui insiste vraiment sur le d20.
- La première trouvaille ouvre un carnet, dans le menu du haut. Chaque secret y a sa tuile, avec un dessin, la date et les témoins une fois trouvé, et un « ? » d’ici là.
- La recherche comprend quelques mots qu’elle ne propose jamais. Le bas de la page a du cœur, et le haut finit par perdre patience.
- Le premier lancer ne se fait plus attendre : les dés se préparent en arrière-plan dès que la fiche est affichée, tout comme les effets du 20 et du 1 naturels.
- Nouveau logo : l’étoile d’inspiration sur l’hexagone d’un d20. L’icône remplit enfin toute la forme de celles de l’iPhone et d’Android, sans bord doré. Sous l’icône, l’application s’appelle « Chroniques », un nom assez court pour ne pas être coupé.
- L’historique garde les 30 dernières modifications au lieu de 10.
- Correction : le bandeau du haut prend la couleur du thème dès l’ouverture. Il gardait celle du thème précédent, ou du guerrier.

### Nouveautés de la 6.0.0

La fiche a été redessinée. Les fichiers JSON ne changent pas : ceux des versions précédentes s’ouvrent tels quels, et ceux de la 6.0.0 restent lisibles par la 5.2.0.

- Une seule page remplace la fiche et le résumé de combat. En haut, un bandeau donne les PV, la CA, l’initiative, l’inspiration et les repos ; il reste résumé dans la barre du haut quand la page défile. Viennent ensuite les caractéristiques et les compétences, séparées, puis un bloc par arme, capacité, sort et quête. Les anciens liens vers le résumé de combat ouvrent la fiche.
- Trois signes à retenir : une forme de dé se lance, un rond se dépense, un nom s’ouvre. Un hexagone plein signale une maîtrise, un anneau une expertise.
- Les compétences se lisent d’un coup d’œil : le bonus d’abord, dans la couleur vive de sa caractéristique, puis le nom. Toute la ligne lance le dé.
- Les champs laissent la place à des volets, un par sujet, ouverts depuis ce qu’on veut modifier. Les réponses courantes se choisissent en un clic, le résultat s’affiche en direct et « Annuler » rend la fiche comme elle était à l’ouverture. Quand un volet mène à un autre, un lien en haut ramène au précédent.
- « Ranger » replie une arme, une capacité ou un sort à la fin de son bloc. C’est l’ancienne case « Résumé combat ».
- Une barre de dés reste en bas de la page : avantage ou désavantage pour le prochain d20, dés seuls, jets favoris et dernier jet. « Dés » ouvre les jets libres, les favoris et l’historique.
- La recherche est dans la barre du haut (`Ctrl`/`⌘` + `K` ou `/`). Elle ouvre aussi le volet de n’importe quelle ligne. `+inspiration` et `-inspiration` donnent ou retirent l’inspiration, comme la touche `I`.
- La recherche comprend aussi ce qu’on dit à la table :
  - des dégâts typés ou résistés (`-12 feu`, `-12/2`), et les PV à remettre d’aplomb (`pv 35`) ;
  - ce qui se dépense et se rend (`+1 emplacement 2`, `+1 second souffle`) ;
  - un jet avec sa cible (`athlétisme dd 15`, `rapière ca 14`), une série d’attaques (`rapière x3`), le dernier jet (`encore`) et un dé de vie (`dé de vie`) ;
  - une ligne de notes (`note Brok nous a trahis`) ou le statut d’une quête (`quête luth terminée`).
- Sur téléphone, cinq chapitres (Tests, Combat, Magie, Sac, Histoire) remplacent le défilement, avec les dés au centre.
- Le portrait, toujours en pixels, se tient dans un décor choisi selon la classe ou dans l’atelier (`A`), avec la lumière du lieu. Il suit la fiche : blessé à la moitié des PV, éteint à 0, doré avec l’inspiration, il cligne des yeux et saute de joie sur un 20 naturel. Son cadre change aux niveaux 5, 11 et 17. En petit, seul le visage est montré.
- L’atelier d’avatar gagne 8 coiffures et des barbes pour toutes les espèces, montrées sur votre personnage, 17 couleurs de peau ou d’écailles, le bâton de mage et une vraie tête de drakéide.
- Les états (empoisonné, à terre, épuisement…) s’affichent sous les PV, chacun avec le rappel de son effet. Ils se prennent dans leur volet (`E`) ou depuis la recherche : `+empoisonné`, `-empoisonné`, ou `+état` et `-état` pour choisir dans la liste. L’avatar en montre les plus visibles.
- Un sort à concentration occupe le personnage dès qu’il est lancé. Des dégâts proposent aussitôt la sauvegarde de Constitution, avec le bon DD.
- « Monter de niveau » propose les PV à gagner (moyenne ou jet), montre tout ce qui change, puis rappelle ce qu’il reste à choisir. Le bandeau prévient quand l’expérience suffit.
- Une arme peut consommer un objet du sac : chaque attaque retire une flèche ou un carreau. Les objets liés se comptent sur 3.
- Les repos annoncent tout ce qu’ils rendent avant d’être pris. Des soins à 0 PV effacent les sauvegardes contre la mort.
- Les paramètres, l’historique et les personnages suivent la même présentation. Chaque thème se choisit sur un aperçu de ses couleurs, chaque personnage porte les siennes, et l’historique nomme ce qui a changé (« Rapière, dés de dégâts : 1d8 → 2d6 »).
- « Ordonner » range une liste à la souris, au doigt ou au clavier. Les blocs se placent dans deux colonnes, depuis les paramètres ou avec `B`.
- Lancer plusieurs dés à la main : ils se rassemblent autour de celui que vous saisissez, se poussent, suivent le geste et retournent à leur place si vous les relâchez sans les lancer.
- À la main, la force et la rotation viennent entièrement du geste : doucement, le dé tombe sur place ; en cercle, il part en toupie. Les réglages de force et de rotation ne servent plus qu’aux lancers automatiques, et n’apparaissent que pour eux.
- Un dé se balance et retombe de lui-même. Seul un dé coincé contre un bord ou un autre dé est couché, sur la face qu’il montre, au lieu d’être bousculé.
- Le résultat s’affiche comme un petit bloc de la fiche : le total en grand, et dessous les dés et le bonus qui le composent.
- Disparaissent avec l’ancienne fiche : le résumé de combat et ses réglages, la référence rapide, le sommaire, l’affichage compact, le repli des blocs, le filtre des sorts et celui des quêtes. La recherche et la nouvelle page font leur travail. Les raccourcis `R`, `N` et `C` ne servent plus.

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
npm run photos   # refait les images des jeux de dés, après un changement de leur matière
npm run icons    # refait le favicon et les icônes de l’application, après un changement du logo
```

Les dépendances principales sont React 19, Vite, three.js pour le rendu des dés et cannon-es pour leur physique. ESLint applique les règles Airbnb adaptées à TypeScript
et React, et `npm run typecheck` vérifie les types avec `tsc` (la CI lance les deux). Les tests
utilisent le runner natif de Node.js. Les polices sont embarquées via Fontsource, sans appel
réseau, pour que l’application fonctionne hors ligne dès le premier lancement.

Les tests E2E utilisent Playwright sur Chromium bureau et mobile émulé. Ils se limitent à ce que les tests
unitaires ne peuvent pas prouver : parcours complets, gestes, téléphone et sécurité des données. `npm run test:e2e`
construit l’application et la sert en local pour vérifier aussi le chemin de production et le mode hors ligne.
Installez le navigateur une fois avec `npx playwright install chromium`.

## Organisation du code

Le code suit une organisation par fonctionnalité, inspirée de Bulletproof React : le code d’une
fonctionnalité vit ensemble, tandis que l’application et le code réellement partagé ont leurs propres
espaces.

- `src/app/` assemble l’application : la page (`SheetPage`), la barre du haut, fournisseurs React, gestion
  globale des raccourcis, limite d’erreur et intégrations navigateur comme le service worker.
- `src/features/` contient les domaines fonctionnels : ceux qui remplissent la page (`character`, `combat`,
  `campaign`, `magic`, `inventory`), ceux qui la modifient ou l’arrangent (`editing` pour les volets,
  `layout`, `appearance`, `settings`, `history`), et le reste (`dice`, `search`, `shortcuts`,
  `navigation`, `file-actions`, `session`, `collection` pour le carnet et `surprises` pour ce qui ne s’annonce pas). Les modèles, hooks, données et API propres à un domaine restent
  dans son dossier. Les composants publics sont exposés par `index.ts`, et les opérations métier pures
  par `model/index.ts` quand le domaine en a besoin.
- `src/shared/` contient le code utilisé par plusieurs fonctionnalités. `shared/ui/` regroupe les
  éléments d’interface (dont `blocks/`, les blocs et cartes de la page), `shared/sheet/` le modèle et l’état de fiche partagés, `shared/preferences/` les
  réglages propres au navigateur, `shared/hooks/` les hooks
  communs et `shared/utils/` les utilitaires indépendants du domaine.
- `src/dev/` ne sert qu’au développement : `npm run dev` ajoute en bas à gauche un bouton « Tests », qui déclenche
  chaque animation et chaque secret d’un clic. La version construite ne le contient pas.
- Une fonctionnalité peut utiliser les exports publics d’une autre fonctionnalité ou les modules de
  `shared/`. Évitez d’importer ses fichiers internes directement ; si un module est utilisé par
  plusieurs domaines, déplacez-le vers `shared/` ou exposez-le depuis l’index du domaine propriétaire.
- Les fichiers `*.test.ts` restent près des modules qu’ils couvrent. `npm test` les exécute avec le
  runner natif de Node.js.
- `src/styles/` contient les styles globaux et les contrôles communs. Les styles associés aux fonctionnalités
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
  "metadata": { "version": "6.0.0", "formatVersion": "2.0" },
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
