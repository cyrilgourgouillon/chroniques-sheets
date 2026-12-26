import type { DiceSetId } from '@/features/dice/model';
import type { Language } from '@/shared/i18n';
import type { Keepsake } from './keepsakes';

type Passage = Record<Language, string>;
interface Page {
  discovery: Passage;
  effect: Passage;
}

const page = (fr: readonly [string, string], en: readonly [string, string]): Page => ({
  discovery: { fr: fr[0], en: en[0] },
  effect: { fr: fr[1], en: en[1] },
});

/** The pages only tell their tales once the corresponding keepsake has been found. */
export const MEMORY_PAGES: Record<Keepsake, Page> = {
  shootingStars: page(
    ['Lors d’un repos long, le ciel vous a offert un spectacle rare : des étoiles ont quitté leur place.', 'Leurs traînées lumineuses traversent la scène du feu de camp ; ce souvenir peut être contemplé à nouveau ici.'],
    ['During a long rest, the sky offered a rare sight: stars slipped from their places.', 'Their luminous trails cross the campfire scene; this memory can be revisited here.'],
  ),
  fullMoon: page(
    ['Le hasard d’un repos long vous a fait veiller sous une lune ronde et généreuse.', 'Sa lumière argente le campement ; une nuit paisible à retrouver dans le carnet.'],
    ['A chance long rest found you beneath a full and generous moon.', 'Its light silvers the campsite; a peaceful night to revisit in the notebook.'],
  ),
  northernLights: page(
    ['Un soir, pendant un repos long, les voiles du ciel se sont ouverts.', 'Des aurores dansent au-dessus du feu. Le carnet en conserve le spectacle.'],
    ['One evening, during a long rest, the veils of the sky parted.', 'Auroras dance above the fire. The notebook preserves the spectacle.'],
  ),
  bloodMoon: page(
    ['Lors d’un repos long, l’ombre de la terre est passée sur la lune, et la nuit a changé de couleur.', 'Le ciel rougit, le feu baisse, et un loup hurle sur la crête. Ces yeux dans les bois ne sont pas ceux d’un chat.'],
    ['During a long rest, the shadow of the earth passed over the moon, and the night changed colour.', 'The sky turns red, the fire burns low, and a wolf howls on the ridge. Those eyes in the woods are not those of a cat.'],
  ),
  dragon: page(
    ['Pendant un repos court, un battement d’ailes a troublé la tranquillité du ciel. Quelle rare rencontre !', 'La silhouette d’un dragon traverse l’horizon de votre halte ; le souvenir peut être revu à loisir.'],
    ['During a short rest, a beat of wings disturbed the quiet sky. What a rare encounter!', 'A dragon’s silhouette crosses the horizon of your halt; revisit the memory whenever you like.'],
  ),
  crow: page(
    ['Au détour d’un repos court, un visiteur à plumes s’est intéressé à votre repas.', 'Le corbeau se faufile dans la scène de la halte et emporte son butin de fromage.'],
    ['During a short rest, a feathered visitor took an interest in your meal.', 'The crow slips into the resting scene and steals its prize of cheese.'],
  ),
  butterfly: page(
    ['Le hasard d’un repos court a porté jusqu’à vous un fragile visiteur ailé.', 'Un papillon volette près de votre personnage, un instant de répit conservé dans ces pages.'],
    ['A chance short rest brought a fragile winged visitor to you.', 'A butterfly flutters near your character, a moment of respite preserved in these pages.'],
  ),
  cube: page(
    ['Pendant un repos court, quelque chose de transparent a traversé la prairie, sans se presser.', 'Un cube gélatineux passe derrière votre personnage. Un casque, un os et une épée flottent dedans : tout ce qui reste de ceux qui n’ont pas levé les yeux de leur repas.'],
    ['During a short rest, something see-through crossed the meadow, in no hurry at all.', 'A gelatinous cube goes by behind your character. A helmet, a bone and a sword float inside: all that is left of those who did not look up from their meal.'],
  ),
  snow: page(
    ['Un soir où la neige avait effacé la route de l’auberge, vos compagnons vous attendaient dehors, de la neige jusqu’à la taille.', 'Il en tombe sur toutes les têtes, et le bonhomme de neige a été invité aussi. La scène revient certains soirs d’hiver, ou avec les dés de Givre.'],
    ['One evening when the snow had wiped out the road to the inn, your party was waiting for you outside, up to the waist in it.', 'It falls on every head, and the snowman was invited too. The scene comes back on some winter evenings, or with the Frost dice.'],
  ),
  bivouac: page(
    ['Vous aviez perdu la moitié de vos forces. Vos compagnons ont monté les tentes et allumé un feu, sans poser de questions.', 'Un tronc sert de table, et une chouette monte la garde. La scène revient de temps en temps, quand votre personnage est mal en point.'],
    ['You had lost half your strength. Your party put up the tents and lit a fire, without asking any questions.', 'A trunk serves as a table, and an owl keeps watch. The scene comes back now and then, when your character is in a bad way.'],
  ),
  village: page(
    ['Inspiré, et sans une égratignure : il fallait fêter ça. Le village avait déjà sorti les fanions et les tourtes.', 'Un feu d’artifice éclate derrière les toits, et les confettis finissent dans les chopes. La scène revient de temps en temps, les jours où tout va bien.'],
    ['Inspired, and without a scratch: that called for a party. The village had already brought out the bunting and the pies.', 'Fireworks burst behind the roofs, and the confetti ends up in the mugs. The scene comes back now and then, on days when all is well.'],
  ),
  dungeon: page(
    ['Vous avez cherché vos compagnons en plein combat. Ils étaient là où vous les aviez laissés : cernés.', 'Deux gobelins, un cube et beaucoup trop d’yeux. Les armes sont sorties, les chopes sont restées à l’auberge. La scène revient tant qu’un combat est en cours.'],
    ['You looked for your party in the middle of a fight. They were right where you had left them: surrounded.', 'Two goblins, one cube, and far too many eyes. The weapons are out, the mugs stayed at the inn. The scene comes back as long as a fight goes on.'],
  ),
  peak: page(
    ['Un banc complet, un combat engagé, et un trésor qui n’était à personne. Tout le monde a souri pour le souvenir.', 'Quelqu’un, derrière, n’était pas prévu sur l’image. Il lui arrive même de rugir. La scène revient dans les combats d’une grande tablée.'],
    ['A full bench, a fight under way, and a treasure that belonged to nobody. Everybody smiled for the souvenir.', 'Somebody, behind, was not meant to be in the picture. It even roars now and then. The scene comes back in the fights of a large party.'],
  ),
  baths: page(
    ['Vous étiez à bout de forces. Vos compagnons vous ont emmené plus haut dans la montagne, là où l’eau sort chaude des rochers.', 'Une serviette pliée sur chaque tête, un canard en bois qui prend son temps et un macaque qui était là avant vous. La scène revient de temps en temps, tant que votre personnage est épuisé.'],
    ['You were at the end of your strength. Your party took you further up the mountain, where the water comes hot out of the rocks.', 'A folded towel on every head, a wooden duck in no hurry, and a macaque who was there before you. The scene comes back now and then, for as long as your character is exhausted.'],
  ),
  totality: page(
    ['Les dés d’Éclipse en main, vous avez rejoint vos compagnons sur une colline. Ils avaient apporté un pique-nique et des lunettes en carton.', 'Le soleil disparaît, les tournesols ne savent plus où regarder et la poule est allée se coucher. La scène revient de temps en temps, avec ces dés-là.'],
    ['With the Eclipse dice in hand, you met your party on a hill. They had brought a picnic and cardboard glasses.', 'The sun goes out, the sunflowers no longer know where to look, and the hen has gone to bed. The scene comes back now and then, with those very dice.'],
  ),
  cat: page(
    ['Dix repos longs ont suffi pour qu’une petite présence, jusque-là cachée dans les bois, vous accorde sa confiance.', 'Ce compagnon partage désormais vos haltes et vos nuits. Vous pouvez lui donner un nom, choisir son pelage et son collier.'],
    ['Ten long rests were enough for a little presence, once hidden in the woods, to trust you.', 'This companion now shares your halts and nights. Give it a name, choose its coat and collar.'],
  ),
  meow: page(
    ['Vous l’avez appelé dans la recherche, et il a répondu à votre voix, comme à celle d’un vieil ami.', 'Il se montre auprès du lierre et vous accueille à sa manière, chaque fois que vous l’appelez.'],
    ['You called to him through the search, and he answered your voice as he would an old friend.', 'He appears by the ivy and greets you in his own way whenever you call.'],
  ),
  abracadabra: page(
    ['Vous avez confié à la recherche la vieille formule des apprentis magiciens. La magie a pris un chemin inattendu.', 'Votre portrait se change un instant en grenouille ; le sort finit par se dissiper.'],
    ['You entrusted the old apprentice’s incantation to the search. The magic took an unexpected turn.', 'Your portrait turns into a frog for a while; the spell eventually fades.'],
  ),
  tavern: page(
    ['Le nom d’un refuge des voyageurs, confié à la recherche, vous a ouvert la porte d’une taverne.', 'Au comptoir, des rumeurs vous attendent. Tendez l’oreille à une autre table pour entendre de nouveaux récits.'],
    ['The name of a travellers’ refuge, whispered into the search, opened the door to a tavern.', 'Rumours await at the counter. Listen at another table to hear new tales.'],
  ),
  mimic: page(
    ['Vous avez prononcé dans la recherche le nom d’une créature qui emprunte le visage des coffres.', 'Un trésor se présente à vous. Ouvrez-le, si le cœur vous en dit : ses dents sont bien réelles, dans cette petite scène.'],
    ['You spoke into the search the name of a creature that wears the face of a chest.', 'A treasure presents itself. Open it if you dare: its teeth are all too real in this little scene.'],
  ),
  cheat: page(
    ['L’envie de tromper le destin s’est glissée jusque dans votre recherche.', 'Un dé tombe sur son 20, hésite, puis se retourne de lui-même sur son 1, sous l’orage. Ce tour ne change pas les véritables lancers.'],
    ['The temptation to cheat fate slipped into your search.', 'A die lands on its 20, wavers, then turns itself over onto its 1, under the storm. This trick does not change real rolls.'],
  ),
  dracarys: page(
    ['Dans la recherche, vous avez prononcé le mot qui commande le feu des dragons.', 'Une tour lointaine s’embrase sous un souffle de flammes, le temps d’une petite scène.'],
    ['In the search, you spoke the word that commands dragonfire.', 'A distant tower is engulfed in a breath of flame, for the duration of a little scene.'],
  ),
  nox: page(
    ['Vous avez nommé l’ombre ou la lumière dans la recherche, et le monde a obéi à votre formule.', 'Nox fait tomber la nuit sur la page ; Lumos rappelle la lumière.'],
    ['You named shadow or light in the search, and the world obeyed your spell.', 'Nox lets night fall across the page; Lumos calls back the light.'],
  ),
  mellon: page(
    ['Un mot d’amitié dans la langue des elfes, murmuré à la recherche, a entrouvert une porte de pierre.', 'Derrière elle, les voyageurs bienvenus trouvent un indice sur l’un des secrets qui leur échappent encore.'],
    ['A word of friendship in the language of Elves, whispered into the search, opened a stone door.', 'Beyond it, welcome travellers find a clue to one of the secrets still eluding them.'],
  ),
  yeepee: page(
    ['Votre cri de joie, confié à la recherche, a trouvé un écho jusque dans le ciel.', 'Un feu d’artifice jaillit sur la page pour célébrer votre enthousiasme.'],
    ['Your cry of joy, entrusted to the search, echoed all the way to the sky.', 'Fireworks burst across the page in celebration of your delight.'],
  ),
  answer: page(
    ['Vous avez confié à la recherche le nombre qui serait la réponse à la grande question de l’univers.', 'Une machine grande comme un mur y réfléchissait depuis sept millions et demi d’années. La réponse s’affiche enfin ; la question, elle, reste à découvrir.'],
    ['You entrusted the search with the number said to answer the great question of the universe.', 'A machine as large as a wall had been thinking about it for seven and a half million years. The answer shows at last; the question remains to be discovered.'],
  ),
  dog: page(
    ['Vous avez appelé Pixel dans la recherche ; un petit compagnon est sorti de son buisson.', 'Lancez-lui la balle : il reviendra toujours, prêt à jouer encore.'],
    ['You called Pixel through the search; a little companion emerged from his bush.', 'Throw him the ball: he will always return, ready to play again.'],
  ),
  insult: page(
    ['Vous avez demandé à la recherche de vous dire vos quatre vérités. Un barde n’attendait que ça.', 'Il accorde son luth et se moque de la caractéristique la plus faible de votre personnage. Il a toujours une autre rime en réserve.'],
    ['You asked the search for a few home truths. A bard was only waiting for that.', 'The lute is tuned, and the lowest ability of your character is made fun of. There is always another rhyme where that came from.'],
  ),
  jail: page(
    ['Deux 1 naturels consécutifs ont scellé le sort de votre dé : la patience de la table avait ses limites.', 'Le d20 de la barre se retrouve derrière les barreaux, jusqu’au prochain lancer qui lui rend sa liberté.'],
    ['Two consecutive natural 1s sealed your die’s fate: the table’s patience had its limits.', 'The d20 in the bar finds itself behind bars until the next roll sets it free.'],
  ),
  box: page(
    ['Vingt coups sur le d20 qui ouvre les dés, en moins de neuf secondes, et la serrure a fini par céder.', 'La boîte dévoile les jeux de dés cachés : ils rejoignent votre collection et peuvent être équipés. Une seule place y était vide.'],
    ['Twenty knocks on the d20 that opens the dice, in less than nine seconds, and the lock gave in.', 'The box reveals the hidden dice sets: they join your collection and can be equipped. A single place in it was empty.'],
  ),
  visit: page(
    ['Une fois votre compagnon apprivoisé, il a profité d’environ une minute et demie de silence à la table pour revenir vers vous.', 'Il vient s’asseoir près des dés ; une caresse le fait ronronner, puis l’agitation du jeu le fait repartir.'],
    ['Once you had befriended your companion, he took advantage of about a minute and a half of quiet at the table to return to you.', 'He sits beside the dice; a stroke makes him purr, and the bustle of the game sends him on his way.'],
  ),
  moth: page(
    ['Lorsque la dernière pièce a quitté votre bourse, sa discrète locataire n’a plus eu de raison d’y rester.', 'Une mite s’envole de la bourse devenue vide, laissant derrière elle un peu de poussière et un souvenir.'],
    ['When the last coin left your purse, its quiet lodger had no reason to stay.', 'A moth flies from the empty purse, leaving a little dust and a memory behind.'],
  ),
  whelp: page(
    ['Votre bourse a dépassé la valeur de mille pièces d’or. Quelqu’un l’a senti de très loin, et ce quelqu’un n’était pas bien grand.', 'Un petit dragon dort sur vos pièces tant qu’il en reste assez. Dépensez-en, et il ouvre un œil.'],
    ['Your purse went past the worth of a thousand gold pieces. Someone smelt it from very far away, and that someone was not very big.', 'A small dragon sleeps on your coins as long as there are enough of them. Spend some, and it opens an eye.'],
  ),
  nothing: page(
    ['Vous avez voulu lancer un dé qui n’a aucune face, ou aucun dé du tout : d0 ou 0d20, dans les dés comme dans la recherche.', 'La lumière s’éteint au-dessus d’une table vide. Une boule de paille passe. Personne ne sait quoi annoncer.'],
    ['You tried to roll a die without a single face, or no die at all: d0 or 0d20, in the dice as in the search.', 'The light goes out over an empty table. A tumbleweed rolls by. Nobody knows what to call out.'],
  ),
  hamster: page(
    ['Le nom de Minsc, porté par votre personnage, a réveillé une ancienne légende.', 'Un petit hamster se tient à ses côtés dans le portrait, fidèle compagnon du célèbre rôdeur.'],
    ['The name Minsc, borne by your character, awakened an old legend.', 'A tiny hamster stands beside them in the portrait, faithful companion to the famed ranger.'],
  ),
  lostEye: page(
    ['En portant le nom de Vecna, votre personnage a attiré l’écho d’une relique maudite.', 'Un œil disparaît de son portrait, souvenir de la liche et de sa légende.'],
    ['By bearing the name Vecna, your character drew the echo of a cursed relic.', 'An eye vanishes from their portrait, a reminder of the lich and its legend.'],
  ),
  marshmallow: page(
    ['Dix fois, vous avez ravivé les braises du feu de camp lors d’un repos long. La flamme vous a récompensé.', 'Une guimauve apparaît au bout d’un bâton ; remuez encore les braises pour la dorer, sans oublier qu’elle peut brûler.'],
    ['Ten times you stirred the campfire embers during a long rest. The flame rewarded you.', 'A marshmallow appears on a stick; stir the embers again to toast it, remembering that it can burn.'],
  ),
  grave: page(
    ['La troisième sauvegarde contre la mort manquée a conduit votre personnage jusqu’à une colline silencieuse.', 'Une tombe et une épitaphe gardent son souvenir. La table peut le laisser reposer ou choisir de le ramener avec un point de vie.'],
    ['The third failed death save led your character to a quiet hill.', 'A grave and epitaph preserve their memory. The table may let them rest or choose to bring them back with one hit point.'],
  ),
  race: page(
    ['Le cri « Fuyez !!! » dans la recherche, ou vingt coups sur le logo de la barre en neuf secondes, a réveillé un dé gigantesque.', 'Il vous poursuit dans une course parsemée d’obstacles et de sauvegardes. Le carnet garde la trace de votre plus grande distance.'],
    ['The cry “Run!!!” in the search, or twenty knocks on the toolbar logo within nine seconds, awakened a colossal die.', 'It chases you through a race of obstacles and saving throws. The notebook records your longest distance.'],
  ),
  credits: page(
    ['Vous avez trouvé le petit cœur au pied de la fiche et lui avez donné une dernière pulsation.', 'Le générique déroule les aventures et les exploits de votre personnage, tandis qu’un dernier dé quitte le camp.'],
    ['You found the little heart at the foot of the sheet and gave it one final beat.', 'The credits roll through your character’s adventures and deeds as one last die leaves camp.'],
  ),
  code: page(
    ['Un enchaînement venu d’un autre âge (↑ ↑ ↓ ↓ ← → ← → B A), tapé au clavier ou écrit dans la recherche, a brisé le sceau du carnet.', 'Les pages se sont ouvertes d’un coup, les dés et les compagnons avec. Le dernier secret, lui, est resté dans le noir : aucun code ne l’ouvre. Le carnet peut toujours tout effacer, pour repartir de zéro.'],
    ['A sequence from another age (↑ ↑ ↓ ↓ ← → ← → B A), typed on the keyboard or written in the search, broke the seal of the notebook.', 'The pages opened at once, dice and companions included. The last secret stayed in the dark: no code opens it. The notebook can always erase everything and start from scratch.'],
  ),
  everyDie: page(
    ['On vous demandait combien de dés lancer. Dans la recherche, vous avez répondu « tous », avec un peu plus de mots.', 'Chaque jeu du carnet jette les siens, tous en même temps. Le total ne compte pour rien, sauf pour le plaisir. Plus il y a de jeux trouvés, plus la table est petite.'],
    ['You were asked how many dice to roll. In the search, you answered “every one of them”, or something like it.', 'Each set of the notebook throws its own, all at the same time. The total counts for nothing, except for the fun of it. The more sets are found, the smaller the table gets.'],
  ),
  tower: page(
    ['Dans la recherche, vous avez demandé une tour de dés, ou voulu les empiler. La barre du bas a fait de la place.', 'Chaque dé se porte à la main, se tourne et se pose. Un seul peut toucher la barre : au suivant qui y tombe, la partie est finie. Le carnet garde la plus haute des tours, et le chat, s’il est là, a son avis sur la question.'],
    ['In the search, you asked for a dice tower, or to stack them. The bar at the bottom made some room.', 'Each die is carried by hand, turned and put down. Only one may touch the bar: the next one to fall there ends the game. The notebook keeps the highest tower, and the cat, if there is one, has its own opinion on the matter.'],
  ),
  ritual: page(
    ['Vous avez fait tomber la nuit d’un mot. Un personnage inspiré a gardé deux d20 dans la main, sans bouger, pendant quinze secondes.', 'Les dés se sont changés en soleil et en lune, et le jour s’est caché en plein jour. Rien n’empêche de les rappeler : ils reviennent toujours.'],
    ['You made the night fall with a word. An inspired character kept two d20s in one hand, without moving, for fifteen seconds.', 'The dice turned into the sun and the moon, and the day went into hiding. Nothing stops you from calling them again: they always come back.'],
  ),
};

/** Until the companion has joined, even the discovered call keeps its visitor anonymous. */
export const IVY_PAGE = page(
  ['Vous avez lancé un appel dans la recherche, et quelque chose a frémi derrière le lierre.', 'Une discrète présence vous a entendu, sans encore oser se montrer. Peut-être lui faudra-t-il un peu plus de temps.'],
  ['You sent a call through the search, and something stirred behind the ivy.', 'A quiet presence heard you, not yet daring to show itself. Perhaps it needs a little more time.'],
);

/** The path to each set and the spectacle of its critical success, then of its failure; never claims how it was actually acquired. */
export const DICE_PAGES: Record<DiceSetId, Page> = {
  gems: page(
    ['Personne n’a eu à les chercher : elles étaient sur la table avant le premier lancer, et elles y seront après le dernier.', 'Au 20 naturel, une rose de lumière s’ouvre sous le dé, et les gemmes en jaillissent. Au 1, un petit nuage gris passe par là : la foudre d’abord, puis la pluie, et seulement sur lui.'],
    ['Nobody had to look for them: they were on the table before the first throw, and will be there after the last one.', 'On a natural 20, a rose of light opens under the die, and gems burst out of it. On a 1, a small grey cloud comes by: lightning first, then the rain, and only on it.'],
  ),
  ember: page(
    ['Dix 1 naturels obtenus lors de jets de d20 uniques depuis la fiche nourrissent les dernières braises. Les lancers libres ne les attisent pas.', 'Au 20 naturel, le sol se fissure et un souffle ardent jaillit des cendres autour du dé. Au 1, ça gronde longtemps, pour un rond de fumée.'],
    ['Ten natural 1s from single-d20 sheet rolls feed the last embers. Free rolls do not stoke them.', 'On a natural 20, the ground cracks and a fiery blast erupts from the ashes around the die. On a 1, it rumbles for a long time, for a ring of smoke.'],
  ),
  dragon: page(
    ['Dix 20 naturels obtenus lors de jets de d20 uniques depuis la fiche attirent le regard d’un dragon jaloux de son or. Les lancers libres ne comptent pas.', 'Un 20 naturel fait jaillir le trésor : l’or, la couronne, puis le dragon venu reprendre son dû. Au 1, le trésor n’est plus qu’un nuage de poussière d’or. Quand elle retombe, il reste une pièce de cuivre et une mite.'],
    ['Ten natural 20s from single-d20 sheet rolls draw the eye of a dragon jealous of its gold. Free rolls do not count.', 'A natural 20 brings forth the hoard: gold, a crown, then the dragon coming to reclaim its due. On a 1, the hoard is only a cloud of golden dust. Once it settles, one copper coin is left, with a moth.'],
  ),
  obsidian: page(
    ['Cinq coups dont les dés de dégâts atteignent tous leur maximum, comme taillés dans la roche noire, réveillent l’obsidienne.', 'Sur un 20 naturel, le verre noir se brise et ses éclats suspendus reflètent la lumière. Au 1, le verre ne bronche pas : c’est le dé qui se casse. Le thème Obsidienne taille la fiche dans le même verre noir.'],
    ['Five blows whose damage dice all reach their maximum, as if carved into black stone, awaken the obsidian.', 'On a natural 20, black glass shatters and its suspended fragments reflect the light. On a 1, the glass does not flinch: the die is what breaks. The Obsidian theme carves the sheet out of the same black glass.'],
  ),
  bone: page(
    ['Trois fois revenu de zéro point de vie. L’œil qu’on portait contre la mort rend entier ce qui a été brisé.', 'Il est taillé dans la nacre, serti d’or et de pierres. Au 20 naturel, un œil d’or s’ouvre sur le dé, et les signes s’allument là où il regarde. Au 1, c’est un œil maudit qui s’ouvre, et il pleure des braises.'],
    ['Three returns from zero hit points. The eye that was worn against death makes whole again what was broken.', 'It is carved out of mother-of-pearl, set with gold and stones. On a natural 20, an eye of gold opens on the die, and the signs light up wherever it looks. On a 1, the eye that opens is a cursed one, and it weeps embers.'],
  ),
  frost: page(
    ['Cinq sauvegardes de concentration réussies sans abandonner le sort suffisent à emprisonner votre sang-froid dans le cristal.', 'Au 20 naturel, un flocon géant s’abat sous le dé, gèle tout autour, puis éclate. Au 1, il est aussi beau, mais il fait trop chaud ici.'],
    ['Five successful concentration saves without losing the spell are enough to capture your composure in crystal.', 'On a natural 20, a giant snowflake slams down under the die, freezes everything around, then bursts. On a 1, it is just as beautiful, but it is too warm in here.'],
  ),
  night: page(
    ['Après trois repos longs, la nuit confie à l’aventurier un morceau de son ciel.', 'Au 20 naturel, une constellation se dessine dans une nébuleuse, puis un trou noir s’ouvre derrière le dé, et tout tourne autour de lui. Au 1, c’est le trou noir qui gagne : il avale tout. Le thème Nuit étoilée tend ce ciel derrière la fiche, et une étoile y file de temps en temps.'],
    ['After three long rests, the night entrusts the adventurer with a piece of its sky.', 'On a natural 20, a constellation is drawn inside a nebula, then a black hole opens behind the die, and everything goes round it. On a 1, the black hole wins: it swallows it all. The Starry night theme hangs that sky behind the sheet, and now and then a star falls.'],
  ),
  steel: page(
    ['Dix tours d’un même combat, sans en laisser un seul vide : dépensez à chaque tour une action, une réaction ou une action bonus, et faites usage des trois au cours du combat. Ainsi se trempe l’acier.', 'Au 20 naturel, le dé s’enfonce dans le métal en fusion, qui se fige en une étoile de lames. Au 1, l’étoile s’ouvre aussi, brille un instant, puis rouille, se grippe et tombe en morceaux.'],
    ['Ten rounds of a single fight, not one left empty: spend an action, reaction or bonus action each round, and use all three across the fight. Thus steel is tempered.', 'On a natural 20, the die sinks into molten metal, which sets as a star of blades. On a 1, the star opens too, shines for a moment, then rusts, jams and falls to pieces.'],
  ),
  fate: page(
    ['Cinq fois, un avantage efface un 1 ou un désavantage emporte un 20 lors d’un jet de d20 de la fiche. Les lancers libres ne tissent pas ces fils.', 'Au 20 naturel, des fils d’or et d’argent s’entrelacent autour du dé, jusqu’à l’heure où le destin se referme. Au 1, l’aiguille glisse d’une heure, le cadran se fend, et le sable s’en va.'],
    ['Five times, advantage erases a 1 or disadvantage takes away a 20 on a d20 sheet roll. Free rolls do not weave these threads.', 'On a natural 20, threads of gold and silver intertwine around the die until the hour when fate closes its pattern. On a 1, the hand slips by an hour, the dial cracks, and the sand runs out.'],
  ),
  code: page(
    ['Cinq champs modifiés directement dans le JSON de la fiche soulèvent le voile de ce monde fait de signes.', 'Sur un 20 naturel, une pluie de symboles lumineux traverse la page et tourbillonne autour du dé. Au 1, un écran bleu. La fiche aussi peut se lire comme du code, avec le thème Terminal.'],
    ['Five fields changed right in the JSON of the sheet lift the veil on this world of symbols.', 'On a natural 20, a rain of luminous symbols crosses the page and swirls around the die. On a 1, a blue screen. The sheet can be read as code too, with the Terminal theme.'],
  ),
  billiards: page(
    ['Trente lancers effectués à la main, et le dé reconnaît la maîtrise du geste.', 'Au 20 naturel, le dé casse le jeu, et toutes les boules rentrent, l’une après l’autre, la noire en dernier. Au 1, une seule rentre, et c’est la noire.'],
    ['Thirty throws made by hand, and the die recognises mastery of the gesture.', 'On a natural 20, the die breaks the rack, and all of the balls go in, one after the other, the black one last. On a 1, only one does, and it is the black one.'],
  ),
  glass: page(
    ['Des dés jetés sous six thèmes différents réunissent assez de couleurs pour composer un vitrail.', 'Au 20 naturel, une rosace s’assemble, et le soleil passe derrière elle. Au 1, un caillou passe au travers, et sa lumière reste au sol, en morceaux.'],
    ['Dice rolled under six different themes gather enough colours to compose a stained-glass window.', 'On a natural 20, a rose window assembles, and the sun goes past behind it. On a 1, a stone goes through it, and its light stays on the ground, in pieces.'],
  ),
  pixels: page(
    ['Vingt retouches aux attributs du portrait façonnent peu à peu la mémoire des petits carrés.', 'Au 20 naturel, un monde en pixels s’anime, entre pièces bondissantes, arc-en-ciel et petit compagnon. Au 1, le dé clignote, gonfle, et il ne reste qu’un trou.'],
    ['Twenty changes to portrait attributes gradually shape the memory of little squares.', 'On a natural 20, a pixel world comes to life with bouncing coins, a rainbow and a little companion. On a 1, the die blinks, swells, and only a hole is left.'],
  ),
  paper: page(
    ['Trois copies exportées de vos fiches, ou une fiche liée à un fichier, préservent vos aventures sur un papier qui ne craint plus l’oubli.', 'Au 20 naturel, un vingt sur vingt se dessine à la main, au milieu de griffonnages et d’un avion de papier. Au 1, la copie se couvre de rouge, finit en boule, et rate la corbeille. Le thème Cahier donne à la fiche les mêmes petits carreaux, et leur marge rouge.'],
    ['Three exported copies of your sheets, or a sheet linked to a file, preserve your adventures on paper that no longer fears being forgotten.', 'On a natural 20, full marks are drawn by hand amid doodles and a paper aeroplane. On a 1, the copy is covered in red, ends up as a ball, and misses the basket. The Copybook theme gives the sheet the same small squares, and their red margin.'],
  ),
  phylactery: page(
    ['Six sauvegardes contre la mort réussies arrachent autant de secrets au royaume des âmes.', 'Au 20 naturel, le glyphe se trace, ses runes s’allument une à une, un cœur se remet à battre, et le sort libère les esprits que le dé retenait. Au 1, ils y reviennent tous, le dé se consume, et tout devient gris.'],
    ['Six successful death saves wrest as many secrets from the realm of souls.', 'On a natural 20, the glyph draws itself, its runes light up one by one, a heart starts beating again, and the spell frees the spirits that the die held. On a 1, they all come back to it, the die burns away, and everything turns grey.'],
  ),
  kintsugi: page(
    ['Deux échecs contre la mort, et la sauvegarde suivante a tenu : une troisième réussite, ou un 20 naturel, juste avant la fin.', 'Au 20 naturel, le dé se brise avec le plat sur lequel il repose. Puis l’or recolle chaque morceau, sans rien cacher de l’accident. Au 1, il ne reste que du ruban adhésif. Le thème Kintsugi répare la fiche avec le même or.'],
    ['Two failures against death, and the next save held: a third success, or a natural 20, right before the end.', 'On a natural 20, the die shatters with the dish it lies on. Then gold puts every piece back together, and hides nothing of the accident. On a 1, there is only sticky tape left. The Kintsugi theme mends the sheet with the same gold.'],
  ),
  eclipse: page(
    ['Un 1 et un 20 dans le même jet de la fiche, avec un avantage ou un désavantage : une chance sur deux cents. Ou bien le rituel : un personnage inspiré, la nuit de « nox », et deux d20 gardés dans la main quinze secondes sans trembler.', 'Le d20 est le Soleil, le d12 la Lune, le d10 Jupiter, le d8 la Terre, le d6 Neptune et le d4 Mars. Ils n’ont pas d’ombre, et la table s’éteint quand ils roulent. Le 20 cache le soleil, et les nébuleuses sortent. Le 1 l’éteint : dessous, il y a une lune, et elle rougit. Si les deux tombent ensemble, ils viennent côte à côte, puis celui qui compte passe devant l’autre, et le ciel s’arrête. Le thème Éclipse éteint la fiche à son tour : il ne reste que la lumière qui dépasse de la lune.'],
    ['A 1 and a 20 in the same sheet roll, with advantage or disadvantage: one chance in two hundred. Or else the ritual: an inspired character, the night of “nox”, and two d20 kept in the hand for fifteen seconds without a tremor.', 'The d20 is the Sun, the d12 the Moon, the d10 Jupiter, the d8 the Earth, the d6 Neptune and the d4 Mars. They have no shadow, and the table goes dark while they roll. The 20 hides the sun, and the nebulae come out. The 1 puts it out: there is a moon under it, and it turns red. If both fall together, they come side by side, then the one that counts goes over the other, and the sky stands still. The Eclipse theme puts out the sheet in turn: all that is left is the light that goes past the moon.'],
  ),
  jelly: page(
    ['Quatre effets appliqués à vos personnages, tous réunis : un état, un niveau d’épuisement, un sort subi ou tout ce que vous ajoutez à la main. Le même peut compter plusieurs fois.', 'Rien n’est peint : on voit vraiment au travers, et ce qu’elle a avalé est dedans. Au 20 naturel, elle se dédouble, encore et encore, jusqu’à ce que tout éclate. Elle avale les restes, devient énorme, saute, et retombe : il y en a jusque sur l’écran. Au 1, un plus gros cube passe par là, digère, et repart.'],
    ['Four effects applied to your characters, all of them together: a condition, a level of exhaustion, a spell or anything you add by hand. The same one may count several times.', 'Nothing is painted: you really see through it, and what it swallowed is inside. On a natural 20, it splits in two, again and again, until all of them burst. It swallows what is left, gets enormous, leaps, and falls back: some of it ends up on the screen. On a 1, a larger cube comes by, digests, and goes on its way.'],
  ),
  forgotten: page(
    ['Dans la fenêtre « Aide et raccourcis », la dernière ligne était la seule à ne plus répondre. Il fallait la recopier dans la recherche. Là, dans la marge, un moine qui s’ennuyait avait peint des dés, certain que personne ne lirait jusque-là.', 'Chacun a ses pigments, sous de la feuille d’or : du pourpre, du vert-de-gris, de la garance, de l’indigo, du vert de vessie et du folium. Au 20 naturel, la page s’enlumine autour du dé, et le lierre gagne toute la marge. Un escargot le regarde pousser. Au 1, l’encrier se renverse, et quelqu’un traverse la page à quatre pattes.'],
    ['In the “Help and shortcuts” window, the last line was the only one that no longer answered. It had to be typed into the search. There, in the margin, a bored monk had painted some dice, certain that nobody would read that far.', 'Each of them has its own pigments, under gold leaf: purple, verdigris, madder, indigo, sap green and folium. On a natural 20, the page is illuminated around the die, and ivy fills the whole margin. A snail watches it grow. On a 1, the inkwell tips over, and somebody crosses the page on all fours.'],
  ),
  opal: page(
    ['Dix jeux de dés découverts font converger leurs éclats dans une seule pierre irisée.', 'Au 20 naturel, l’opale s’ouvre comme un œil de lumière, sous des voiles aux couleurs changeantes. Au 1, il bruine, et les couleurs s’en vont.'],
    ['Ten discovered dice sets bring their gleams together in a single iridescent stone.', 'On a natural 20, the opal opens like an eye of light beneath veils of shifting colours. On a 1, it drizzles, and the colours leave.'],
  ),
};
