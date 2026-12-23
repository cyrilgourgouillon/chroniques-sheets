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
    ['L’envie de tromper le destin s’est glissée jusque dans votre recherche.', 'Le dé que vous croyiez avoir posé sur vingt se retourne contre vous et révèle un un. Ce tour ne change pas les véritables lancers.'],
    ['The temptation to cheat fate slipped into your search.', 'The die you thought you had laid on twenty turns against you and reveals a one. This trick does not change real rolls.'],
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
    ['Vous avez confié à la recherche le nombre qui serait la réponse à la grande question de l’univers.', 'La réponse apparaît, aussi mystérieuse qu’autrefois. La question reste à découvrir.'],
    ['You entrusted the search with the number said to answer the great question of the universe.', 'The answer appears, as mysterious as ever. The question remains to be discovered.'],
  ),
  dog: page(
    ['Vous avez appelé Pixel dans la recherche ; un petit compagnon est sorti de son buisson.', 'Lancez-lui la balle : il reviendra toujours, prêt à jouer encore.'],
    ['You called Pixel through the search; a little companion emerged from his bush.', 'Throw him the ball: he will always return, ready to play again.'],
  ),
  jail: page(
    ['Deux 1 naturels consécutifs ont scellé le sort de votre dé : la patience de la table avait ses limites.', 'Le d20 de la barre se retrouve derrière les barreaux, jusqu’au prochain lancer qui lui rend sa liberté.'],
    ['Two consecutive natural 1s sealed your die’s fate: the table’s patience had its limits.', 'The d20 in the bar finds itself behind bars until the next roll sets it free.'],
  ),
  box: page(
    ['Un ancien enchaînement de touches (↑ ↑ ↓ ↓ ← → ← → B A), ou vingt coups rapides sur le d20 des dés en neuf secondes, vient à bout de la serrure.', 'La boîte dévoile tous les jeux de dés cachés : ils rejoignent votre collection et peuvent être équipés.'],
    ['An ancient sequence of keys (↑ ↑ ↓ ↓ ← → ← → B A), or twenty quick knocks on the dice launcher’s d20 within nine seconds, defeats the lock.', 'The box reveals every hidden dice set: they join your collection and can be equipped.'],
  ),
  visit: page(
    ['Une fois votre compagnon apprivoisé, il a profité d’environ une minute et demie de silence à la table pour revenir vers vous.', 'Il vient s’asseoir près des dés ; une caresse le fait ronronner, puis l’agitation du jeu le fait repartir.'],
    ['Once you had befriended your companion, he took advantage of about a minute and a half of quiet at the table to return to you.', 'He sits beside the dice; a stroke makes him purr, and the bustle of the game sends him on his way.'],
  ),
  moth: page(
    ['Lorsque la dernière pièce a quitté votre bourse, sa discrète locataire n’a plus eu de raison d’y rester.', 'Une mite s’envole de la bourse devenue vide, laissant derrière elle un peu de poussière et un souvenir.'],
    ['When the last coin left your purse, its quiet lodger had no reason to stay.', 'A moth flies from the empty purse, leaving a little dust and a memory behind.'],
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
};

/** Until the companion has joined, even the discovered call keeps its visitor anonymous. */
export const IVY_PAGE = page(
  ['Vous avez lancé un appel dans la recherche, et quelque chose a frémi derrière le lierre.', 'Une discrète présence vous a entendu, sans encore oser se montrer. Peut-être lui faudra-t-il un peu plus de temps.'],
  ['You sent a call through the search, and something stirred behind the ivy.', 'A quiet presence heard you, not yet daring to show itself. Perhaps it needs a little more time.'],
);

/** The natural path to each set and the spectacle of its critical success; never claims how it was actually acquired. */
export const DICE_PAGES: Record<Exclude<DiceSetId, 'gems'>, Page> = {
  ember: page(
    ['Dix 1 naturels obtenus lors de jets de d20 uniques depuis la fiche nourrissent les dernières braises. Les lancers libres ne les attisent pas.', 'Au 20 naturel, le sol se fissure et un souffle ardent jaillit des cendres autour du dé.'],
    ['Ten natural 1s from single-d20 sheet rolls feed the last embers. Free rolls do not stoke them.', 'On a natural 20, the ground cracks and a fiery blast erupts from the ashes around the die.'],
  ),
  dragon: page(
    ['Dix 20 naturels obtenus lors de jets de d20 uniques depuis la fiche attirent le regard d’un dragon jaloux de son or. Les lancers libres ne comptent pas.', 'Un 20 naturel fait jaillir le trésor : l’or, la couronne, puis le dragon venu reprendre son dû.'],
    ['Ten natural 20s from single-d20 sheet rolls draw the eye of a dragon jealous of its gold. Free rolls do not count.', 'A natural 20 brings forth the hoard: gold, a crown, then the dragon coming to reclaim its due.'],
  ),
  obsidian: page(
    ['Cinq coups dont les dés de dégâts atteignent tous leur maximum, comme taillés dans la roche noire, réveillent l’obsidienne.', 'Sur un 20 naturel, le verre noir se brise et ses éclats suspendus reflètent la lumière.'],
    ['Five blows whose damage dice all reach their maximum, as if carved into black stone, awaken the obsidian.', 'On a natural 20, black glass shatters and its suspended fragments reflect the light.'],
  ),
  bone: page(
    ['Trois fois revenu de zéro point de vie, un aventurier arrache à la mort un fragment de son domaine.', 'Au 20 naturel, des os épars se rassemblent en une main squelettique qui saisit le dé avant de le relâcher.'],
    ['Three returns from zero hit points tear a fragment of death’s domain away from it.', 'On a natural 20, scattered bones assemble into a skeletal hand that grasps the die before releasing it.'],
  ),
  frost: page(
    ['Cinq sauvegardes de concentration réussies sans abandonner le sort suffisent à emprisonner votre sang-froid dans le cristal.', 'Au 20 naturel, la glace pousse autour du dé, puis des flocons tombent.'],
    ['Five successful concentration saves without losing the spell are enough to capture your composure in crystal.', 'On a natural 20, ice grows around the die, then snow falls.'],
  ),
  night: page(
    ['Après trois repos longs, la nuit confie à l’aventurier un morceau de son ciel.', 'Au 20 naturel, une constellation prend forme autour du dé et une galaxie se met à tourner.'],
    ['After three long rests, the night entrusts the adventurer with a piece of its sky.', 'On a natural 20, a constellation takes shape around the die and a galaxy begins to turn.'],
  ),
  steel: page(
    ['Dix tours d’un même combat, sans en laisser un seul vide : dépensez à chaque tour une action, une réaction ou une action bonus, et faites usage des trois au cours du combat. Ainsi se trempe l’acier.', 'Au 20 naturel, le dé s’enfonce dans le métal en fusion, qui se solidifie avant de fondre à nouveau.'],
    ['Ten rounds of a single fight, not one left empty: spend an action, reaction or bonus action each round, and use all three across the fight. Thus steel is tempered.', 'On a natural 20, the die sinks into molten metal, which sets before melting again.'],
  ),
  fate: page(
    ['Cinq fois, un avantage efface un 1 ou un désavantage emporte un 20 lors d’un jet de d20 de la fiche. Les lancers libres ne tissent pas ces fils.', 'Au 20 naturel, des fils d’or et d’argent s’entrelacent autour du dé, jusqu’à l’heure où le destin se referme.'],
    ['Five times, advantage erases a 1 or disadvantage takes away a 20 on a d20 sheet roll. Free rolls do not weave these threads.', 'On a natural 20, threads of gold and silver intertwine around the die until the hour when fate closes its pattern.'],
  ),
  code: page(
    ['Vingt-cinq commandes exécutées depuis la recherche soulèvent le voile de ce monde fait de signes.', 'Sur un 20 naturel, une pluie de symboles lumineux traverse la page et tourbillonne autour du dé.'],
    ['Twenty-five commands carried out through the search lift the veil on this world of symbols.', 'On a natural 20, a rain of luminous symbols crosses the page and swirls around the die.'],
  ),
  billiards: page(
    ['Trente lancers effectués à la main, et le dé reconnaît la maîtrise du geste.', 'Au 20 naturel, le dé ouvre une partie de billard : les boules se dispersent sur le tapis.'],
    ['Thirty throws made by hand, and the die recognises mastery of the gesture.', 'On a natural 20, the die breaks the rack in a game of billiards: the balls scatter across the table.'],
  ),
  glass: page(
    ['Des dés jetés sous six thèmes différents réunissent assez de couleurs pour composer un vitrail.', 'Au 20 naturel, une rosace s’assemble et laisse passer des rayons de lumière colorée.'],
    ['Dice rolled under six different themes gather enough colours to compose a stained-glass window.', 'On a natural 20, a rose window assembles and lets coloured light shine through.'],
  ),
  pixels: page(
    ['Vingt retouches aux attributs du portrait façonnent peu à peu la mémoire des petits carrés.', 'Au 20 naturel, un monde en pixels s’anime, entre pièces bondissantes, arc-en-ciel et petit compagnon.'],
    ['Twenty changes to portrait attributes gradually shape the memory of little squares.', 'On a natural 20, a pixel world comes to life with bouncing coins, a rainbow and a little companion.'],
  ),
  paper: page(
    ['Trois copies exportées de vos fiches, ou une fiche liée à un fichier, préservent vos aventures sur un papier qui ne craint plus l’oubli.', 'Au 20 naturel, un vingt sur vingt se dessine à la main, au milieu de griffonnages et d’un avion de papier.'],
    ['Three exported copies of your sheets, or a sheet linked to a file, preserve your adventures on paper that no longer fears being forgotten.', 'On a natural 20, full marks are drawn by hand amid doodles and a paper aeroplane.'],
  ),
  phylactery: page(
    ['Six sauvegardes contre la mort réussies arrachent autant de secrets au royaume des âmes.', 'Au 20 naturel, un œil s’ouvre au cœur du dé et libère les esprits qu’il retenait.'],
    ['Six successful death saves wrest as many secrets from the realm of souls.', 'On a natural 20, an eye opens at the heart of the die and releases the spirits it held.'],
  ),
  opal: page(
    ['Dix jeux de dés découverts font converger leurs éclats dans une seule pierre irisée.', 'Au 20 naturel, l’opale s’ouvre comme un œil de lumière, sous des voiles aux couleurs changeantes.'],
    ['Ten discovered dice sets bring their gleams together in a single iridescent stone.', 'On a natural 20, the opal opens like an eye of light beneath veils of shifting colours.'],
  ),
};
