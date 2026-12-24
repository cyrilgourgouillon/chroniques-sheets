import { DICE_SETS } from '@/features/dice/model/diceSets';
import { collection } from '@/shared/i18n/messages/collection';
import { settings } from '@/shared/i18n/messages/settings';
import type { DieColor } from './choice';

/** Obsidian keeps its language here, and nothing at all for English. */
export const language = () => (localStorage.getItem('language') === 'fr' ? 'fr' : 'en');

const WORDS = {
  set: { fr: 'Dés', en: 'Dice' },
  color: { fr: 'Couleur', en: 'Colour' },
  sets: { fr: 'Jeu de dés', en: 'Dice set' },
  random: { fr: 'Au hasard', en: 'At random' },
  randomHint: { fr: 'Un jeu différent à chaque lancer.', en: 'A different set for each throw.' },
  colors: { fr: 'Couleur', en: 'Colour' },
  colorsHint: {
    fr: 'C’est celle du d20. Un jeu qui n’a qu’une couleur, comme Braise ou Phylactère, la prend en entier, avec ses effets. Avec les Gemmes, les Pixels et le Billard, un autre dé change aussi, pour ne pas en avoir deux de la même couleur. Avec Éclipse, rien ne change : le d20 est toujours le soleil.',
    en: 'It is that of the d20. A set with a single colour, such as Ember or Phylactery, takes it as a whole, effects included. With the Gems, the Pixels and the Billiards, another die changes too, so that no two have the same colour. With Eclipse, nothing changes: the d20 is always the sun.',
  },
  effects: { fr: 'Effets des 20 et des 1 naturels', en: 'Effects of natural 20s and 1s' },
  effectsHint: {
    fr: 'Chaque jeu de dés fête le 20 à sa façon, et rate son 1 à sa façon aussi. Seulement pour un d20 lancé seul, ou avec avantage ou désavantage.',
    en: 'Each dice set celebrates a 20 in its own way, and misses its 1 in its own way too. Only for a d20 thrown alone, or with advantage or disadvantage.',
  },
  intro: {
    fr: 'Ces dés remplacent ceux que Dice Roller montre à l’écran. Leur taille et le temps qu’ils restent se règlent dans Dice Roller, sous « Graphical Dice ».',
    en: 'These dice replace those that Dice Roller shows on the screen. Their size and how long they stay are set in Dice Roller, under “Graphical Dice”.',
  },
  missing: { fr: 'Dice Roller n’est pas activé : vous pouvez choisir vos dés, mais rien ne les lancera.', en: 'Dice Roller is not enabled: you can choose your dice, but nothing will throw them.' },
  changed: { fr: 'Dice Roller a changé : il garde ses propres dés en attendant une mise à jour de « Chroniques : dés 3D ».', en: 'Dice Roller has changed: it keeps its own dice until “Chroniques : dés 3D” is updated.' },
  throwAll: { fr: 'Lancer les dés', en: 'Throw the dice' },
  throwTwenty: { fr: 'Voir un 20 naturel', en: 'See a natural 20' },
  throwBoth: { fr: 'Voir un 1 et un 20 ensemble', en: 'See a 1 and a 20 together' },
  throwOne: { fr: 'Voir un 1 naturel', en: 'See a natural 1' },
} as const;

const { ruby, amber, emerald, lagoon, sapphire, amethyst } = settings;
const COLOR_NAMES: Record<DieColor, { fr: string; en: string }> = {
  accent: { fr: 'Celle d’Obsidian', en: 'That of Obsidian' },
  own: { fr: 'Celle du jeu de dés', en: 'That of the dice set' },
  ruby,
  amber,
  emerald,
  lagoon,
  sapphire,
  amethyst,
};

export const say = (word: keyof typeof WORDS) => WORDS[word][language()];
export const nameOfColor = (color: DieColor) => COLOR_NAMES[color][language()];
export const nameOfSet = (index: number) => collection[DICE_SETS[index].nameKey as keyof typeof collection][language()];
