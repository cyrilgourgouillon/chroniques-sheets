import { nextLevel } from '@/features/character/model';
import { castsSpells } from '@/features/magic/model';
import type { Language, TranslationKey } from '@/shared/i18n';
import type { Preferences } from '@/shared/preferences';
import type { EditTarget } from '@/shared/sheet/editing';
import { sectionAnchor, type Chapter } from '@/shared/sheet/sections';
import type { SheetData } from '@/shared/sheet/types';
import type { IconName } from '@/shared/ui/common/Icon';

type Words = Readonly<Record<Language, string>>;
/** A mouse and a finger do not do everything the same way. */
type Hand = 'mouse' | 'touch';

interface Condition {
  on?: Hand;
  /** With some settings, it would be wrong. */
  when?: (preferences: Preferences) => boolean;
}

export interface TourPoint extends Words, Condition {}

export interface TourStep extends Condition {
  /** What is lit up: the first of these that is on the screen. Without any, the step is left out. */
  target: string;
  title: Words;
  /** What it is for, in a sentence. */
  text: Words;
  /** What is good to know about it. */
  points?: readonly TourPoint[];
  /** Where a phone has to be for the target to show. */
  chapter?: Chapter;
  /** The panel that has to be open: the target is in it. Nothing is changed. */
  panel?: EditTarget;
  /** What is told is only on the page during a fight: the card draws it. */
  sample?: 'turn';
}

export const TOUR_IDS = ['quick', 'checks', 'fight', 'magic', 'rest', 'level', 'fill'] as const;
export type TourId = (typeof TOUR_IDS)[number];

export interface Tour {
  titleKey: TranslationKey;
  icon: IconName;
  steps: readonly TourStep[];
  /** Some have nothing to show to some characters. */
  isFor?: (data: SheetData) => boolean;
}

const block = (id: Parameters<typeof sectionAnchor>[0]) => `#${sectionAnchor(id)}`;
const DICE = '.dock-in, .chapters-die';
const MENU = '#toolbar-actions, #toolbar-menu-toggle';
const asksWhenTapped = ({ askRollMode }: Preferences) => askRollMode;
const rollsWhenTapped = ({ askRollMode }: Preferences) => !askRollMode;
const hasKeys = ({ keyShortcuts }: Preferences) => keyShortcuts;
/** Without them, those to click are in the result. */
const hasDice = ({ animatedDice }: Preferences) => animatedDice;
const hasNoDice = ({ animatedDice }: Preferences) => !animatedDice;
const FORGOTTEN = { fr: 'Oublié ? Sous le résultat, « J’avais l’avantage » ajoute le second d20.', en: 'Forgot? Under the result, “I had advantage” adds the second d20.' };

export const TOURS: Readonly<Record<TourId, Tour>> = {
  quick: {
    titleKey: 'tourQuick',
    icon: 'tour',
    steps: [
      {
        target: '#sheet-band',
        chapter: 'combat',
        title: { fr: 'En un coup d’œil', en: 'At a glance' },
        text: { fr: 'Ce qu’on vous demande à la table reste en haut de la page.', en: 'What the table asks you for stays at the top of the page.' },
        points: [
          { fr: 'Le portrait, le nom et la CA se modifient d’un clic.', en: 'The portrait, the name, and the AC are edited with a click.' },
          { fr: 'L’hexagone lance l’initiative, l’étoile garde votre inspiration.', en: 'The hexagon rolls initiative, the star keeps your inspiration.' },
          { fr: 'Combat, repos court, repos long : les moments d’une partie.', en: 'Fight, short rest, long rest: the moments of a game.' },
        ],
      },
      {
        target: '.hp',
        chapter: 'combat',
        title: { fr: 'Points de vie', en: 'Hit points' },
        text: { fr: 'Écrivez un nombre, puis choisissez Dégâts, Soins ou Temporaires.', en: 'Type a number, then choose Damage, Heal, or Temporary.' },
        points: [
          { fr: '« + État » note une condition, une concentration ou un effet.', en: '“+ Condition” notes a condition, a concentration, or an effect.' },
          { fr: 'À 0 PV, les sauvegardes contre la mort apparaissent ici.', en: 'At 0 HP, death saves show up here.' },
        ],
      },
      {
        target: block('caracteristiques'),
        chapter: 'tests',
        title: { fr: 'Un hexagone se lance', en: 'A hexagon rolls' },
        text: { fr: 'Le grand fait le test, le petit la sauvegarde. Plein, il signale une sauvegarde maîtrisée.', en: 'The large one rolls the check, the small one the save. Filled, it marks a proficient save.' },
        points: [
          { on: 'mouse', fr: 'Clic droit : avantage ou désavantage.', en: 'Right-click: advantage or disadvantage.' },
          {
            on: 'touch', when: asksWhenTapped, fr: 'Au toucher, il demande : normal, avantage ou désavantage ?', en: 'When tapped, it asks: normal, advantage, or disadvantage?',
          },
          {
            on: 'touch', when: rollsWhenTapped, fr: 'L’avantage se choisit avant, avec les dés, ou après, sous le résultat.', en: 'Advantage is chosen before, with the dice, or after, under the result.',
          },
          { fr: 'Le nom de la caractéristique ouvre sa valeur.', en: 'The name of the ability opens its score.' },
        ],
      },
      {
        target: '#section-competences',
        chapter: 'tests',
        title: { fr: 'Les compétences', en: 'Skills' },
        text: { fr: 'Chaque bonus se lance, maîtrise comprise.', en: 'Every bonus rolls, proficiency included.' },
        points: [
          { fr: 'Un point signale une maîtrise, deux une expertise.', en: 'One dot marks a proficiency, two an expertise.' },
          { fr: '« Modifier », en bas, choisit celles que vous maîtrisez.', en: '“Edit”, at the bottom, picks those you master.' },
        ],
      },
      {
        target: block('armes'),
        chapter: 'combat',
        title: { fr: 'Un nom s’ouvre', en: 'A name opens' },
        text: { fr: 'Cliquez sur le nom d’une arme, d’une capacité ou d’un sort pour lire son texte, le modifier ou le ranger.', en: 'Click the name of a weapon, a feature, or a spell to read its text, edit it, or put it away.' },
        points: [
          { fr: '« Ajouter » et « Ordonner » sont en haut de chaque bloc.', en: '“Add” and “Reorder” are at the top of each block.' },
        ],
      },
      {
        target: `${block('sorts')} .level:has(.beads) > header, ${block('capacites')}`,
        title: { fr: 'Un rond se dépense', en: 'A bead is spent' },
        text: { fr: 'Plein, il est disponible. Vide, un clic le rend.', en: 'Full, it is available. Empty, a click gives it back.' },
        points: [
          { fr: 'Les repos rendent ce qui doit l’être.', en: 'Rests give back what they should.' },
        ],
      },
      {
        target: block('equipement'),
        chapter: 'sac',
        title: { fr: 'Le sac et la bourse', en: 'The bag and the purse' },
        text: { fr: 'Les objets se comptent avec − et +.', en: 'Items are counted with − and +.' },
        points: [
          { fr: 'Cliquez sur les pièces pour gagner, payer ou changer.', en: 'Click the coins to earn, pay, or exchange.' },
        ],
      },
      {
        target: DICE,
        title: { fr: 'Les dés, toujours là', en: 'Dice, always there' },
        text: { fr: 'Lancez un dé seul, ou ouvrez les jets libres, les favoris et l’historique.', en: 'Roll a single die, or open custom rolls, favorites, and history.' },
        points: [
          { on: 'mouse', fr: 'Avantage et désavantage, à gauche, servent au prochain d20.', en: 'Advantage and disadvantage, on the left, serve the next d20.' },
          {
            on: 'mouse', when: hasDice, fr: 'Un dé à relancer ? Cliquez dessus dès qu’il s’arrête.', en: 'A die to reroll? Click it as soon as it stops.',
          },
          {
            on: 'touch', when: hasDice, fr: 'Un dé à relancer ? Touchez-le dès qu’il s’arrête.', en: 'A die to reroll? Tap it as soon as it stops.',
          },
          { when: hasNoDice, fr: 'Un dé à relancer ? Cliquez dessus dans le résultat.', en: 'A die to reroll? Click it in the result.' },
        ],
      },
      {
        target: '.search',
        title: { fr: 'La recherche agit', en: 'The search acts' },
        text: { fr: 'Tapez ce que vous feriez à la table : elle trouve, et elle fait.', en: 'Type what you would do at the table: it finds things, and does them.' },
        points: [
          { fr: '« -12 » retire 12 PV, « +10 po » remplit la bourse.', en: '“-12” takes 12 HP, “+10 gp” fills the purse.' },
          { fr: '« athlétisme dd 15 » lance le test et dit s’il réussit.', en: '“athletics dc 15” rolls the check and tells whether it succeeds.' },
        ],
      },
      {
        target: MENU,
        title: { fr: 'Personnages, fichiers, réglages', en: 'Characters, files, settings' },
        text: { fr: 'La fiche vit sur cet appareil : exportez-la de temps en temps.', en: 'The sheet lives on this device: export it now and then.' },
        points: [
          { fr: 'L’historique annule n’importe quelle modification, et la rétablit.', en: 'The history undoes any change, and redoes it.' },
          { fr: 'Dans l’aide, d’autres guides montrent le combat, la magie, les repos.', en: 'In the help, other guides show fights, magic, and rests.' },
        ],
      },
    ],
  },

  checks: {
    titleKey: 'tourChecks',
    icon: 'die',
    steps: [
      {
        target: block('caracteristiques'),
        chapter: 'tests',
        title: { fr: '« Fais un test de Force »', en: '“Make a Strength check”' },
        text: { fr: 'Cliquez sur le grand hexagone de Force. Le bonus est déjà compté.', en: 'Click the large Strength hexagon. The bonus is already counted.' },
        points: [
          { fr: 'Une sauvegarde ? Le petit hexagone, juste à côté.', en: 'A saving throw? The small hexagon, right beside it.' },
        ],
      },
      {
        target: '#section-competences',
        chapter: 'tests',
        title: { fr: '« Perception, s’il te plaît »', en: '“Perception, please”' },
        text: { fr: 'Cliquez sur le bonus de la compétence. Les points montrent celles que vous maîtrisez.', en: 'Click the bonus of the skill. The dots show those you master.' },
      },
      {
        target: DICE,
        on: 'mouse',
        title: { fr: '« Avec avantage »', en: '“With advantage”' },
        text: { fr: 'Choisissez Avantage ou Désavantage ici : il sert au prochain d20, puis s’efface.', en: 'Choose Advantage or Disadvantage here: it serves the next d20, then goes away.' },
        points: [
          { fr: 'Un clic droit sur n’importe quel bonus fait la même chose.', en: 'A right-click on any bonus does the same.' },
          { when: hasKeys, fr: 'Au clavier : V pour l’avantage, X pour le désavantage.', en: 'On the keyboard: V for advantage, X for disadvantage.' },
          FORGOTTEN,
        ],
      },
      {
        target: block('caracteristiques'),
        chapter: 'tests',
        on: 'touch',
        when: asksWhenTapped,
        title: { fr: '« Avec avantage »', en: '“With advantage”' },
        text: { fr: 'Touchez un bonus : il propose normal, avantage ou désavantage avant de lancer.', en: 'Tap a bonus: it offers normal, advantage, or disadvantage before it rolls.' },
        points: [
          { fr: 'Deux touches au même endroit : un jet normal.', en: 'Two taps at the same place: a normal roll.' },
          FORGOTTEN,
        ],
      },
      {
        target: block('caracteristiques'),
        chapter: 'tests',
        on: 'touch',
        when: rollsWhenTapped,
        title: { fr: '« Avec avantage »', en: '“With advantage”' },
        text: { fr: 'Touchez le bonus, puis « J’avais l’avantage » sous le résultat : le second d20 s’ajoute.', en: 'Tap the bonus, then “I had advantage” under the result: the second d20 is added.' },
        points: [
          { fr: 'Ou choisissez-le d’abord avec les dés, en bas : il sert au prochain d20.', en: 'Or choose it first with the dice, at the bottom: it serves the next d20.' },
        ],
      },
      {
        target: DICE,
        title: { fr: '« Relance ton 1 »', en: '“Reroll your 1”' },
        text: { fr: 'Cliquez sur le dé arrêté, ou sur le même dans le résultat : il repart seul, les autres gardent leur valeur.', en: 'Click the die once it stops, or the same one in the result: it rolls again on its own, the others keep their value.' },
        points: [
          {
            on: 'mouse', when: hasDice, fr: 'Un halo blanc montre le dé visé, et le résultat attend tant que la souris est dessus.', en: 'A white halo shows the die you aim at, and the result waits while the mouse is on it.',
          },
          { fr: 'Ce qu’il montrait avant reste affiché, estompé. Le jet ne compte qu’une fois.', en: 'What it showed before stays there, faded. The roll only counts once.' },
          { fr: 'Pas pour une sauvegarde contre la mort : la fiche a déjà changé.', en: 'Not for a death save: the sheet has already changed.' },
        ],
      },
      {
        target: '.search',
        title: { fr: '« Difficulté 15 »', en: '“Difficulty 15”' },
        text: { fr: 'Tapez « athlétisme dd 15 » : le résultat dit si c’est réussi.', en: 'Type “athletics dc 15”: the result tells whether it succeeds.' },
        points: [
          { fr: '« athlétisme av » le lance avec avantage.', en: '“athletics adv” rolls it with advantage.' },
          { fr: '« encore » relance le dernier jet.', en: '“again” repeats the last roll.' },
        ],
      },
      {
        target: '.stats > div:has(.spark)',
        chapter: 'combat',
        title: { fr: 'L’inspiration', en: 'Inspiration' },
        text: { fr: 'Un clic la gagne, un autre la dépense.', en: 'One click earns it, another spends it.' },
        points: [
          { fr: 'Elle ne lance rien : choisissez aussi l’avantage de votre jet.', en: 'It rolls nothing: also choose advantage for your roll.' },
        ],
      },
    ],
  },

  fight: {
    titleKey: 'tourFight',
    icon: 'combat',
    steps: [
      {
        target: '.stats',
        chapter: 'combat',
        title: { fr: 'Le combat commence', en: 'The fight begins' },
        text: { fr: 'Lancez l’initiative avec son hexagone, puis cliquez sur « Combat » pour compter les tours.', en: 'Roll initiative with its hexagon, then click “Fight” to count the rounds.' },
        points: [
          {
            on: 'mouse', when: hasKeys, fr: 'Au clavier, T commence le combat, puis passe au tour suivant.', en: 'On the keyboard, T starts the fight, then goes to the next round.',
          },
        ],
      },
      {
        target: `.turn, ${DICE}`,
        sample: 'turn',
        title: { fr: 'Ce qu’il reste de votre tour', en: 'What is left of your turn' },
        text: { fr: 'Pendant le combat, cette barre se pose au-dessus des dés.', en: 'During the fight, this bar sits above the dice.' },
        points: [
          { fr: 'Attaquer ou lancer un sort dépense ce qu’il faut. Le reste se dépense d’un clic.', en: 'Attacking or casting a spell spends what it takes. The rest is spent with a click.' },
          { fr: '« Nouveau tour » rend tout, et fait avancer les durées.', en: '“New turn” gives it all back, and moves the durations on.' },
        ],
      },
      {
        target: `${block('armes')} .card, ${block('armes')}`,
        chapter: 'combat',
        title: { fr: 'Attaquer', en: 'Attack' },
        text: { fr: '« Lancer les deux » jette l’attaque et les dégâts ensemble.', en: '“Roll both” throws the attack and the damage together.' },
        points: [
          { fr: 'Sur un 20, les dés du critique vous sont proposés.', en: 'On a 20, the critical dice are offered to you.' },
          { fr: '« épée x3 » lance trois attaques, « épée ca 15 » dit si elle touche.', en: '“sword x3” rolls three attacks, “sword ac 15” tells whether it hits.' },
          { fr: 'Un 1 ou un 2 aux dégâts, et le droit de le relancer ? Cliquez sur le dé.', en: 'A 1 or a 2 for damage, and the right to reroll it? Click the die.' },
        ],
      },
      {
        target: '.hp-change',
        chapter: 'combat',
        title: { fr: 'Encaisser', en: 'Take damage' },
        text: { fr: 'Écrivez les dégâts, puis « Dégâts ». Les PV temporaires partent les premiers.', en: 'Type the damage, then “Damage”. Temporary hit points go first.' },
        points: [
          { fr: 'Résistance ? « -12/2 » dans la recherche en retire la moitié.', en: 'Resistance? “-12/2” in the search takes half of it.' },
          { fr: 'Si vous tenez un sort, la sauvegarde de concentration apparaît avec son DD.', en: 'If you hold a spell, the concentration save shows up with its DC.' },
        ],
      },
      {
        target: '.states',
        chapter: 'combat',
        title: { fr: 'États et effets', en: 'Conditions and effects' },
        text: { fr: '« + État » note ce qui pèse sur vous, ou ce qui vous aide.', en: '“+ Condition” notes what weighs on you, or what helps you.' },
        points: [
          { fr: 'Cliquez dessus pour relire ce qu’il fait, ou l’enlever.', en: 'Click it to read again what it does, or to remove it.' },
          { fr: '« Compter les tours » : il prendra fin de lui-même.', en: '“Count the rounds”: it will end on its own.' },
        ],
      },
      {
        target: '.hp-gauge',
        chapter: 'combat',
        title: { fr: 'À terre', en: 'Down' },
        text: { fr: 'À 0 PV, les sauvegardes contre la mort s’affichent ici. Un clic lance le dé et coche la bonne case.', en: 'At 0 HP, death saves show up here. A click rolls the die and checks the right box.' },
        points: [
          { fr: 'Un 20 vous relève avec 1 PV, un 1 compte pour deux échecs.', en: 'A 20 brings you back with 1 HP, a 1 counts as two failures.' },
          { fr: 'Le moindre soin vous relève et efface les cases.', en: 'Any healing brings you back and clears the boxes.' },
        ],
      },
      {
        target: '.rests',
        chapter: 'combat',
        title: { fr: 'C’est fini', en: 'It is over' },
        text: { fr: 'Cliquez de nouveau sur « Combat » pour arrêter le compte. Un repos l’arrête aussi.', en: 'Click “Fight” again to stop counting. A rest stops it as well.' },
        points: [
          { fr: 'Le bilan de séance, en haut, raconte la partie en une image.', en: 'The session recap, at the top, tells the game in one picture.' },
        ],
      },
    ],
  },

  magic: {
    titleKey: 'tourMagic',
    icon: 'sorts',
    isFor: castsSpells,
    steps: [
      {
        target: `${block('sorts')} .block-aside, ${block('sorts')}`,
        chapter: 'magie',
        title: { fr: 'Vos deux nombres', en: 'Your two numbers' },
        text: { fr: 'Le DD que vos cibles doivent battre, et votre bonus d’attaque avec un sort.', en: 'The DC that your targets have to beat, and your spell attack bonus.' },
        points: [
          { fr: 'Cliquez sur le DD pour choisir la caractéristique d’incantation.', en: 'Click the DC to choose the spellcasting ability.' },
        ],
      },
      {
        target: `${block('sorts')} .level:has(.beads) > header`,
        chapter: 'magie',
        title: { fr: 'Les emplacements', en: 'Spell slots' },
        text: { fr: 'Un rond par emplacement. Plein, il reste à dépenser.', en: 'One bead per slot. Full, it is still to be spent.' },
        points: [
          { fr: 'Le nom du niveau règle combien vous en avez.', en: 'The name of the level sets how many you have.' },
        ],
      },
      {
        target: `${block('sorts')} .card:has(.act--spend)`,
        chapter: 'magie',
        title: { fr: 'Lancer le sort', en: 'Cast the spell' },
        text: { fr: '« Dépenser » prend un emplacement de son niveau, ou le premier libre au-dessus.', en: '“Spend” takes a slot of its level, or the first one left above.' },
        points: [
          { fr: 'Ses dés, s’il en a, se lancent à côté.', en: 'Its dice, if it has any, roll beside it.' },
          { fr: 'Son nom ouvre le texte, la portée et le temps d’incantation.', en: 'Its name opens the text, the range, and the casting time.' },
        ],
      },
      {
        target: '.states',
        chapter: 'combat',
        title: { fr: 'La concentration', en: 'Concentration' },
        text: { fr: 'Le sort que vous tenez s’affiche ici. En lancer un autre le remplace.', en: 'The spell that you hold shows up here. Casting another one replaces it.' },
        points: [
          { fr: 'Des dégâts ? La sauvegarde à faire apparaît, avec son DD.', en: 'Damage taken? The save to make shows up, with its DC.' },
        ],
      },
      {
        target: `${block('sorts')} .level:not(:has(.beads))`,
        chapter: 'magie',
        title: { fr: 'Les sorts mineurs', en: 'Cantrips' },
        text: { fr: 'Ils ne coûtent rien : lancez leurs dés autant que vous voulez.', en: 'They cost nothing: roll their dice as often as you like.' },
      },
    ],
  },

  rest: {
    titleKey: 'tourRest',
    icon: 'longRest',
    steps: [
      {
        target: '.rests button:nth-of-type(2)',
        chapter: 'combat',
        title: { fr: 'Le repos court', en: 'The short rest' },
        text: { fr: 'Une heure de pause : lancez des dés de vie pour reprendre des PV.', en: 'An hour’s break: roll hit dice to get hit points back.' },
        points: [
          { fr: 'Le panneau montre ce que le repos rend avant que vous le terminiez.', en: 'The panel shows what the rest gives back before you finish it.' },
        ],
      },
      {
        target: '.rests button:nth-of-type(3)',
        chapter: 'combat',
        title: { fr: 'Le repos long', en: 'The long rest' },
        text: { fr: 'Une nuit : les PV, les dés de vie et les emplacements reviennent tous.', en: 'A night: hit points, hit dice, and spell slots all come back.' },
        points: [
          { fr: 'Un niveau d’épuisement s’en va, les PV temporaires aussi.', en: 'One level of exhaustion goes away, and so do temporary hit points.' },
        ],
      },
      {
        target: block('capacites'),
        chapter: 'combat',
        title: { fr: 'Ce qui revient, et quand', en: 'What comes back, and when' },
        text: { fr: 'Chaque capacité limitée dit quel repos la rend.', en: 'Each limited feature tells which rest gives it back.' },
        points: [
          { fr: 'Pour le régler : son nom, puis « Modifier ».', en: 'To set it: its name, then “Edit”.' },
        ],
      },
      {
        target: '#btn-undo',
        title: { fr: 'Un repos de trop ?', en: 'One rest too many?' },
        text: { fr: 'Annuler défait la dernière modification, un repos entier compris.', en: 'Undo takes back the last change, a whole rest included.' },
        points: [
          { fr: 'Un doute ? « Rétablir » apparaît juste à côté, jusqu’au prochain changement.', en: 'In doubt? “Redo” shows up right beside it, until the next change.' },
        ],
      },
    ],
  },

  level: {
    titleKey: 'tourLevel',
    icon: 'star',
    isFor: (data) => nextLevel(data) !== null,
    steps: [
      {
        target: '.who',
        chapter: 'combat',
        title: { fr: 'Quand vient le moment', en: 'When the time comes' },
        text: { fr: 'Avec assez de PX, « Niveau atteint » s’affiche sous votre nom.', en: 'With enough XP, “Level reached” shows up under your name.' },
        points: [
          { fr: '« +300 px » dans la recherche les ajoute.', en: '“+300 xp” in the search adds them.' },
          { fr: 'Pas de PX à votre table ? Cliquez sur votre nom.', en: 'No XP at your table? Click your name.' },
        ],
      },
      {
        target: '.drawer [data-leads-to="levelUp"]',
        panel: { kind: 'identity' },
        title: { fr: 'Le niveau suivant', en: 'The next level' },
        text: { fr: 'Ce bouton est toujours là, avec ou sans PX.', en: 'This button is always there, with or without XP.' },
      },
      {
        target: '.drawer',
        panel: { kind: 'levelUp' },
        title: { fr: 'Rien n’est joué', en: 'Nothing is done yet' },
        text: { fr: 'Prenez la moyenne ou lancez vos PV. Le panneau montre tout ce que le niveau change avant que vous l’acceptiez.', en: 'Take the average or roll your hit points. The panel shows all that the level changes before you accept it.' },
        points: [
          { fr: 'Il vous mène ensuite à ce qu’il reste à choisir : sous-classe, caractéristique, capacités, sorts.', en: 'It then leads you to what is left to choose: subclass, ability, features, spells.' },
        ],
      },
    ],
  },

  fill: {
    titleKey: 'tourFill',
    icon: 'character',
    steps: [
      {
        target: '.drawer',
        panel: { kind: 'identity' },
        title: { fr: 'Commencez par votre nom', en: 'Start with your name' },
        text: { fr: 'La classe, le niveau et l’espèce se remplissent ici. La fiche suit ce que vous tapez, rien n’est à enregistrer.', en: 'Class, level, and species are filled in here. The sheet follows what you type, there is nothing to save.' },
        points: [
          { fr: 'En bas, des raccourcis mènent aux PV, à la défense et au portrait.', en: 'At the bottom, shortcuts lead to hit points, defense, and the portrait.' },
        ],
      },
      {
        target: block('caracteristiques'),
        chapter: 'tests',
        title: { fr: 'Puis les caractéristiques', en: 'Then the abilities' },
        text: { fr: 'Cliquez sur un nom pour écrire sa valeur. Les bonus, les sauvegardes et l’initiative se calculent tout seuls.', en: 'Click a name to type its score. Bonuses, saves, and initiative work themselves out.' },
        points: [
          { fr: 'L’initiative, la maîtrise et le DD des sorts peuvent aussi s’écrire à la main.', en: 'Initiative, proficiency, and the spell save DC can also be typed by hand.' },
        ],
      },
      {
        target: `${block('armes')} .block-tools, ${block('armes')}`,
        chapter: 'combat',
        title: { fr: 'Ajoutez ce que vous avez', en: 'Add what you have' },
        text: { fr: 'Armes, capacités, sorts, objets : chaque bloc a son bouton « Ajouter ».', en: 'Weapons, features, spells, items: each block has its “Add” button.' },
        points: [
          { fr: 'Plus vite encore : « + sort boule de feu » dans la recherche.', en: 'Even faster: “+ spell fireball” in the search.' },
        ],
      },
      {
        target: block('header'),
        chapter: 'histoire',
        title: { fr: 'Racontez-le', en: 'Tell their story' },
        text: { fr: 'Personnalité, idéal, lien, défaut : de quoi vous en souvenir d’une séance à l’autre.', en: 'Personality, ideal, bond, flaw: enough to remember them from one session to the next.' },
        points: [
          { fr: '« Compagnons », dessous, réunit les portraits de vos amis autour d’une table.', en: '“Party”, below, gathers the portraits of your friends around a table.' },
        ],
      },
      {
        target: MENU,
        title: { fr: 'Vous avez déjà une fiche ?', en: 'You already have a sheet?' },
        text: { fr: 'Le menu Fichier importe un JSON, et en exporte un pour vos sauvegardes.', en: 'The File menu imports a JSON, and exports one for your backups.' },
        points: [
          { fr: 'Dans les paramètres, choisissez un thème et la place des blocs.', en: 'In the settings, choose a theme and the place of each block.' },
        ],
      },
    ],
  },
};

/** The guides that have something to show to this character, the tour of the whole page first. */
export const toursFor = (data: SheetData) => TOUR_IDS.filter((id) => TOURS[id].isFor?.(data) ?? true);

/** The steps that a hand can follow, with these settings. */
export function stepsFor(id: TourId, hand: Hand, preferences: Preferences): TourStep[] {
  const isTrue = ({ on, when }: Condition) => (!on || on === hand) && (!when || when(preferences));
  return TOURS[id].steps.filter(isTrue).map((step) => ({ ...step, points: step.points?.filter(isTrue) }));
}
