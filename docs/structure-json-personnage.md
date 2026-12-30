# Créer un personnage en JSON pour Chroniques Sheets

Ce guide décrit la **fiche individuelle au format 2.0**, telle que l’importent et l’exportent Chroniques Sheets 5.0.0 et les versions suivantes. Ce qui est arrivé plus tard est signalé. Il suffit d’un éditeur de texte et des règles de votre table. Choisissez d’abord le niveau, la classe, l’espèce et l’historique, puis reportez les scores, maîtrises, points de vie et ressources accordés par ces choix. La fiche calcule les bonus et les totaux décrits ci-dessous à partir de ces données. Le nom de la classe est un libellé. Les choix de création restent à faire selon les règles de votre partie.

## Créer et importer le fichier

1. Copiez l’exemple dans un fichier texte nommé, par exemple, `iris.json`, encodé en UTF-8.
2. Personnalisez les valeurs en gardant les noms de clés et leur casse. Supprimez les propriétés inutiles. Le JSON utilise des guillemets doubles, avec une virgule seulement entre deux éléments. Écrivez les sauts de ligne d’un texte sous la forme `\n`.
3. Dans Chroniques Sheets, ouvrez **Fichier → Charger → Importer un personnage**. Si la collection est vide, vous pouvez aussi utiliser le bouton d’import de l’accueil. L’import crée et sélectionne une nouvelle fiche.

Une fiche peut commencer avec seulement `{"character":{"identity":{"characterName":"Iris"}}}`. Gardez au moins un bloc reconnu à la racine (`character`, `life`, `characteristics`, `spellSlots`, `equipment`, `proficiencies` ou `settings`). Ainsi, les tableaux comme `weapons` et `classFeatures` sont lus comme faisant partie d’une fiche groupée.

Pour partir d’une fiche complète, importez [exemple-personnage.json](exemple-personnage.json) : Isolde Brumefer, tieffeline barde de niveau 7, avec ses armes, capacités, sorts, objets, quêtes et trois compagnons de table. La même existe en anglais : [exemple-personnage.en.json](exemple-personnage.en.json).

### Exemple à copier

```json
{
  "character": {
    "identity": {
      "characterName": "Iris Vif-Argent",
      "class": "Magicien",
      "species": "Humaine",
      "background": "Sage"
    },
    "background": {
      "personality": "Je prends des notes sur tout.",
      "ideal": "Le savoir se partage."
    },
    "appearance": {
      "description": "Un manteau bleu couvert de poches.",
      "avatar": { "gender": "female", "shirtStyle": "robe", "shirtColor": "ocean" }
    },
    "traits": ["Formation d’érudite"]
  },
  "life": {
    "level": "1",
    "experience": "0",
    "inspiration": "false",
    "hitPoints": { "maximum": "8", "current": "8", "temporary": "0" },
    "hitDice": { "maximum": "1d6", "remaining": "1d6" }
  },
  "characteristics": {
    "abilities": {
      "force": "8", "dexterite": "14", "constitution": "14",
      "intelligence": "16", "sagesse": "12", "charisme": "10"
    },
    "savingThrows": { "intelligence": "true", "sagesse": "true" },
    "skills": {
      "arcanes": { "proficient": "true" },
      "histoire": { "proficient": "true" },
      "investigation": { "proficient": "true" },
      "intuition": { "proficient": "true" }
    }
  },
  "combat": { "armorClass": "12", "shield": "false", "speed": "9 m", "size": "M" },
  "weapons": [{
    "nom": "Dague", "caracteristique": "dexterite", "maitrise": "true", "jets": ["1d6 feu"],
    "degats_de": "1d4", "type_degats": "perforant"
  }],
  "classFeatures": [{
    "titre": "Récupération arcanique",
    "description": "Appliquer la règle de récupération arcanique de la table.",
    "jets": ["1d6"],
    "usages_max": "1",
    "usages_depenses": "0",
    "recup_court": "none",
    "recup_long": "all"
  }],
  "spells": {
    "casting": { "ability": "intelligence" },
    "known": [
      { "nom": "Trait de feu", "niveau": "0", "cantrip": "true", "jets": ["1d10"] },
      { "nom": "Bouclier", "niveau": "1", "temps": "1 réaction", "portee": "Personnelle" }
    ]
  },
  "spellSlots": { "pactMagic": "false", "levels": [] },
  "proficiencies": { "weapons": "Dagues", "languages": "Commun, elfique" },
  "equipment": {
    "currency": { "gold": "10" },
    "inventory": [{ "nom": "Grimoire", "quantite": "1" }]
  },
  "quests": [{ "titre": "Retrouver le grimoire perdu", "statut": "en_cours" }],
  "companions": [{
    "nom": "Brok", "classe": "Guerrier", "niveau": "1", "espece": "Nain",
    "avatar_gender": "male", "avatar_beard_style": "braided", "avatar_shirt_style": "mail", "avatar_shirt_color": "steel", "avatar_weapon": "axe"
  }],
  "notes": { "notes": "Demander conseil à la bibliothécaire." },
  "settings": { "theme": "wizard" }
}
```

Cet exemple donne un bonus de maîtrise de +2, une sauvegarde d’Intelligence de +5, une initiative de +2, une perception passive de 11, un DD de sort de 13, une attaque de sort de +5 et deux emplacements de niveau 1 disponibles. La dague a un bonus d’attaque de +4 et inflige `1d4+2` dégâts perforants.

### Types et valeurs absentes

- Les champs ordinaires sont des **chaînes**. Écrivez `"15"` pour un score et `"true"` ou `"false"` pour une case. À l’import, un nombre JSON fini ou un booléen JSON dans un champ ordinaire est converti en chaîne. Les exceptions structurées sont indiquées ci-dessous.
- Une clé facultative peut être omise. Évitez `null`, les objets et les tableaux dans les champs ordinaires. Laissez les champs de surcharge absents ou à `""` pour bénéficier du calcul automatique. `"0"` compte comme une valeur renseignée.
- Les listes de fiches sont des tableaux ordonnés. Les lignes sont des objets, sauf `character.traits` et `equipment.magicItems`, qui contiennent des chaînes. Chaque liste de lignes accepte jusqu’à 200 entrées. Une liste de lignes explicite vide laisse une ligne vierge dans l’interface. Si elle est omise, le nombre de lignes initial est de 6 armes, 8 capacités, 8 sorts, 1 objet d’inventaire, 3 liens magiques ou 2 quêtes. Les traits omis donnent un tableau vide à l’export. `companions` fait exception : huit entrées au plus, et rien à l’export quand il n’y en a aucune.

## Métadonnées

Le bloc `metadata` est facultatif à l’import individuel. L’application le reconstruit à la sauvegarde à partir de la fiche et de sa propre version.

| Clé dans `metadata` | Valeur à l’export |
| --- | --- |
| `name` | Copie de `character.identity.characterName`, ou `"Sans titre"`. |
| `classe` | Copie de `character.identity.class`, ou `""`. |
| `niveau` | Copie de `life.level`, ou `""`. |
| `theme` | Copie de `settings.theme`, ou `"fighter"`. |
| `version` | Version de l’application, ici `"6.4.4"`. Un fichier d’avant la 6.0.0 s’ouvre avec toutes ses armes, ses capacités et ses sorts en vue et dépliés : leur `combat` à `"false"` et leur `replie` à `"true"` sont retirés, parce que le premier ne rangeait encore rien. Sans version, la fiche est lue telle quelle. |
| `formatVersion` | Version du format individuel, `"2.0"`. |
| `generatedAt` | Date et heure UTC au format ISO 8601. Ajoutées au téléchargement. |

## Identité, personnalité et apparence

| Clé | Origine de la valeur |
| --- | --- |
| `character.identity.characterName` | Nom du personnage, saisi. Sert aussi au nom du fichier téléchargé. |
| `character.identity.name` | Ancien champ de nom, conservé pour compatibilité. Pour nommer la fiche actuelle, utilisez `characterName`. |
| `character.identity.class` | Classe ou texte décrivant les classes, saisi. |
| `character.identity.subclass` | Sous-classe saisie, si déjà choisie. |
| `character.identity.species` | Espèce saisie, également utilisée comme indice pour l’avatar par défaut. |
| `character.identity.background` | Nom de l’historique, par exemple `"Sage"`. |
| `character.identity.alignment` | Alignement, en texte libre. |
| `character.background.personality` | Traits de personnalité librement rédigés. |
| `character.background.ideal` | Idéal ou valeurs du personnage, en texte libre. |
| `character.background.bond` | Liens et attaches du personnage, en texte libre. |
| `character.background.flaw` | Défauts du personnage, en texte libre. |
| `character.background.historySkillNotes` | Anciennes notes liées à la compétence Histoire, conservées à l’import et à l’export. Les nouvelles notes peuvent aller dans `notes.notes`. |
| `character.appearance.description` | Description physique en texte libre. |
| `character.traits` | Tableau de textes pour les traits importés, par exemple `["Vision dans le noir"]`. Pour suivre une capacité dans l’interface, utilisez `classFeatures`. |

L’ancienne clé `character.background.storyFlag` partage un champ interne avec `characteristics.skills.histoire.proficient`. La valeur est exportée sous ce dernier chemin. Utilisez-le pour la maîtrise d’Histoire et placez le récit dans `notes.notes`.

### Configurer l’avatar

L’**Atelier d’avatar** permet de composer un portrait en pixel art indépendant de la fiche de jeu. Pour l’ouvrir, cliquez sur le portrait à côté du nom du personnage ou appuyez sur `A`. L’aperçu reste visible au-dessus des réglages et se met à jour à chaque choix.

L’atelier comporte quatre onglets :

| Onglet | Personnalisation disponible |
| --- | --- |
| **Portrait** | Émotion (3 visages), modèle d’espèce, genre, couleur de peau (17 teintes), coiffure (8 coupes), couleur des cheveux (16 teintes) et barbe (8 choix), chacun avec un choix automatique. |
| **Tenue** | 12 styles de hauts, 10 styles de bas, 6 pièces à porter par-dessus et une palette de 18 couleurs pour chacune. |
| **Accessoires** | 20 objets pour une main ou pour les deux, un second objet dans la main libre, 11 couvre-chefs et 5 accessoires de visage. Chaque accessoire est facultatif. |
| **Décor** | 6 lieux, ou celui de la classe. |

#### Structure JSON et valeurs par défaut

Les réglages visuels se trouvent dans `character.appearance.avatar`, sauf six d’entre eux, arrivés avec la 6.5.0, qui sont dans `other`. Les valeurs sont des **chaînes de caractères** : utilisez les codes JSON indiqués dans les tableaux, et non les libellés français ou les valeurs hexadécimales. Respectez leur casse.

| Clé dans `avatar` | Rôle | Valeur par défaut |
| --- | --- | --- |
| `race` | Modèle du sprite | `auto` |
| `gender` | Genre du sprite | `male` |
| `skinColor` | Couleur de peau ou d’écailles (depuis la 6.0.0) | `default` |
| `hairStyle` | Coiffure (depuis la 6.0.0) | `default` |
| `beardStyle` | Barbe (depuis la 6.0.0) | `default` |
| `hairColor` | Couleur des cheveux, sourcils et barbe | `default` |
| `shirtStyle` | Style du haut | `tunic` |
| `shirtColor` | Couleur du haut | `teal` |
| `trousersStyle` | Style du bas | `straight` |
| `trousersColor` | Couleur du bas | `plum` |
| `hatStyle` | Style du couvre-chef | `none` |
| `hatColor` | Couleur du couvre-chef | `gold` |
| `glasses` | Lunettes | `none` |
| `weapon` | Arme représentée sur le sprite | `none` |
| `scene` | Lieu où se tient le personnage (depuis la 6.0.0) | `auto` |

Les six réglages de la 6.5.0 sont à écrire dans `other`, à la racine de la fiche. Une version antérieure efface ce qu’elle ne connaît pas dans `avatar` quand elle enregistre la fiche, et garde tout ce qui est dans `other`.

| Clé dans `other` | Rôle | Valeur par défaut |
| --- | --- | --- |
| `avatar_mood` | Émotion | `default` |
| `avatar_over` | Pièce portée par-dessus la tenue | `none` |
| `avatar_over_color` | Couleur de cette pièce | `default` |
| `avatar_weapon_color` | Couleur de l’objet de `weapon` | `default` |
| `avatar_second_item` | Objet dans l’autre main | `none` |
| `avatar_second_item_color` | Couleur de cet objet | `default` |

Toutes les clés sont facultatives. Il est possible de ne personnaliser qu’une partie du portrait : les autres réglages retrouvent leurs valeurs par défaut lorsqu’ils sont omis. À l’export, les choix enregistrés figurent dans ce bloc ; à l’import, l’application redessine le sprite à partir de ces valeurs.

**Les réglages sont purement cosmétiques.** Une armure, une cotte de mailles ou une arme représentée sur l’avatar ne modifie ni la classe d’armure, ni les attaques, ni les maîtrises, ni l’inventaire. Ces données doivent être renseignées séparément dans `combat`, `weapons`, `proficiencies` et `equipment`. La description physique en texte libre reste dans `character.appearance.description`.

#### 1. Portrait

**Modèle et genre**

| Réglage | Libellé | Code JSON |
| --- | --- | --- |
| `race` | Selon l’espèce | `auto` |
| `race` | Humain | `human` |
| `race` | Elfe | `elf` |
| `race` | Nain | `dwarf` |
| `race` | Halfelin | `halfling` |
| `race` | Gnome | `gnome` |
| `race` | Orc | `orc` |
| `race` | Tieffelin | `tiefling` |
| `race` | Drakéide (depuis la 6.0.0) | `dragonborn` |
| `gender` | Masculin | `male` |
| `gender` | Féminin | `female` |

**Émotion — `other.avatar_mood`** (depuis la 6.5.0)

| Libellé | Code JSON |
| --- | --- |
| Habituelle | `default` |
| Souriant | `smile` |
| Neutre | `neutral` |
| Tire la tronche | `sulk` |

Avec `default`, chaque espèce garde le visage qu’elle a toujours eu.

**Couleurs de peau — `skinColor`**

| Libellé | Code JSON | Libellé | Code JSON |
| --- | --- | --- | --- |
| Selon l’espèce | `default` | Améthyste | `plum` |
| Porcelaine | `porcelain` | Rose | `rose` |
| Clair | `fair` | Écarlate | `crimson` |
| Hâlé | `tan` | Cuivré | `copper` |
| Ambré | `amber` | Doré | `gold` |
| Brun | `brown` | Argenté | `silver` |
| Ébène | `ebony` | Ardoise | `charcoal` |
| Vert mousse | `moss` | Blanc | `white` |
| Émeraude | `teal` | | |
| Azur | `ocean` | | |

Chaque teinte convient à toutes les espèces. Pour un drakéide, elle colore les écailles et peut rappeler son ascendance draconique.

**Coiffures — `hairStyle`**

| Libellé | Code JSON | Libellé | Code JSON |
| --- | --- | --- | --- |
| Selon l’espèce | `default` | Chignon | `bun` |
| Courts | `short` | Queue-de-cheval | `ponytail` |
| Longs | `long` | Crête | `mohawk` |
| Bouclés | `curly` | Crâne rasé | `shaved` |
| Tresses | `braids` | | |

Avec `default`, les cheveux sont courts, ou longs pour le genre féminin. Un chapeau couvrant cache le chignon et la crête. Un drakéide n’a pas de cheveux : `hairStyle` est conservé, mais sans effet.

**Barbes — `beardStyle`**

| Libellé | Code JSON | Libellé | Code JSON |
| --- | --- | --- | --- |
| Selon l’espèce | `default` | Courte | `short` |
| Sans barbe | `none` | Fournie | `full` |
| De trois jours | `stubble` | Longue | `long` |
| Moustache | `mustache` | Tressée | `braided` |
| Bouc | `goatee` | | |

Toutes les espèces et tous les genres peuvent en porter une. Avec `default`, seuls les nains (`full`) et les gnomes (`short`) de genre masculin sont barbus. La barbe prend la couleur `hairColor`. Celle d’un drakéide s’adapte à son museau : `stubble` donne des pointes le long de la mâchoire, `mustache` de longues moustaches de dragon.

**Couleurs de cheveux — `hairColor`**

Les cheveux disposent d’une palette propre, distincte de celle des vêtements. Les 17 choix suivants sont présentés dans l’ordre du menu de l’atelier.

| Libellé | Code JSON |
| --- | --- |
| Selon l’espèce | `default` |
| Noir | `black` |
| Marron | `brown` |
| Blond | `blond` |
| Cuivré | `copper` |
| Argenté | `silver` |
| Blanc | `white` |
| Émeraude | `teal` |
| Améthyste | `plum` |
| Châtain | `chestnut` |
| Blond cendré | `ash` |
| Bordeaux | `burgundy` |
| Rose | `pink` |
| Azur | `blue` |
| Bleu glacier | `ice` |
| Vert mousse | `moss` |
| Lavande | `lavender` |

> Attention : les codes ne sont pas toujours identiques d’une palette à l’autre. Par exemple, Rose correspond à `pink` pour les cheveux et à `rose` pour les vêtements ; Azur correspond à `blue` pour les cheveux et à `ocean` pour les vêtements.

#### 2. Tenue

Le haut et le bas sont réglables indépendamment, tant pour leur forme que pour leur couleur. La question **Jambes** de l’atelier comprend également les jupes, les kilts et les bottes hautes.

| Haut (`shirtStyle`) | Code JSON | Bas (`trousersStyle`) | Code JSON |
| --- | --- | --- | --- |
| Tunique | `tunic` | Droites | `straight` |
| Pourpoint | `doublet` | Bouffantes | `puffy` |
| Robe | `robe` | Ajustées | `leggings` |
| Armure | `armor` | Courtes | `shorts` |
| Cape | `cape` | Jambières | `greaves` |
| Tabard | `tabard` | Cargo | `cargo` |
| Manteau | `coat` | Jupe | `skirt` |
| Gilet | `vest` | Kilt | `kilt` |
| Cotte de mailles | `mail` | Bottes hautes | `riding` |
| Corsage (depuis la 6.5.0) | `corset` | Jupe longue (depuis la 6.5.0) | `longskirt` |
| Soutane (depuis la 6.5.0) | `cassock` | | |
| Gambison (depuis la 6.5.0) | `gambeson` | | |

Utilisez `shirtColor` pour le haut et `trousersColor` pour le bas. Les deux champs acceptent les 18 codes de la palette commune détaillée plus bas. Ils peuvent être identiques ou différents.

Exemple de tenue avec une cotte de mailles vert mousse et des bottes hautes couleur miel :

```json
{
  "shirtStyle": "mail",
  "shirtColor": "moss",
  "trousersStyle": "riding",
  "trousersColor": "gold"
}
```

Ce fragment est à placer **dans** `character.appearance.avatar`.

**Par-dessus — `other.avatar_over`** (depuis la 6.5.0)

| Libellé | Code JSON | Libellé | Code JSON |
| --- | --- | --- | --- |
| Rien | `none` | Pendentif | `pendant` |
| Tablier | `apron` | Baudrier | `bandolier` |
| Écharpe | `scarf` | Besace | `satchel` |
| Étole | `stole` | | |

`other.avatar_over_color` prend un code de la palette commune, ou `default` pour la couleur d’origine. Sur un pendentif, elle colore la pierre.

#### 3. Accessoires

**Couvre-chefs — `hatStyle`**

| Libellé | Code JSON |
| --- | --- |
| Tête nue | `none` |
| Bonnet | `cap` |
| Capuche | `hood` |
| Chapeau de mage | `wizard` |
| Couronne | `crown` |
| Béret | `beret` |
| Casque | `helmet` |
| Diadème | `circlet` |
| Chapeau de paille (depuis la 6.5.0) | `straw` |
| Chapeau à plume (depuis la 6.5.0) | `feather` |
| Fichu (depuis la 6.5.0) | `kerchief` |
| Calotte (depuis la 6.5.0) | `skullcap` |

`hatColor` utilise la même palette de 18 couleurs que les vêtements. Ce réglage est affiché dans l’atelier lorsqu’un couvre-chef est sélectionné. Avec `hatStyle: "none"`, aucune couleur de chapeau n’est visible.

**Sur le visage — `glasses`**

| Libellé | Code JSON |
| --- | --- |
| Rien | `none` |
| Lunettes de vue | `clear` |
| Lunettes de soleil | `sun` |
| Monocle (depuis la 6.5.0) | `monocle` |
| Cache-œil (depuis la 6.5.0) | `patch` |
| Foulard (depuis la 6.5.0) | `mask` |

**Dans une main — `weapon`**

| Libellé | Code JSON |
| --- | --- |
| Rien | `none` |
| Hache | `axe` |
| Épée à une main | `sword_one` |
| Épée à deux mains | `sword_two` |
| Arc | `bow` |
| Épée et bouclier | `sword_shield` |
| Boxe (gants) | `boxing` |
| Bâton de mage (depuis la 6.0.0) | `staff` |

La 6.5.0 ajoute des armes, des outils et de quoi tenir une auberge :

| Libellé | Code JSON | Libellé | Code JSON |
| --- | --- | --- | --- |
| Dague | `dagger` | Panier | `basket` |
| Bouclier | `shield` | Livre | `book` |
| Marteau | `hammer` | Parchemin | `scroll` |
| Fourche | `fork` | Potion | `potion` |
| Torche | `torch` | Bourse | `purse` |
| Lanterne | `lantern` | Luth | `lute` |
| Chope | `mug` | | |

`other.avatar_weapon_color` recolore les objets qui s’y prêtent : bouclier, torche, lanterne, chope, panier, livre, parchemin, potion, bourse et luth. Avec `default`, l’objet a sa couleur d’origine, et un bouclier celle du haut.

**Dans l’autre main — `other.avatar_second_item`** (depuis la 6.5.0)

Les codes sont ceux de `weapon`, sauf ceux qui prennent les deux mains : `sword_shield`, `bow`, `boxing` et `lute`. L’objet va dans la main que le premier laisse libre. Si le premier prend les deux mains, le second reste dans la fiche sans être dessiné. Sa couleur est dans `other.avatar_second_item_color`.

```json
{
  "other": { "avatar_mood": "smile", "avatar_over": "apron", "avatar_second_item": "purse", "avatar_second_item_color": "crimson" }
}
```

Ce fragment est à placer à la racine de la fiche.

Une version antérieure à la 6.5.0 garde tous ces codes sans les dessiner : les mains sont vides et la tête est nue.

**Décor — `scene`**

| Libellé | Code JSON | Classes concernées par `auto` |
| --- | --- | --- |
| Selon la classe | `auto` | |
| Tour de mage | `tower` | Magicien, Ensorceleur, Occultiste |
| Forêt, la nuit | `forest` | Rôdeur, Druide, Roublard |
| Forge naine | `forge` | Guerrier, Artificier |
| Taverne | `tavern` | Barde |
| Steppe au couchant | `steppe` | Barbare, Moine |
| Route de campagne | `road` | Toutes les autres |

Avec `auto`, l’application lit `character.identity.class`, en français ou en anglais. Si plusieurs classes sont saisies, la première reconnue l’emporte. Une version antérieure à la 6.0.0 ignore cette clé.

Le reste du portrait ne se règle pas, il suit la fiche : blessures à la moitié des PV ou moins, couleurs éteintes à 0 PV, lumière dorée avec l’inspiration, et un cadre qui passe du bronze à l’argent au niveau 5, à l’or au niveau 11 et au violet au niveau 17.

Pour afficher un béret couleur miel et des gants de boxe, par exemple, utilisez :

```json
{
  "hatStyle": "beret",
  "hatColor": "gold",
  "weapon": "boxing"
}
```

Ce fragment est également à placer dans `character.appearance.avatar`.

#### 4. Palette commune des vêtements et couvre-chefs

Cette palette est partagée par `shirtColor`, `trousersColor`, `hatColor` et les trois couleurs de `other`. Chaque pièce conserve sa propre couleur. Dans l’atelier, une coche et le nom de la teinte indiquent la sélection actuelle.

Les couleurs sont présentées ci-dessous dans l’ordre visuel de la grille (de gauche à droite, puis de haut en bas). Les valeurs hexadécimales représentent les pastilles de l’interface à titre de référence ; elles ne doivent pas être utilisées à la place des codes JSON. Le rendu du sprite, notamment celui du pantalon, peut employer des nuances propres à chaque pièce.

| Rangée | Libellé | Code JSON | Pastille |
| --- | --- | --- | --- |
| 1 | Écarlate | `crimson` | `#b84f48` |
| 1 | Corail | `coral` | `#e67c65` |
| 1 | Rose | `rose` | `#ca7198` |
| 1 | Améthyste | `plum` | `#775a91` |
| 1 | Violet | `violet` | `#57439e` |
| 2 | Bleu nuit | `navy` | `#34497e` |
| 2 | Azur | `ocean` | `#397a9a` |
| 2 | Bleu glacier | `ice` | `#90c9db` |
| 2 | Émeraude | `teal` | `#438b78` |
| 2 | Vert mousse | `moss` | `#677d45` |
| 3 | Vert citron | `lime` | `#adec6d` |
| 3 | Miel | `gold` | `#d09a3d` |
| 3 | Sable | `sand` | `#d7bc90` |
| 3 | Marron | `brown` | `#8b5e3c` |
| 3 | Acier | `steel` | `#9ca6b6` |
| 4 | Ardoise | `charcoal` | `#4d5364` |
| 4 | Noir | `black` | `#27272a` |
| 4 | Blanc | `white` | `#f3f1e9` |

#### 5. Traits du visage et choix automatique du modèle

Le modèle fixe les couleurs de peau et de cheveux par défaut, et les attributs comme les oreilles pointues, les cornes, les défenses ou le museau. Le genre féminin allonge les cheveux par défaut. Les modèles Nain et Gnome affichent une barbe par défaut pour le genre masculin. `hairColor` teinte les cheveux, les sourcils et la barbe. Si le champ est absent, inconnu ou à `"default"`, le portrait reprend la couleur du modèle. Pour décrire des détails supplémentaires tels que la couleur des yeux ou une cicatrice, utilisez `character.appearance.description`.

Chaque réglage est facultatif. Retirez une clé pour retrouver sa valeur par défaut. Un modèle sélectionné explicitement reste affiché si l’espèce du personnage change. Les anciennes valeurs `half-elf` et `half-orc` affichent respectivement les modèles `elf` et `orc`. Le libellé d’espèce de la fiche est indépendant de ce choix.

Si `avatar.race` vaut `auto`, est absent ou est inconnu, l’application essaie de choisir un modèle à partir de `character.identity.species`. Elle ignore les espaces en début et fin de texte, la casse et les accents. Elle accepte aussi un espace après « demi », comme dans `"Demi elfe"`. Les correspondances sont les suivantes, après normalisation.

| Modèle | Noms reconnus dans `character.identity.species` |
| --- | --- |
| `human` | `humain`, `human`, `aasimar`, `goliath` |
| `elf` | `elfe`, `elf`, `demi-elfe`, `demi-elf`, `half-elf`, `half-elfe` |
| `dwarf` | `nain`, `dwarf` |
| `halfling` | `halfelin`, `halfling` |
| `gnome` | `gnome` |
| `orc` | `orc`, `demi-orc`, `half-orc` |
| `tiefling` | `tieffelin`, `tiefling` |
| `dragonborn` | `drakeide`, `dragonborn` |

Avant la 6.0.0, un drakéide prenait le modèle `tiefling`. Une version antérieure ignore les codes ajoutés par la 6.0.0 et affiche ses valeurs par défaut.

Une espèce absente ou sans correspondance affiche le modèle `human`. Pour conserver un libellé personnalisé comme `"Elfe des bois"` tout en choisissant son portrait, renseignez explicitement `avatar.race`.

#### 6. Exemples complets de personnalisation

**Exemple A — Elfe aventurière**

Manteau bleu nuit, tresses lavande, bottes hautes sable, béret rose, besace brune et arc. Son visage reste neutre. L’arc prend les deux mains : il n’y a pas de second objet. Cet exemple peut être importé directement comme fiche individuelle minimale.

```json
{
  "character": {
    "identity": { "characterName": "Lys", "species": "Elfe des bois" },
    "appearance": {
      "description": "Lys porte un manteau bleu nuit et tient un arc court.",
      "avatar": {
        "race": "elf",
        "gender": "female",
        "skinColor": "porcelain",
        "hairStyle": "braids",
        "hairColor": "lavender",
        "shirtStyle": "coat",
        "shirtColor": "navy",
        "trousersStyle": "riding",
        "trousersColor": "sand",
        "hatStyle": "beret",
        "hatColor": "rose",
        "weapon": "bow",
        "scene": "forest"
      }
    }
  },
  "other": {
    "avatar_mood": "neutral",
    "avatar_over": "satchel",
    "avatar_over_color": "brown"
  }
}
```

**Exemple B — Elfe combattant, inspiré des captures de l’atelier**

Cheveux roses, cotte de mailles vert mousse, bottes hautes miel, béret miel, écharpe rouge et gants de boxe. Il tire la tronche. Le genre du sprite est laissé à sa valeur par défaut dans cet exemple.

```json
{
  "character": {
    "identity": {
      "characterName": "Aventurier",
      "species": "Elfe"
    },
    "appearance": {
      "description": "Un elfe aux cheveux roses, vêtu d’une cotte de mailles vert mousse, de bottes hautes et d’un béret couleur miel.",
      "avatar": {
        "race": "elf",
        "hairColor": "pink",
        "shirtStyle": "mail",
        "shirtColor": "moss",
        "trousersStyle": "riding",
        "trousersColor": "gold",
        "hatStyle": "beret",
        "hatColor": "gold",
        "weapon": "boxing"
      }
    }
  },
  "other": {
    "avatar_mood": "sulk",
    "avatar_over": "scarf",
    "avatar_over_color": "crimson"
  }
}
```

**Exemple C — Aubergiste naine, les deux mains prises**

Les six réglages de la 6.5.0 à la fois : souriante, un tablier sable, une chope couleur miel dans une main et une bourse rouge dans l’autre.

```json
{
  "character": {
    "identity": { "characterName": "Maude", "species": "Naine" },
    "appearance": {
      "description": "Maude tient l’auberge du port, et les comptes de tout le monde.",
      "avatar": {
        "race": "dwarf",
        "gender": "female",
        "skinColor": "fair",
        "hairStyle": "bun",
        "hairColor": "copper",
        "shirtStyle": "corset",
        "shirtColor": "moss",
        "trousersStyle": "longskirt",
        "trousersColor": "brown",
        "hatStyle": "kerchief",
        "hatColor": "crimson",
        "weapon": "mug",
        "scene": "tavern"
      }
    }
  },
  "other": {
    "avatar_mood": "smile",
    "avatar_over": "apron",
    "avatar_over_color": "sand",
    "avatar_weapon_color": "gold",
    "avatar_second_item": "purse",
    "avatar_second_item_color": "crimson"
  }
}
```

#### 7. Consignes de génération d’un avatar (manuelle ou par IA)

Pour construire un avatar cohérent à partir d’une description ou d’un questionnaire de personnage :

1. Choisissez le modèle à partir de l’espèce. Conservez `auto` si la correspondance automatique convient, ou choisissez explicitement le sprite pour une espèce personnalisée.
2. Sélectionnez le genre, la couleur de peau, la coiffure, la barbe et la couleur des cheveux conformément aux informations fournies. N’inventez pas de choix imposé par la classe ; si une préférence n’est pas renseignée, utilisez une valeur par défaut ou proposez un choix esthétique.
3. Composez une tenue adaptée au style du personnage, avec un haut, un bas et leurs couleurs respectives. Les vêtements peuvent refléter son historique, son environnement et sa personnalité, sans modifier ses statistiques.
4. Choisissez l’émotion, ce qui se porte sur le visage et sur la tête, et les objets tenus, si ces accessoires correspondent au personnage. Utilisez `none` pour chaque accessoire à omettre. Pour le décor, gardez `auto` sauf si le personnage a un lieu à lui.
   Écrivez l’émotion, la pièce portée par-dessus et sa couleur, la couleur de l’objet principal, le second objet et sa couleur dans **`other`, à la racine de la fiche**, jamais dans `avatar` : `other.avatar_mood`, et non `avatar.mood`. Pas de second objet avec `sword_shield`, `bow`, `boxing` ou `lute`, qui prennent les deux mains.
5. Vérifiez chaque code dans les tableaux de cette section. Ne remplacez pas les codes par des libellés traduits, des couleurs hexadécimales ou des valeurs inventées. Si un détail n’est pas configurable (par exemple une cicatrice ou une couleur d’yeux), écrivez-le dans `character.appearance.description`.
6. Conservez les valeurs existantes lors d’une modification partielle d’un avatar. Pour une fiche neuve, les clés non nécessaires peuvent être omises.
7. Vérifiez séparément la cohérence de l’équipement réel et des statistiques de combat avec les règles de la table.
8. Pour les amis du personnage, voyez [Compagnons de table](#compagnons-de-table) : les codes sont les mêmes, les noms de clés changent.

## Niveau et vitalité

| Clé dans `life` | Saisie ou calcul |
| --- | --- |
| `level` | Niveau total saisi de 1 à 20. Les calculs utilisent 1 si le champ est vide ou illisible et bornent le niveau à cet intervalle. |
| `experience` | Total de PX saisi. Mettez `"0"` au départ si applicable. Le niveau se règle séparément. |
| `inspiration` | Case cochée quand le personnage dispose de son inspiration. |
| `hitPoints.maximum` | Maximum saisi. Pour la création, appliquez les règles de la classe et de la table. En général au niveau 1, prenez le maximum du dé de vie de la classe et ajoutez le modificateur de Constitution. Aux niveaux suivants, ajoutez le résultat du dé ou la valeur fixe autorisée, le modificateur de Constitution et les éventuels autres bonus. |
| `hitPoints.current` | PV actuels saisis. Initialisez-les au maximum si le personnage commence en pleine santé. Le repos long recopie le maximum. |
| `hitPoints.temporary` | Réserve temporaire saisie, vide ou `"0"` au départ. L’ajustement rapide de PV conserve le plus grand montant lors d’un gain de PV temporaires. Le repos long efface ce champ. |
| `hitDice.maximum` | Réserve maximale saisie sous forme de texte, par exemple `"3d8"` pour trois dés de vie à 8 faces. Reportez les dés des classes selon les niveaux pris dans chacune. |
| `hitDice.remaining` | Réserve restante saisie dans la même notation. Initialisez-la au maximum pour une réserve pleine. Le repos long recopie le maximum intégral. |
| `hitDice.die` | Facultatif. Nombre de faces du dé lancé pendant un repos court : `"6"`, `"8"`, `"10"` ou `"12"`. Sans cette clé, la fiche utilise la notation de la réserve, puis la classe. |
| `deathSaves.successes`, `deathSaves.failures` | Anciens champs scalaires conservés à l’import et à l’export. Les cases de l’interface lisent les six clés numérotées de `other`. |

Les ajustements rapides prennent les nombres entiers des champs de PV. Les dégâts consomment d’abord les PV temporaires, puis les PV actuels jusqu’à un minimum de 0. Les soins sont plafonnés au maximum s’il est renseigné et valide. Le repos court efface les marques de sauvegarde contre la mort et laisse le joueur ajuster ses PV et dés de vie.

## Caractéristiques, sauvegardes et compétences

Les six clés de caractéristique sont `force`, `dexterite`, `constitution`, `intelligence`, `sagesse`, `charisme`.

| Clé dans `characteristics` | Saisie ou calcul |
| --- | --- |
| `abilities.<caractéristique>` | Score final établi avec les règles de la table, après les ajustements applicables. Le calcul utilise 10 si le champ est vide ou illisible. **Modificateur** = `plancher((score − 10) / 2)`. Ainsi 15 donne +2 et 9 donne −1. |
| `proficiencyBonus` | Surcharge du bonus de maîtrise. Vide ou absent, le bonus vaut `1 + plafond(niveau / 4)`. Cela donne +2 aux niveaux 1–4, +3 aux niveaux 5–8, +4 aux niveaux 9–12, +5 aux niveaux 13–16 et +6 aux niveaux 17–20. |
| `savingThrows.<caractéristique>` | Case de maîtrise pour cette sauvegarde. **Bonus de sauvegarde** = modificateur de la caractéristique + bonus de maîtrise si la case est cochée. |
| `skills.<compétence>.proficient` | Case de maîtrise de la compétence. |
| `skills.<compétence>.multiplier` | Multiplicateur du bonus de maîtrise. Par défaut `"1"`. Entrez `"2"` pour l’expertise et cochez aussi `proficient`. La fiche arrondit à l’entier inférieur les valeurs finies à partir de 1 et utilise 1 en dessous. |

**Bonus de compétence** = modificateur de la caractéristique associée + bonus de maîtrise × multiplicateur si `proficient` est coché. Avec une compétence non maîtrisée, seul le modificateur s’applique. Les jets de compétence et de sauvegarde ajoutent le bonus calculé au résultat du d20.

| Caractéristique | Clés dans `skills` |
| --- | --- |
| Force | `athletisme` |
| Dextérité | `acrobaties`, `discretion`, `escamotage` |
| Constitution | Aucune compétence. |
| Intelligence | `arcanes`, `histoire`, `investigation`, `nature`, `religion` |
| Sagesse | `dressage`, `intuition`, `medecine`, `perception`, `survie` |
| Charisme | `intimidation`, `persuasion`, `representation`, `tromperie` |

## Combat et armes

| Clé dans `combat` | Saisie ou calcul |
| --- | --- |
| `armorClass` | Classe d’armure finale saisie selon l’armure ou la formule retenue, en incluant le bouclier et les autres bonus applicables. Par exemple, sans armure ni autre effet, 10 + modificateur de Dextérité donne la CA usuelle. |
| `shield` | Case indiquant qu’un bouclier est équipé. Le total reste celui saisi dans `armorClass`. |
| `initiative` | Surcharge du bonus d’initiative. Le jet utilise le modificateur de Dextérité lorsque la valeur est vide ou non numérique. |
| `speed` | Vitesse de déplacement finale saisie avec son unité, par exemple `"9 m"`. |
| `size` | Catégorie de taille saisie, par exemple `"M"` ou `"Moyenne"`. |
| `passivePerception` | Surcharge affichée. Vide ou absente, la fiche affiche `10 + bonus de la compétence perception`, expertise comprise. |

### États, épuisement et concentration

Sauf mention contraire, ces clés datent de la 6.0.0. Une version antérieure les ignore et ne les réexporte pas.

| Clé dans `combat` | Saisie ou calcul |
| --- | --- |
| `conditions` | Tableau des codes d’états en cours, par exemple `["poisoned", "prone"]`. Un code inconnu est ignoré. Absent quand il n’y en a aucun. |
| `exhaustion` | Niveau d’épuisement de `"1"` à `"6"`. Absent sans épuisement. Un repos long en retire un. |
| `concentration` | Nom du sort sur lequel le personnage se concentre. Absent sans concentration. |
| `concentrationSave` | DD d’une sauvegarde de Constitution que des dégâts viennent de demander, tant qu’elle n’est pas jouée. L’application l’écrit et l’efface elle-même. |
| `effects` | Tableau des effets en cours nommés par le joueur, par exemple `["Bénédiction", "Rage"]` (depuis la 6.1.0). Absent quand il n’y en a aucun. |
| `durations` | Tours restants, par état (depuis la 6.1.0). La clé est le code de l’état, `concentration`, ou `effect:` suivi du nom exact de l’effet : `{ "poisoned": 3, "concentration": 8, "effect:Bénédiction": 10 }`. Un état sans durée n’y est pas : il reste jusqu’à ce qu’on le retire. |

| État | Code JSON | État | Code JSON |
| --- | --- | --- | --- |
| À terre | `prone` | Entravé | `restrained` |
| Agrippé | `grappled` | Étourdi | `stunned` |
| Assourdi | `deafened` | Incapable d’agir | `incapacitated` |
| Aveuglé | `blinded` | Inconscient | `unconscious` |
| Charmé | `charmed` | Invisible | `invisible` |
| Effrayé | `frightened` | Paralysé | `paralyzed` |
| Empoisonné | `poisoned` | Pétrifié | `petrified` |

L’application rappelle l’effet de chaque état, mais ne modifie aucun jet à votre place. Elle met fin à la concentration à 0 PV, après un repos long, ou avec un état qui empêche d’agir (`incapacitated`, `paralyzed`, `petrified`, `stunned`, `unconscious`).

### Suivi du combat

`combat.turn` date de la 6.1.0. Il n’existe que pendant un combat suivi ; une fiche au repos n’en a pas besoin.

| Clé dans `combat.turn` | Saisie ou calcul |
| --- | --- |
| `round` | Numéro du tour, à partir de `"1"`. C’est lui qui dit qu’un combat est suivi. |
| `action` | `"true"` quand l’action du tour est dépensée. Absente sinon. |
| `bonusAction` | `"true"` quand l’action bonus est dépensée. Absente sinon. |
| `reaction` | `"true"` quand la réaction est dépensée. Absente sinon. |

« Nouveau tour » rend les trois, ajoute 1 à `round` et retire 1 à chaque durée de `combat.durations`. Une durée épuisée met fin à son état. Un repos court ou long efface `turn` et met fin à tout ce qui a une durée.

### Armes

`weapons` contient un objet par arme ou mode d’attaque.

| Clé dans `weapons[]` | Saisie ou calcul |
| --- | --- |
| `nom` | Nom saisi de l’arme ou de l’attaque. |
| `caracteristique` | Clé de la caractéristique à ajouter à l’attaque et aux dégâts. Omettez la clé si aucun modificateur de caractéristique ne s’applique. |
| `maitrise` | Case ajoutant le bonus de maîtrise à l’attaque. |
| `bonus` | Bonus **additionnel** d’attaque saisi, par exemple `"1"` pour une arme +1. Vide ou illisible, il vaut 0. |
| `bonus_degats` | Bonus **additionnel** de dégâts saisi, par exemple `"1"` pour une arme +1. Vide ou illisible, il vaut 0. |
| `degats_de` | Expression des dés de dégâts, par exemple `"1d8"` ou `"1d8+1d6"`. |
| `type_degats` | Type de dégâts saisi, par exemple `"tranchant"`. |
| `botte` | Texte facultatif. Une seule botte, par exemple `"Ouverture"`, ou un libellé personnalisé. |
| `proprietes` | Texte facultatif. Séparez les propriétés par une virgule, par exemple `"Finesse, Lancer, Légère"`. Le choix « Autre » permet d’ajouter du texte libre aux propriétés cochées. |
| `degats` | Ancienne représentation combinée, par exemple `"1d8 tranchant"`. Sert à compléter `degats_de` ou `type_degats` s’ils sont absents. Utilisez les deux champs séparés pour une nouvelle arme. |
| `jets` | Tableau facultatif d’expressions de dés personnalisées, par exemple `["1d6", "2d8+3"]`. Chacune a son bouton sur la carte de l’arme; elles ne remplacent ni le jet d’attaque ni celui des dégâts. |
| `notes` | Précisions en texte libre, par exemple la portée ou les effets magiques. Les notes des anciennes fiches sont conservées. |
| `munition` | Nom d’un objet de l’inventaire que l’arme consomme, par exemple `"Flèches"`. Chaque attaque lancée en retire un (depuis la 6.0.0). |
| `combat` | `"false"` range l’arme à la fin de son bloc, repliée. Par défaut, une arme nommée reste en vue. |
| `replie` | Case d’affichage des versions précédentes. Conservée, sans effet depuis la 6.0.0. |

La fiche enregistre les libellés de `botte` et `proprietes` dans la langue de saisie. Ces champs décrivent l’arme sans modifier les jets. Seule la case `maitrise` active le bonus de maîtrise de l’arme. Pour décompter les munitions, renseignez `munition`.

Les tableaux `jets` des armes, capacités de classe et sorts acceptent des chaînes (ancien format) ou des objets contenant deux chaînes, `expression` et `name`. Exemple : `["1d6", {"expression": "2d6+3", "name": "Feu"}]`. Un nom vide est accepté ; les anciennes expressions restent compatibles.

**Bonus d’attaque** = `bonus` + modificateur de la caractéristique sélectionnée + bonus de maîtrise si `maitrise` est cochée. Le jet d’attaque ajoute le résultat au d20. **Jet de dégâts** = résultat de `degats_de` (constante éventuelle incluse) + `bonus_degats` + modificateur de la caractéristique sélectionnée. Indiquez chaque bonus fixe une seule fois.

## Capacités de classe

Chaque ligne de `classFeatures` décrit une capacité accordée par votre classe, votre espèce, un don ou une règle de table. Une capacité suivie a son propre compteur d’usages et un réglage pour chaque type de repos.

| Clé dans `classFeatures[]` | Saisie ou calcul |
| --- | --- |
| `titre` | Nom saisi de la capacité. |
| `description` | Effet, conditions et éventuelle limite d’usage, en texte libre. |
| `innee` | `"true"` pour une capacité affichée sans suivi d’usage. Sinon, la fiche affiche le compteur et les réglages de récupération. |
| `usages_max` | Maximum saisi selon la règle de la capacité. Entrez un entier positif. La fiche utilise 1 si la valeur est absente, invalide ou égale à 0. |
| `usages_depenses` | Nombre d’usages consommés, de 0 au maximum. La fiche borne un entier valide au maximum. Si la valeur est absente ou invalide, elle lit l’ancienne case `utilisee`. |
| `recup_court`, `recup_long` | Mode saisi pour le repos court et le repos long, respectivement. `"none"` conserve tous les usages dépensés, `"all"` remet le compteur des dépenses à 0 et `"partial"` retire la quantité prévue des dépenses, jusqu’à un minimum de 0. Chaque mode explicite s’applique indépendamment. |
| `recup_court_quantite`, `recup_long_quantite` | Nombre d’usages restitués par le repos correspondant en mode `"partial"`. Entrez un entier positif. Une valeur absente, invalide ou égale à 0 donne 1. |
| `jets` | Tableau facultatif d’expressions de dés personnalisées, par exemple `["2d6+3"]`. Chacune a son bouton sur la carte de la capacité. |
| `utilisee` | Ancienne case d’usage. `"true"` compte comme un usage dépensé, sinon 0. Elle sert de valeur de repli pour `usages_depenses`. |
| `repos_court` | Ancienne case de récupération. `"true"` donne une récupération totale au repos court et au repos long si le mode explicite du repos correspondant est absent ou invalide. |
| `repos_long` | Ancienne case de récupération. `"true"` donne une récupération totale au repos long si `recup_long` est absent ou invalide. Avec les deux anciennes cases décochées, la récupération par défaut est `"none"`. |
| `combat` | `"false"` range la capacité à la fin de son bloc, repliée. Par défaut, une capacité avec un titre reste en vue. |
| `replie` | Case d’affichage des versions précédentes. Conservée, sans effet depuis la 6.0.0. |

**Usages disponibles** = `usages_max − usages_depenses`, après application des valeurs de repli et des bornes. Par exemple, avec un maximum de 3 et 2 usages dépensés, il reste 1 usage. Une récupération partielle de 1 fait passer les usages dépensés à 1 et les usages disponibles à 2.

## Incantation et sorts

| Clé dans `spells.casting` | Saisie ou calcul |
| --- | --- |
| `ability` | Clé de la caractéristique d’incantation accordée par vos règles. La fiche utilise `intelligence` par défaut. |
| `modifier` | Surcharge numérique. Vide ou absent, ce champ utilise le modificateur de `ability`. Une surcharge se répercute sur les deux formules suivantes. |
| `saveDifficulty` | Surcharge d’affichage du DD. Vide ou absente, la formule est `8 + bonus de maîtrise + modificateur d’incantation`. |
| `attackBonus` | Surcharge d’affichage du bonus d’attaque de sort. Vide ou absente, la formule est `bonus de maîtrise + modificateur d’incantation`. |

Ce bloc sert à une seule source d’incantation. Pour une autre source, inscrivez ses valeurs dans les notes des sorts concernés. Les jets saisis dans les sorts utilisent leur propre expression.

| Clé dans `spells.known[]` | Saisie ou calcul |
| --- | --- |
| `nom` | Nom du sort choisi. Ajoutez chaque sort que vous souhaitez avoir sur la fiche. |
| `niveau` | Niveau du sort, de `"0"` pour un tour de magie à `"9"` pour un sort de niveau 9. |
| `temps` | Temps d’incantation saisi, par exemple `"1 action"`. |
| `portee` | Portée saisie, par exemple `"18 m"` ou `"Personnelle"`. |
| `cantrip` | Case « tour de magie ». Si absente, la fiche considère le niveau `"0"` comme un tour de magie. |
| `concentration` | Case indiquant que le sort exige de la concentration. |
| `rituel` | Case indiquant un sort rituel. |
| `verbale` | Composante verbale (V, depuis la 6.4.4). Cochez cette case si le sort exige de prononcer une formule. |
| `somatique` | Composante somatique (S, depuis la 6.4.4). Cochez cette case si le sort exige un geste. |
| `materiel` | Case indiquant une composante matérielle. Détaillez-la dans les notes si utile. |
| `notes` | Effet, durée, composantes et autres détails saisis. |
| `jets` | Tableau de chaînes telles que `["2d6+3", "1d20+5"]`. Le jet additionne les dés et les constantes de l’expression. Inscrivez le bonus d’attaque ou les dés supplémentaires dans l’expression si le sort en utilise. |
| `combat` | `"false"` range le sort à la fin de son bloc, replié. Par défaut, un sort nommé reste en vue. |
| `replie` | Case d’affichage des versions précédentes. Conservée, sans effet depuis la 6.0.0. |

Une expression de dés contient au moins un groupe `NdF`, avec `N` dés et `F` faces. Un nombre de dés omis vaut 1, comme dans `d20`. On peut ajouter d’autres groupes et ajouter ou soustraire des constantes entières, comme dans `2d6+1d4-1`. Une expression peut contenir jusqu’à 40 dés, tous groupes confondus. Un dégât critique peut doubler ce total. Cette syntaxe vaut aussi pour `weapons[].degats_de` et les champs `jets` des sorts, capacités, armes et objets.

`{{dex}}` ajoute le modificateur actuel d’une caractéristique, comme dans `1d8+{{dex}}` ou `1d20-{{for}}`. Le nom peut être abrégé à partir de trois lettres, en français ou en anglais, avec ou sans accents : `{{dext}}`, `{{dextérité}}`, `{{str}}`. `{{maitrise}}` ajoute le bonus de maîtrise et `{{niveau}}` le niveau, comme dans `1d20+{{cha}}+{{maitrise}}`. Placez-le seul après un `+` ou un `-`, ou au début de l’expression. Le texte est enregistré tel quel : le jet suit donc les scores de la fiche. Dans `degats_de`, n’ajoutez pas la caractéristique déjà choisie pour l’arme, car elle compterait deux fois.

### Emplacements de sorts

| Clé | Saisie ou calcul |
| --- | --- |
| `spellSlots.pactMagic` | Case sélectionnant la table de magie de pacte. Si elle est absente ou décochée, la fiche suit `progression` à partir du niveau total. |
| `spellSlots.progression` | Rythme des emplacements (depuis la 6.1.0) : `full` (défaut) pour un lanceur complet, `half` pour un paladin ou un rôdeur, `third` pour un chevalier occulte ou un escroc arcanique. Ignoré si `pactMagic` est coché. Absent ou vide, la fiche compte comme `full` et propose l’autre rythme quand la classe est reconnue. |
| `spellSlots.levels` | Tableau des niveaux avec une surcharge ou des cases de dépense à enregistrer. `[]` ou une clé absente laisse les totaux par défaut et tous les emplacements disponibles. |
| `spellSlots.levels[].level` | Niveau d’emplacement. Utilisez un entier JSON de **1 à 9**, sans guillemets. |
| `spellSlots.levels[].override` | Total manuel pour ce niveau. La fiche lit un entier et le borne entre 0 et 20. Absent ou vide, le total vient de la table. `"0"` retire les emplacements de ce niveau. |
| `spellSlots.levels[].slots` | Tableau facultatif des cases à enregistrer pour le niveau. |
| `spellSlots.levels[].slots[].number` | Numéro de la case dans ce niveau, sous forme d’entier JSON sans guillemets, de 1 au total disponible. |
| `spellSlots.levels[].slots[].used` | État de la case. `"true"` signifie dépensé. Une case absente ou à `"false"` est disponible. |

Le nombre disponible est le total du niveau diminué du nombre de cases dépensées dans ce total. Un sort de niveau 1 ou plus peut consommer un emplacement de son niveau ou d’un niveau supérieur, via une action distincte du jet de dés. Le repos long récupère tous les emplacements. Le repos court les récupère si `pactMagic` est coché.

Un demi-lanceur a les emplacements d’un lanceur complet de la moitié de son niveau, arrondie au supérieur : ceux du niveau 4 pour un paladin de niveau 7. Un tiers de lanceur a ceux du tiers de son niveau, arrondi au supérieur, à partir du niveau 3.

Pour un multiclassé ou un personnage sans incantation, comparez les totaux attendus selon les règles de la table à la ligne du **niveau total** ci-dessous. Saisissez un `override` pour chaque niveau d’emplacement qui diffère, y compris `"0"` quand la table par défaut accorde un emplacement de trop. À un personnage sans incantation de niveau 1, par exemple, attribuez `"spellSlots": {"levels": [{"level": 1, "override": "0"}]}`.

Dans la colonne « Lanceur complet », les nombres indiquent le total de chaque niveau d’emplacement en partant du niveau 1. Les niveaux au-delà de la liste valent 0. La magie de pacte donne tous ses emplacements à un seul niveau.

| Niveau du personnage | Lanceur complet | Magie de pacte |
| --- | --- | --- |
| 1 | 2 | 1 de niv. 1 |
| 2 | 3 | 2 de niv. 1 |
| 3 | 4, 2 | 2 de niv. 2 |
| 4 | 4, 3 | 2 de niv. 2 |
| 5 | 4, 3, 2 | 2 de niv. 3 |
| 6 | 4, 3, 3 | 2 de niv. 3 |
| 7 | 4, 3, 3, 1 | 2 de niv. 4 |
| 8 | 4, 3, 3, 2 | 2 de niv. 4 |
| 9 | 4, 3, 3, 3, 1 | 2 de niv. 5 |
| 10 | 4, 3, 3, 3, 2 | 2 de niv. 5 |
| 11–12 | 4, 3, 3, 3, 2, 1 | 3 de niv. 5 |
| 13–14 | 4, 3, 3, 3, 2, 1, 1 | 3 de niv. 5 |
| 15–16 | 4, 3, 3, 3, 2, 1, 1, 1 | 3 de niv. 5 |
| 17 | 4, 3, 3, 3, 2, 1, 1, 1, 1 | 4 de niv. 5 |
| 18 | 4, 3, 3, 3, 3, 1, 1, 1, 1 | 4 de niv. 5 |
| 19 | 4, 3, 3, 3, 3, 2, 1, 1, 1 | 4 de niv. 5 |
| 20 | 4, 3, 3, 3, 3, 2, 2, 1, 1 | 4 de niv. 5 |

## Maîtrises, équipement et journal

| Clé | Saisie ou calcul |
| --- | --- |
| `proficiencies.armor.light` | Case de maîtrise des armures légères. |
| `proficiencies.armor.medium` | Case de maîtrise des armures intermédiaires. |
| `proficiencies.armor.heavy` | Case de maîtrise des armures lourdes. |
| `proficiencies.armor.shields` | Case de maîtrise des boucliers. Pour indiquer qu’un bouclier est équipé, cochez aussi `combat.shield`. |
| `proficiencies.weapons` | Liste d’armes ou catégories maîtrisées, en texte libre. Le jet de chaque arme lit la case `weapons[].maitrise`. |
| `proficiencies.tools` | Outils maîtrisés, en texte libre. |
| `proficiencies.languages` | Langues connues, en texte libre. |
| `equipment.currency.copper` | Nombre saisi de pièces de cuivre (pc). |
| `equipment.currency.silver` | Nombre saisi de pièces d’argent (pa). |
| `equipment.currency.electrum` | Nombre saisi de pièces d’électrum (pe). |
| `equipment.currency.gold` | Nombre saisi de pièces d’or (po). |
| `equipment.currency.platinum` | Nombre saisi de pièces de platine (pp). |
| `equipment.inventory[].nom` | Nom saisi de l’objet. |
| `equipment.inventory[].quantite` | Quantité saisie, par exemple `"2"`. Les commandes d’inventaire lisent un entier et traitent une valeur vide, illisible ou négative comme 0. |
| `equipment.inventory[].jets` | Tableau facultatif d’expressions de dés, par exemple `["2d4+2"]` pour une potion. Chacune a son bouton à côté de l’objet. |
| `equipment.inventory[].combat` | `"true"` garde l’objet sous la main : en tête du sac et, sur téléphone, à côté des attaques. Par défaut, seul un objet qui a au moins un jet y est. |
| `equipment.magicItems` | Tableau de chaînes décrivant les objets liés magiquement (harmonisés). L’application les compte sur 3, ou davantage pour un artificier à partir du niveau 10. Les autres objets magiques vont dans l’inventaire. |
| `equipment.notes` | Détails d’équipement, en texte libre. |
| `notes.notes` | Notes générales ou récit du personnage, en texte libre. |
| `favoriteRolls` | Jets favoris du lanceur de dés, par exemple `[{ "name": "Potion de soins", "expression": "2d4+2" }]`. |

Les pièces se convertissent aux taux des règles : 1 pp = 10 po, 1 po = 10 pa, 1 pe = 5 pa, 1 pa = 10 pc. L’application fait la monnaie quand un paiement manque de pièces. Elle garde sinon chaque sorte de pièce telle qu’elle est saisie.

### Compagnons de table

Depuis la 6.3.0, `companions` réunit les amis du personnage. On les voit sous son nom, dans la fenêtre « Compagnons » (`C`) et pendant les repos. La liste est facultative, à la racine de la fiche, au même niveau que `quests`. Les huit premières lignes qui ont un nom sont lues, dans l’ordre où chacun s’assoit.

Un compagnon ne porte que ce qui se voit à table : ni points de vie, ni équipement, ni notes. Ajoutez un personnage jouable comme une fiche à part, pas ici.

| Clé dans `companions[]` | Même valeur que | Rôle |
| --- | --- | --- |
| `nom` | `character.identity.characterName` | Nom affiché. **Obligatoire** : sans lui, la ligne est ignorée. Si le même revient deux fois, seul le premier est lu. |
| `classe` | `character.identity.class` | Classe affichée. Choisit aussi le décor du portrait quand `avatar_scene` est absent. |
| `niveau` | `life.level` | Niveau affiché. Choisit aussi le métal du cadre. |
| `espece` | `character.identity.species` | Choisit le modèle quand `avatar_race` est absent. |
| `avatar_race` | `avatar.race` | Modèle du portrait. |
| `avatar_gender` | `avatar.gender` | Silhouette. |
| `avatar_skin_color` | `avatar.skinColor` | Couleur de peau. |
| `avatar_hair_style`, `avatar_hair_color` | `avatar.hairStyle`, `avatar.hairColor` | Coiffure et sa couleur. |
| `avatar_beard_style` | `avatar.beardStyle` | Barbe. |
| `avatar_shirt_style`, `avatar_shirt_color` | `avatar.shirtStyle`, `avatar.shirtColor` | Haut et sa couleur. |
| `avatar_trousers_style`, `avatar_trousers_color` | `avatar.trousersStyle`, `avatar.trousersColor` | Bas et sa couleur. |
| `avatar_hat_style`, `avatar_hat_color` | `avatar.hatStyle`, `avatar.hatColor` | Couvre-chef et sa couleur. |
| `avatar_glasses` | `avatar.glasses` | Ce qui se porte sur le visage. |
| `avatar_weapon` | `avatar.weapon` | Objet tenu dans une main ou dans les deux. |
| `avatar_scene` | `avatar.scene` | Décor du portrait. |
| `avatar_mood` | `other.avatar_mood` | Émotion (depuis la 6.5.0). |
| `avatar_over`, `avatar_over_color` | mêmes clés dans `other` | Pièce portée par-dessus et sa couleur (depuis la 6.5.0). |
| `avatar_weapon_color` | même clé dans `other` | Couleur de l’objet (depuis la 6.5.0). |
| `avatar_second_item`, `avatar_second_item_color` | mêmes clés dans `other` | Objet dans l’autre main et sa couleur (depuis la 6.5.0). |

Les codes acceptés sont ceux des tableaux de [Configurer l’avatar](#configurer-lavatar), avec les mêmes valeurs par défaut. Une version antérieure à la 6.5.0 ne garde pas, chez un compagnon, les clés arrivées avec elle. Ce fragment est à placer à la racine de la fiche.

```json
{
  "companions": [
    {
      "nom": "Grolda Pied-de-Fer",
      "classe": "Barbare",
      "niveau": "6",
      "espece": "Naine",
      "avatar_gender": "female",
      "avatar_race": "dwarf",
      "avatar_hair_style": "braids",
      "avatar_hair_color": "copper",
      "avatar_shirt_style": "vest",
      "avatar_shirt_color": "crimson",
      "avatar_trousers_style": "kilt",
      "avatar_trousers_color": "brown",
      "avatar_glasses": "sun",
      "avatar_weapon": "axe",
      "avatar_scene": "steppe",
      "avatar_mood": "smile",
      "avatar_over": "bandolier",
      "avatar_second_item": "mug"
    },
    { "nom": "Thalion", "classe": "Rôdeur", "espece": "Elfe" }
  ]
}
```

#### Partager un portrait

« Copier mon portrait » dans l’atelier d’avatar et « Partager mon portrait » dans la fenêtre Compagnons fournissent une petite fiche JSON sur une seule ligne, avec les clés habituelles du format groupé. Le destinataire colle ce texte dans « Inviter un compagnon », un ami à la fois. L’invitation accepte aussi une fiche entière et en extrait les données du portrait.

```json
{
  "character": {
    "identity": { "characterName": "Zibeline Toctoc", "class": "Artificière", "species": "Gnome" },
    "appearance": {
      "avatar": {
        "gender": "female",
        "race": "gnome",
        "hairStyle": "bun",
        "hairColor": "pink",
        "shirtStyle": "doublet",
        "shirtColor": "ocean",
        "trousersStyle": "cargo",
        "trousersColor": "brown",
        "weapon": "hammer",
        "hatStyle": "beret",
        "hatColor": "crimson",
        "scene": "forge"
      }
    }
  },
  "life": { "level": "6" },
  "other": { "avatar_mood": "smile", "avatar_over": "apron" }
}
```

#### Copier un style

« Copier le style », dans Chroniques Portraits, fournit la même petite fiche avec une identité vide : seulement `character.appearance.avatar`, et `other` pour les six réglages de la 6.5.0. « Coller un style », dans l’atelier d’avatar, accepte ce texte, un portrait partagé ou une fiche entière. Il n’en garde que l’apparence, et remplace **toute** celle du personnage : un réglage absent reprend sa valeur par défaut.

```json
{
  "character": { "identity": {}, "appearance": { "avatar": { "race": "dwarf", "gender": "female", "shirtStyle": "corset", "shirtColor": "moss", "weapon": "mug" } } },
  "other": { "avatar_mood": "smile", "avatar_over": "apron" }
}
```

#### Consignes de génération d’un compagnon (manuelle ou par IA)

1. Demandez où il va servir. Pour une fiche à importer, écrivez une ligne de `companions[]`. Pour un texte à coller dans « Inviter un compagnon », écrivez une fiche réduite, une par compagnon.
2. Donnez toujours un nom, différent de celui des autres et de celui du personnage.
3. Suivez les [consignes de génération d’un avatar](#7-consignes-de-génération-dun-avatar-manuelle-ou-par-ia) pour le portrait, sans mélanger les deux écritures : `hairStyle` dans une fiche, `avatar_hair_style` dans `companions[]`. Les six réglages de la 6.5.0 gardent le même nom partout. Dans `companions[]`, ils s’écrivent sur la ligne du compagnon, avec les autres. Dans une fiche réduite, ils vont dans `other`.
4. N’ajoutez ni points de vie, ni caractéristiques, ni équipement : ils ne seraient pas gardés.

### Quêtes

Chaque ligne de `quests` est un objet.

| Clé dans `quests[]` | Saisie ou calcul |
| --- | --- |
| `titre` | Titre saisi de la quête. |
| `statut` | Statut choisi parmi `""` (sans statut), `proposee`, `en_cours`, `terminee`, `echouee`, `abandonnee`. |
| `pnj` | Personnages non joueurs concernés, en texte libre. |
| `lieu` | Lieu saisi. |
| `recompense` | Récompense décrite en texte libre. Reportez les gains dans l’inventaire ou les pièces au besoin. |
| `description` | Objectif ou description de la quête, en texte libre. |
| `notes` | Suivi de la quête, en texte libre. |
| `replie` | Case d’affichage des versions précédentes. Conservée, sans effet depuis la 6.0.0. |

## Réglages facultatifs

Vous pouvez omettre le bloc `settings` entier. Il contient des préférences propres à cette fiche.

Depuis la 5.2.0, la réduction des animations et les réglages des dés appartiennent au navigateur, comme les tuiles sombres depuis la 6.2.0 et les réglages ajoutés par la 6.3.1 : ils ne sont dans aucun fichier. Les clés `reduceMotion`, `dismissDiceOnClick`, `manualDiceThrow`, `diceThrowPower`, `diceSpinPower` et `diceSize` des anciens fichiers sont acceptées, sans effet, et ne sont plus exportées.

Depuis la 6.0.0, la fiche tient sur une seule page, sans repli ni affichage compact. `textAreaMode`, `compactWeapons`, `compactSpells`, `questStatusFilter`, `sections` et `combatSummaryLayout` ne changent plus rien à l’écran. La fiche les conserve et les exporte pour que le fichier s’ouvre comme avant dans une version plus ancienne.

| Clé dans `settings` | Valeur et défaut |
| --- | --- |
| `theme` | `fighter` (défaut), `rogue`, `wizard`, `druid`, `paladin`, `necromancer`, `barbarian`, `assassin`, `bard`, `monk`, `warlock`, `ranger`, puis `cleric`, `sorcerer`, `artificer`, `vigil`, `feywild`, `hells`, `storm`, `darkula`, `monokai`, `solarized`, `commit`, `synthwave`, `copybook`, `terminal`, `obsidian`, `night`, `kintsugi` et `eclipse` (depuis la 6.2.0). Les six derniers se débloquent avec leurs dés : `paper` pour `copybook`, `code` pour `terminal`, et le jeu du même nom pour les autres. Un thème reçu avec un fichier s’affiche même s’il n’a pas encore été trouvé dans ce navigateur. |
| `diceSet` | Dés du personnage (depuis la 6.1.0) : `gems` (défaut), `ember`, `dragon`, `obsidian`, `bone`, `frost`, `night`, `steel`, `fate`, `code`, `billiards`, `glass`, `pixels`, `paper`, `phylactery`, `opal`, puis `kintsugi`, `jelly`, `forgotten` et `eclipse` (depuis la 6.2.0). `random` (depuis la 6.2.0) en prend un différent à chaque lancer, parmi ceux trouvés dans ce navigateur. Un jeu reçu avec un fichier s’utilise même s’il n’a pas encore été trouvé dans ce navigateur. Un code inconnu donne `gems`. |
| `d20Color` | Couleur du d20 (depuis la 6.2.0), ou de tous les dés d’un jeu qui se teint en entier (depuis la 6.3.0) : `ember`, `obsidian`, `fate`, `code`, `paper`, `phylactery`, `kintsugi`, `jelly` et `forgotten`, qui gardent leurs couleurs si le champ est absent. Avec les autres jeux, `theme` (défaut) donne au d20 celle du thème, `set` lui laisse celle de son jeu de dés, et `ruby`, `amber`, `emerald`, `lagoon`, `sapphire` ou `amethyst` une gemme qui ne change pas avec le thème. Sans effet avec `eclipse`, dont le d20 est toujours le soleil. |
| `textAreaMode` | `edit` (défaut) pour écrire, `visual` pour l’aperçu. |
| `compactWeapons` | `"true"` pour l’affichage compact des armes. Désactivé par défaut. |
| `compactSpells` | `"true"` pour l’affichage compact des sorts. Désactivé par défaut. |
| `compactLists` | Ancien réglage, recopié vers `compactWeapons` et `compactSpells` si ces clés sont absentes, puis retiré du format exporté. |
| `skillSort` | `name` (défaut) trie par nom. `ability` trie par caractéristique puis par nom. |
| `questStatusFilter` | `all` (défaut), `active` (proposées ou en cours), `terminee`, `echouee`, `abandonnee`. |
| `sections.<id>.folded` | `"true"` pour replier le panneau. Les IDs repliables sont `armes`, `capacites`, `emplacements_sorts`, `sorts`, `pieces`, `equipement`, `maitrises`, `quetes`, `notes`. |
| `tileLayout` | Objet ordonnant les panneaux de la fiche dans quatre zones. Voir la disposition ci-dessous. |
| `combatSummaryLayout` | Objet de visibilité des blocs du résumé, avec de vrais booléens JSON `true` ou `false`, sans guillemets. |

Disposition par défaut de `settings.tileLayout`, avec une liste ordonnée d’identifiants par zone.

```json
{
  "top": ["header", "caracteristiques"],
  "left": ["combat", "armes", "capacites", "pieces"],
  "right": ["emplacements_sorts", "sorts", "equipement", "maitrises"],
  "bottom": ["notes", "quetes"]
}
```

Pour une disposition personnalisée, donnez les quatre tableaux. La normalisation ignore les doublons et les identifiants inconnus. L’ancienne zone `wide` reste lisible et se répartit entre `top` et `bottom`.

Depuis la 6.0.0, la page place ses blocs dans deux colonnes, sous les caractéristiques :

- `left` et `right` donnent le contenu de chaque colonne, dans l’ordre. Les blocs inscrits dans `top` ou `bottom` rejoignent la colonne où il reste le plus de place.
- `header` est le bloc « Personnage » (apparence et personnalité). Il peut aller dans `left` ou `right`. Sinon, il revient au début de `top`. Il ne se masque pas.
- `caracteristiques` reste en haut de la page. L’omettre masque les caractéristiques et les compétences.
- `combat` et `emplacements_sorts` n’ont plus de bloc à eux : leurs valeurs sont dans le bandeau du haut et avec les sorts. `pieces` s’affiche dans le sac ; l’omettre masque les pièces.
- Tout autre identifiant omis masque son bloc.

Dans `settings.combatSummaryLayout`, lu par les versions 5.x, les clés `statistics`, `savingThrows`, `skills`, `classFeatures`, `items`, `attacks`, `spellcasting`, `spellSlots` et `spells` valent `true` par défaut. `coins` et `appearance` valent `false` par défaut. Par exemple, `{"coins": true}` demande d’afficher les pièces et garde les autres valeurs par défaut. `savingThrows` regroupe les tests de caractéristique, les sauvegardes et les sauvegardes contre la mort. Les trois blocs de magie ne s’affichent que si la fiche contient un sort, une valeur d’incantation ou un emplacement modifié.

## Cases de sauvegarde contre la mort et champs hérités

`other` contient des champs du modèle interne sans emplacement dédié dans le format groupé. Pour initialiser une fiche neuve, omettez ce bloc. Pour transférer une fiche en cours de partie, les cases suivantes sont renseignées à la main, chacune avec `"true"` ou `"false"`.

| Clés dans `other` | Valeur |
| --- | --- |
| `mort_succes_1`, `mort_succes_2`, `mort_succes_3` | Première, deuxième et troisième cases de réussite. |
| `mort_echecs_1`, `mort_echecs_2`, `mort_echecs_3` | Première, deuxième et troisième cases d’échec. |

Les deux types de repos effacent ces cases. Le fichier stocke l’état de chaque case individuellement. Par exemple, `"other": {"mort_succes_1": "true"}` coche une réussite.

Les anciens réglages de disposition peuvent aussi apparaître dans `other`. `tile_order` est un tableau d’identifiants, `tile_sides` associe un identifiant à `left` ou `right`, et `tile_widths` associe un identifiant à un booléen JSON (`true` pour une tuile large). La fiche utilise ces réglages si aucune disposition groupée n’est définie. Les exports peuvent préserver des champs supplémentaires dans `settings` et des valeurs simples dans `other`. Pour un nouveau personnage, choisissez les chemins documentés plutôt que de dupliquer des champs internes dans `other`.

## Anciens fichiers et sauvegardes de collection

L’import individuel accepte aussi le format historique plat, l’enveloppe `{ "metadata": {}, "data": { ... } }` et l’ancien format `{ "metadata": {}, "character": { ... }, "lists": { ... } }`. Le format groupé documenté ici est celui à partager pour créer une fiche.

Une sauvegarde de collection se charge via **Fichier → Charger** en choisissant la collection. Son objet racine contient `metadata` (`type: "collection"`, `formatVersion: 1`, `version` de l’application et `generatedAt` à l’export), `schemaVersion: 1`, `activeCharacterId` et `characters`. Les entrées de `characters` sont indexées par UUID. Chacune contient `id` (le même UUID), `createdAt` et `updatedAt` (dates ISO à l’export), et `data` (champs internes plats). L’import individuel attribue lui-même l’identifiant et les dates.
