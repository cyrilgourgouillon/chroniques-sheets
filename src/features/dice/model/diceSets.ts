import type { TranslationKey } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';
import {
  closestGem, GEMS, RESIN, type Gem, type GemName, type Matter,
} from './gems';

const GOLD = ['#4a1c00', '#b45600', '#ffa310', '#ffcd38', '#fff8d6'];
const GOLD_EDGE = ['#b45600', '#ffb01c', '#fff0a4'];
const ASH = ['#070405', '#150b0b', '#2c1211'];
const PALE_ICE = ['#6fb0d6', '#a3d2ea', '#cfeaf6', '#edf9fd', '#ffffff'];
const IVORY = ['#8a683f', '#bd9f70', '#dfcba2', '#f0e5c9', '#fbf6e8'];
const STEEL = ['#4d5561', '#8a94a3', '#bcc5d1', '#e2e8ef', '#ffffff'];
const SILVER_INK = ['#ffffff', '#eaf2ff', '#aebfd6', '#ffffff'];
/** What holds the two halves of fate together. */
const THREAD = '#eab84a';
const PEARL = ['#efe6d3', '#fffdf7'];
const MILK = ['#c9cfe6', '#e9e6f4', '#fbf7fb', '#ffffff'];
const EVERY_FIRE = ['#ff3d8b', '#ff8440', '#f7dc4c', '#3fdc86', '#22c4f0', '#5f6bff', '#c758ff'];
const SCREEN = ['#010502', '#06300f', '#0c9a35', '#1dff62', '#e6ffec'];
const SCREEN_EDGE = ['#07602a', '#0c9a35', '#1dff62'];
/** A ball of a pool table: one plain colour, and its number in a white disc. */
const ball = (hue: number, [dark, plain, light]: readonly string[]): Gem => ({
  hue, ramp: [dark, plain, light], metal: ['#191512'], halo: '#fffdf6',
});
/** Each die has the colour of its own ball, the 8 being the black one. The gem is that of the theme which would double it. */
const BALLS: Partial<Record<number, { ball: Gem; double?: GemName }>> = {
  4: { ball: ball(275, ['#3d1a78', '#5a2ca0', '#7d4fc6']), double: 'amethyst' },
  6: { ball: ball(150, ['#04552f', '#0a7a45', '#2f9f69']), double: 'emerald' },
  8: { ball: ball(0, ['#08080a', '#16161a', '#34343c']) },
  10: { ball: ball(220, ['#0b2f94', '#1746c4', '#4270e6']), double: 'sapphire' },
  12: { ball: ball(46, ['#c98a00', '#f0b20a', '#ffd152']) },
};
const RED_BALL = ball(352, ['#8f1220', '#c81e30', '#e6505c']);
const MAROON_BALL = ball(350, ['#3f0c16', '#651a27', '#8d3644']);
const LEAD = ['#141218', '#26232c', '#4b4754'];
const PAPER = ['#d9d6cb', '#efece2', '#fbf9f2', '#ffffff'];
const PEN = ['#2b4a9e', '#1f3a86', '#1a3074'];
const OUTLINE = ['#2a1f2d', '#35282e', '#4a3a42'];

/** The darker tones of a gem, to write on a pale die. */
const inkOf = ({ ramp }: Gem) => [ramp[2], ramp[1], ramp[0], ramp[1]];
/** A colour with this share of white. */
const paled = (hex: string, share: number) => `#${[1, 3, 5].map((at) => {
  const channel = Number.parseInt(hex.slice(at, at + 2), 16);
  return Math.round(channel + (255 - channel) * share).toString(16).padStart(2, '0');
}).join('')}`;
/** The very colour of the gem, light enough for that ink to be read on it: a result may land on the most coloured side. */
const dyeOf = ({ ramp }: Gem) => [ramp[2], paled(ramp[2], 0.1), paled(ramp[2], 0.24), paled(ramp[2], 0.4), paled(ramp[2], 0.86)];
/** Another matter into which the gem has run, with its ink for the numerals: darker than the stain, since they are thin. */
const dyed = (theme: Gem, ramp: readonly string[]): Gem => ({
  hue: theme.hue, ramp, metal: [theme.ramp[1], theme.ramp[1], theme.ramp[0], theme.ramp[1]], stain: dyeOf(theme), halo: ramp[ramp.length - 1],
});

interface DiceSet {
  id: string;
  nameKey: TranslationKey;
  matter: Matter;
  /** Any die but the d20. */
  others: (sides: number, theme: GemName) => Gem;
  /** The d20 always carries the colour of the theme. */
  d20: (theme: Gem) => Gem;
}

/** Each die has its own gem, so a mixed roll reads at a glance. */
const GEM_OF_DIE: Partial<Record<number, GemName>> = {
  4: 'emerald', 6: 'sapphire', 8: 'amethyst', 10: 'amber', 12: 'lagoon',
};
/** The die that had the gem of the theme gets the ruby in exchange. */
const gemOf = (sides: number, theme: GemName) => {
  const own = GEM_OF_DIE[sides] ?? theme;
  return GEMS[own === theme && sides in GEM_OF_DIE ? 'ruby' : own];
};

/** The gem with the outline of a sprite. */
const inPixels = ({ hue, ramp }: Gem): Gem => ({
  hue, ramp, metal: ['#ffffff'], halo: OUTLINE[0], edge: OUTLINE,
});

/** The first one belongs to everybody. The others are found. */
export const DICE_SETS = [
  {
    id: 'gems',
    nameKey: 'gemDice',
    matter: RESIN,
    others: gemOf,
    d20: (theme) => theme,
  },
  {
    id: 'ember',
    nameKey: 'emberDice',
    matter: {
      grain: 'cracks', hand: 'forge', roughness: 0.62, metalness: 0, inkMetalness: 0.1, clearing: 2.4, gloss: 0.12, glow: 1.2, flakes: { count: 10, size: 0.7, color: '#ffb35c' },
    },
    others: () => ({ hue: 16, ramp: [...ASH, '#c8330f', '#ffb347'], metal: ['#fffbe0', '#ffe9a0', '#ffc247', '#fff3c4'] }),
    // The same cinders, with the fire of the theme.
    d20: ({ hue, ramp }) => ({ hue, ramp: [...ASH, ramp[2], ramp[4]], metal: ['#ffffff', '#ffffff', ramp[4], '#ffffff'] }),
  },
  {
    id: 'dragon',
    nameKey: 'dragonDice',
    matter: {
      grain: 'polished', numerals: 'fine', roughness: 0.14, metalness: 0.9, inkMetalness: 0.05, clearing: 0.35, gloss: 0.3, glow: 0.75, flakes: { count: 8, size: 0.8, color: '#fffbe0' },
    },
    others: () => ({
      hue: 44, ramp: GOLD, metal: ['#6a0c1c', '#430611', '#1f0207', '#430611'], halo: GOLD[4], edge: GOLD_EDGE,
    }),
    // The gems of the hoard have run into the gold.
    d20: (theme) => ({ ...dyed(theme, GOLD), edge: GOLD_EDGE }),
  },
  {
    id: 'obsidian',
    nameKey: 'obsidianDice',
    matter: {
      grain: 'glass', roughness: 0.07, metalness: 0.1, inkMetalness: 0.6, clearing: 1.6, gloss: 1, glow: 0.35, flakes: { count: 6, size: 0.7, color: '#d9ccff' },
    },
    others: () => ({
      hue: 268, ramp: ['#040307', '#0b0811', '#191223', '#4c3a70', '#a58fd6'], metal: SILVER_INK, edge: ['#1b1428', '#4c3a70', '#a58fd6'],
    }),
    d20: ({ hue, ramp }) => ({
      hue, ramp: ['#040307', '#0a0710', ramp[1], ramp[2], ramp[4]], metal: SILVER_INK, edge: [ramp[1], ramp[2], ramp[4]],
    }),
  },
  {
    id: 'bone',
    nameKey: 'boneDice',
    matter: {
      grain: 'rings', hand: 'knife', roughness: 0.52, metalness: 0, inkMetalness: 0, clearing: 0.45, gloss: 0.2, glow: 0.16, flakes: { count: 20, size: 0.7, color: '#a98a5e' },
    },
    others: () => ({
      hue: 40, ramp: IVORY, metal: ['#5a3a22', '#3a2314', '#1f120a', '#4a2e1a'], halo: IVORY[4],
    }),
    // The ink of the numerals has soaked into the bone.
    d20: (theme) => dyed(theme, IVORY),
  },
  {
    id: 'frost',
    nameKey: 'frostDice',
    matter: {
      grain: 'marble', roughness: 0.16, metalness: 0, inkMetalness: 0.1, clearing: 0.8, gloss: 1, glow: 0.34, flakes: { count: 34, size: 0.8, color: '#ffffff' },
    },
    others: () => ({ hue: 205, ramp: PALE_ICE, metal: ['#2a5b8c', '#1c4270', '#0e2748', '#24507e'] }),
    // Something of the theme is caught in the ice.
    d20: (theme) => ({ hue: theme.hue, ramp: [theme.ramp[2], theme.ramp[3], PALE_ICE[1], PALE_ICE[3], PALE_ICE[4]], metal: inkOf(theme) }),
  },
  {
    id: 'night',
    nameKey: 'nightDice',
    matter: {
      grain: 'marble', roughness: 0.2, metalness: 0, inkMetalness: 0.7, clearing: 1.4, gloss: 1, glow: 0.62, flakes: { count: 40, size: 1.7, color: '#ffffff' },
    },
    others: () => ({ hue: 232, ramp: ['#02041a', '#050a2a', '#0c1546', '#1d2a7c', '#5a62cc'], metal: ['#fffbe6', '#ffe9a8', '#e8c768', '#fff5cf'] }),
    // A nebula of the theme.
    d20: ({ hue, ramp }) => ({ hue, ramp: ['#02041a', '#060a2a', '#0e1440', ramp[1], ramp[2], ramp[4]], metal: ['#fffbe6', '#ffe9a8', '#e8c768', '#fff5cf'] }),
  },
  {
    id: 'steel',
    nameKey: 'steelDice',
    matter: {
      grain: 'brushed', hand: 'engraver', roughness: 0.34, metalness: 0.68, inkMetalness: 0.1, clearing: 0.45, gloss: 0.2, glow: 0.22, flakes: { count: 10, size: 1, color: '#ffffff' },
    },
    others: () => ({
      hue: 215, ramp: STEEL, metal: ['#2a2e35', '#16191e', '#07080a', '#22262c'], halo: STEEL[4],
    }),
    // Tempered: the fire has left the colour of the theme on it.
    d20: (theme) => dyed(theme, STEEL),
  },
  {
    id: 'fate',
    nameKey: 'fateDice',
    matter: {
      grain: 'halves', roughness: 0.2, metalness: 0, inkMetalness: 0.2, clearing: 1.7, gloss: 1, glow: 0.3, flakes: { count: 12, size: 0.8, color: THREAD },
    },
    others: () => ({
      hue: 45, ramp: ['#07060b', '#201b2b', THREAD, ...PEARL], metal: ['#fffdf5', '#fff1cf', '#e6c987', '#fff8e6'], metalOnPale: ['#3a3146', '#1d1726', '#0a070f', '#2a2233'], halo: PEARL[1],
    }),
    // One of the two halves is the theme.
    d20: (theme) => ({
      hue: theme.hue, ramp: [theme.ramp[1], theme.ramp[2], THREAD, ...PEARL], metal: ['#fffdf5', '#fff6de', '#f3dfae', '#fffaf0'], metalOnPale: inkOf(theme), halo: PEARL[1],
    }),
  },
  {
    id: 'code',
    nameKey: 'codeDice',
    matter: {
      grain: 'code', hand: 'terminal', roughness: 0.12, metalness: 0, inkMetalness: 0, clearing: 2.4, gloss: 1, glow: 1.25, flakes: { count: 0, size: 1 },
    },
    others: () => ({
      hue: 140, ramp: SCREEN, metal: ['#ffffff', '#d2ffdd', '#5dff8f', '#eafff0'], edge: SCREEN_EDGE,
    }),
    // The code of the theme takes over that of the die.
    d20: ({ hue, ramp }) => ({
      hue, ramp: SCREEN, metal: ['#ffffff', ramp[4], ramp[3], '#ffffff'], edge: SCREEN_EDGE, stain: [SCREEN[0], ramp[2], ramp[3], ramp[4], '#ffffff'],
    }),
  },
  {
    id: 'billiards',
    nameKey: 'billiardsDice',
    matter: {
      grain: 'ball', numerals: 'disc', roughness: 0.08, metalness: 0, inkMetalness: 0, clearing: 1, gloss: 1, glow: 0.3, flakes: { count: 0, size: 1 },
    },
    // Never two of the same in one hand: the red one takes the place of the ball that the d20 looks like.
    others: (sides, theme) => {
      const { ball: own, double } = BALLS[sides] ?? { ball: MAROON_BALL };
      return double === theme ? RED_BALL : own;
    },
    d20: ({ hue, ramp }) => ball(hue, [paled(ramp[2], 0), ramp[2], paled(ramp[2], 0.18)]),
  },
  {
    id: 'glass',
    nameKey: 'glassDice',
    matter: {
      grain: 'panes', roughness: 0.12, metalness: 0, inkMetalness: 0.2, clearing: 1.5, gloss: 1, glow: 0.85, flakes: { count: 0, size: 1 },
    },
    // Every gem in the same window.
    others: () => ({
      hue: 45, ramp: [LEAD[0], ...Object.values(GEMS).map(({ ramp }) => ramp[2])], stain: Object.values(GEMS).map(({ ramp }) => ramp[3]), metal: ['#ffffff', '#fff6da', '#ffe7a8', '#ffffff'], edge: LEAD,
    }),
    d20: ({ hue, ramp }) => ({
      hue, ramp: [LEAD[0], ramp[2], paled(ramp[1], 0.12), ramp[2]], stain: [ramp[3], ramp[4], ramp[2], paled(ramp[3], 0.35), ramp[3]], metal: ['#ffffff', '#fff6da', '#ffe7a8', '#ffffff'], edge: LEAD,
    }),
  },
  {
    id: 'pixels',
    nameKey: 'pixelsDice',
    matter: {
      grain: 'pixels', numerals: 'pixels', roughness: 1, metalness: 0, inkMetalness: 0, clearing: 1, gloss: 0.02, glow: 0.55, flakes: { count: 0, size: 1 },
    },
    others: (sides, theme) => inPixels(gemOf(sides, theme)),
    d20: (theme) => inPixels(theme),
  },
  {
    id: 'paper',
    nameKey: 'paperDice',
    matter: {
      grain: 'paper', hand: 'pen', roughness: 0.94, metalness: 0, inkMetalness: 0, clearing: 0, gloss: 0.02, glow: 0.34, flakes: { count: 0, size: 1 },
    },
    others: () => ({ hue: 222, ramp: PAPER, metal: PEN }),
    // The ink of the theme has run a little.
    d20: (theme) => ({
      hue: theme.hue, ramp: PAPER, metal: [theme.ramp[2], theme.ramp[1], theme.ramp[1]], stain: [paled(theme.ramp[2], 0.42), paled(theme.ramp[2], 0.6), paled(theme.ramp[2], 0.76), paled(theme.ramp[2], 0.9)],
    }),
  },
  {
    id: 'phylactery',
    nameKey: 'phylacteryDice',
    matter: {
      grain: 'soul', numerals: 'seal', hand: 'runes', roughness: 0.08, metalness: 0, inkMetalness: 0, clearing: 1.3, gloss: 1, glow: 1.05, flakes: { count: 14, size: 0.8, color: '#e9fff8' },
    },
    others: () => ({
      hue: 168, ramp: ['#030409', '#0a1624', '#0d4a55', '#27c9a4', '#dcfff3'], metal: ['#ffffff', '#e2fff6', '#8ff0d4', '#f2fffb'],
    }),
    // The soul that it holds has the colour of the theme.
    d20: ({ hue, ramp }) => ({
      hue, ramp: ['#030409', '#0c0d1a', ramp[1], ramp[3], paled(ramp[4], 0.5)], metal: ['#ffffff', paled(ramp[4], 0.55), ramp[4], '#ffffff'],
    }),
  },
  {
    id: 'opal',
    nameKey: 'opalDice',
    matter: {
      grain: 'opal', numerals: 'fine', roughness: 0.16, metalness: 0, inkMetalness: 0.2, clearing: 0.7, gloss: 1, glow: 0.34, iridescence: 1, flakes: { count: 30, size: 1.1, color: '#ffffff' },
    },
    others: () => ({
      hue: 300, ramp: MILK, stain: EVERY_FIRE, metal: ['#6a5a8c', '#443763', '#261c40', '#54467a'], halo: '#ffffff',
    }),
    // All its fires are those of the theme.
    d20: (theme) => ({
      hue: theme.hue, ramp: MILK, stain: [theme.ramp[1], theme.ramp[2], theme.ramp[3], theme.ramp[4], theme.ramp[3], theme.ramp[2]], metal: inkOf(theme), halo: '#ffffff',
    }),
  },
] as const satisfies readonly DiceSet[];

export type DiceSetId = (typeof DICE_SETS)[number]['id'];
export const DEFAULT_DICE_SET: DiceSetId = 'gems';
export const DICE_SET_FIELD = 'jeu_de_des';

export const diceSetNamed = (id: unknown): DiceSet => DICE_SETS.find((set) => set.id === id) ?? DICE_SETS[0];

/** The set of the character. A sheet that comes from elsewhere brings its own, found here or not. */
export const diceSetOf = (data: SheetData) => diceSetNamed(fieldText(data[DICE_SET_FIELD])).id as DiceSetId;

/** What a die of the set is made of, for a theme of this hue. */
export function gemOfDie(id: DiceSetId, sides: number, themeHue: number): Gem {
  const set = diceSetNamed(id);
  const theme = closestGem(themeHue);
  return sides === 20 ? set.d20(GEMS[theme]) : set.others(sides, theme);
}
