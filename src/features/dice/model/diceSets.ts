import type { TranslationKey } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';
import {
  closestGem, GEM_NAMES, GEMS, RESIN, type Gem, type GemName, type Matter,
} from './gems';
import { recolored, tintTowards } from './tint';

const GOLD = ['#4a1f00', '#b06200', '#fdb022', '#ffd84e', '#fffbe0'];
const GOLD_EDGE = ['#b45600', '#ffb01c', '#fff0a4'];
const ASH = ['#070405', '#150b0b', '#2c1211'];
/** What lies under the water line of an iceberg. */
const BLUE_ICE = ['#045cd0', '#0f86f4', '#2ea8ff', '#66ccff', '#bdeeff'];
/** Mother-of-pearl: white, with something of a cold morning in its shade. */
const NACRE = ['#a9a3b4', '#cfcad6', '#e9e6ec', '#f7f5f6', '#ffffff'];
const LUSTRE = ['#ffd3e4', '#fff0dc', '#d2f5e6', '#cfe4ff', '#e6d5ff', '#ffd3e4'];
/** What the jewellers of the Nile set in gold: turquoise, lapis and carnelian. */
const INLAYS = ['#1c98a0', '#2148ac', '#b8401f'];
const GOLD_BEVEL = ['#8a5a1a', '#dba93f', '#f8e2a0'];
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
  // The one that plays the opening shot, when it does not have the colour of the theme.
  20: { ball: ball(45, ['#cbbf9f', '#efe7d2', '#fffaf0']) },
};
const RED_BALL = ball(352, ['#8f1220', '#c81e30', '#e6505c']);
const MAROON_BALL = ball(350, ['#3f0c16', '#651a27', '#8d3644']);
const LEAD = ['#141218', '#26232c', '#4b4754'];
const PAPER = ['#d9d6cb', '#efece2', '#fbf9f2', '#ffffff'];
const PEN = ['#2b4a9e', '#1f3a86', '#1a3074'];
const OUTLINE = ['#2a1f2d', '#35282e', '#4a3a42'];

/** The darker tones of a gem, to write on a pale die. */
const inkOf = ({ ramp }: Gem) => [ramp[2], ramp[1], ramp[0], ramp[1]];
/** A colour with this share of another. */
const blended = (hex: string, other: string, share: number) => `#${[1, 3, 5].map((at) => {
  const [own, its] = [hex, other].map((color) => Number.parseInt(color.slice(at, at + 2), 16));
  return Math.round(own + (its - own) * share).toString(16).padStart(2, '0');
}).join('')}`;
const paled = (hex: string, share: number) => blended(hex, '#ffffff', share);
const deepened = (hex: string, share: number) => blended(hex, '#0a0610', share);
/** The very colour of the gem, light enough for that ink to be read on it: a result may land on the most coloured side. */
const dyeOf = ({ ramp }: Gem) => [ramp[2], paled(ramp[2], 0.1), paled(ramp[2], 0.24), paled(ramp[2], 0.4), paled(ramp[2], 0.86)];
/** Another matter into which the gem has run, with its ink for the numerals: darker than the stain, since they are thin. */
const dyed = (theme: Gem, ramp: readonly string[]): Gem => ({
  hue: theme.hue, ramp, metal: [theme.ramp[1], theme.ramp[1], theme.ramp[0], theme.ramp[1]], stain: dyeOf(theme), halo: ramp[ramp.length - 1],
});

const [CODE_HUE, SOUL_HUE] = [[140, 45], [348, 40]] as const;
const CODE: Gem = {
  hue: 140, ramp: SCREEN, metal: ['#ffffff', '#d2ffdd', '#5dff8f', '#eafff0'], edge: SCREEN_EDGE,
};
const SOUL: Gem = { hue: 348, ramp: ['#070305', '#210812', '#6a0a24', '#ee2248', '#ffe0e4'], metal: ['#ffffff', '#ffe6ea', '#ff9db0', '#fff2f4'] };
/** The very same matter, of another hue: as its scenes are. */
const turned = (own: Gem, ownHue: readonly [hue: number, reach: number]) => ({ hue, ramp }: Gem): Gem => {
  const tint = tintTowards(ramp[2], ownHue);
  const [toned, metal, edge] = [own.ramp, own.metal, own.edge].map((colors) => colors?.map((color) => recolored(color, tint)));
  return {
    hue, ramp: toned ?? [], metal: metal ?? [], edge,
  };
};

interface DiceSet {
  id: string;
  nameKey: TranslationKey;
  /** What else the search answers to: its name on a keyboard without ligatures, and those that it had before. */
  alsoCalled?: string;
  matter: Matter;
  /** Any die but the d20, and the d20 too when it is not to have the colour of the theme. */
  others: (sides: number, theme: GemName) => Gem;
  /** The d20 carries the colour of the theme, unless it is the sun. */
  d20: (theme: Gem) => Gem;
  /** A set of a single colour, which the player may change for all of its dice at once: its hue in degrees, and how far from it a colour of its scenes is still its own. */
  ownHue?: readonly [hue: number, reach: number];
  /** Its other dice in the colour of a gem, when they are not quite as its d20. */
  inGem?: (gem: Gem) => Gem;
  /** It is the same one whatever the theme, and whatever the player prefers. */
  hasOwnD20?: boolean;
  /** The second d20 of an advantage, when it is not twice the same. */
  second?: Gem;
  /** A discarded die, when it does not simply turn to smoke. */
  dropped?: Gem;
  /** What it was like on its first day, for a set that has seen better ones. */
  renewed?: (gem: Gem) => readonly [Gem, Matter];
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

const CELADON = ['#2f5a55', '#5f9588', '#94c2b1', '#c4e1d2', '#f0faf3'];
/** What mends a broken die: its shadow, the gold, and the light on it. */
const MENDING = ['#6b3d06', '#eb9a12', '#ffd04c', '#fffbe0'];

const JELLY = ['#1f6a10', '#4aa81c', '#86d934', '#bdf268', '#f0ffc4'];
const JELLY_EDGE = ['#5cb524', '#a2e84a', '#e6ffae'];

/** A jelly of the colour of a gem. */
const flavoured = ({ hue, ramp }: Gem): Gem => ({
  hue, ramp: [ramp[1], ramp[2], ramp[2], paled(ramp[2], 0.04), paled(ramp[2], 0.16)], metal: [ramp[1], ramp[0], ramp[0], ramp[0]], halo: paled(ramp[4], 0.6), edge: [ramp[2], paled(ramp[2], 0.3), paled(ramp[2], 0.62)], cast: [ramp[2]],
});

/** What the monks ground into powder, from its thickest coat to its thinnest. */
const PIGMENTS = {
  purple: ['#2c0d20', '#471732', '#63234a', '#7f3a63', '#a2648a'],
  verdigris: ['#12302f', '#1f4c49', '#33706b', '#55928a', '#8fbab0'],
  madder: ['#3d1210', '#6a211b', '#963a2f', '#b45c4c', '#d19484'],
  indigo: ['#111c31', '#1d304f', '#2f4a72', '#4f6c93', '#8aa1bd'],
  sap: ['#20280c', '#384416', '#566626', '#77874a', '#a6b178'],
  folium: ['#33182f', '#57304f', '#7d4d73', '#9f7395', '#c5a5bd'],
} as const;
type Pigment = keyof typeof PIGMENTS;
/** That of its letters, and that of every other side. */
const PAINTED: Partial<Record<number, readonly [Pigment, Pigment]>> = {
  4: ['folium', 'indigo'], 6: ['sap', 'purple'], 8: ['indigo', 'folium'], 10: ['madder', 'indigo'], 12: ['verdigris', 'madder'], 20: ['purple', 'verdigris'],
};
const GOLD_LEAF = ['#fff9e0', '#ffdf8c', '#dea23c', '#fff0b8'];
const LEAF_EDGE = ['#7a5320', '#c99a45', '#f6e0a2'];
/** Calfskin, before anything is painted on it. */
const VELLUM = ['#cfb483', '#e2cd9f', '#efdfb9', '#f7ebcf', '#fdf6e4'];
const illuminated = (hue: number, ramp: readonly string[], stain: readonly string[]): Gem => ({
  hue, ramp, stain, metal: GOLD_LEAF, halo: '#22100a', edge: LEAF_EDGE,
});

const MOONSTONE = ['#04050b', '#121625', '#2b3147', '#969db3', '#e9ebf2'];
const [BY_NIGHT, BY_DAY] = [['#ffffff', '#e8ecfa', '#aab3cc', '#f4f6ff'], ['#2a2f42', '#171b2a', '#090b14', '#1d2233']];
/** The full one, as it is on the evening when it hides nothing. */
const MOON: Gem = {
  hue: 225, ramp: MOONSTONE, phase: 1, skin: 'moon', metal: BY_NIGHT, metalOnPale: BY_DAY, halo: '#e9ebf2', corona: { color: '#8fa0d8', size: 3.7, strength: 0.34 },
};
const WHITE_INK = ['#ffffff', '#fffaf0', '#f3e8d8', '#ffffff'];
/** What goes round the sun, for the dice that are neither the sun nor the moon: each has a colour that no other has. */
const PLANETS: Partial<Record<number, Gem>> = {
  // Mars, and its plains of rust.
  4: {
    hue: 6, ramp: ['#4e0a0c', '#8c1214', '#cf1f1c', '#f03a2a', '#ff8a6a', '#a81818'], inside: 'gas', weather: [1.6, 0.8, 2.1, 0], metal: WHITE_INK, halo: '#38060a', corona: { color: '#ff4a3a', size: 3.7, strength: 0.4 },
  },
  // Neptune, and its winds.
  6: {
    hue: 222, ramp: ['#0a1c86', '#1236c4', '#1c58f2', '#3f8dff', '#b4e0ff', '#1746d8'], inside: 'gas', weather: [6.5, 0.34, 0.5, 0], metal: WHITE_INK, halo: '#050f4a', corona: { color: '#4a7cff', size: 3.7, strength: 0.46 },
  },
  // The Earth, on the side of the forests.
  8: {
    hue: 140, ramp: ['#04506e', '#14a3b0', '#1f9a34', '#b7c44a', '#ffffff'], inside: 'ocean', metal: WHITE_INK, halo: '#032c22', corona: { color: '#58e08a', size: 3.7, strength: 0.4 },
  },
  // Jupiter, and the storm that nobody has seen the beginning of.
  10: {
    hue: 30, ramp: ['#6e3a1a', '#a9683a', '#d8a573', '#f2dcb8', '#fffaf0', '#c08a58'], inside: 'gas', weather: [12.5, 0.42, 0.18, 1], metal: WHITE_INK, halo: '#3a1a08', corona: { color: '#ffd2a0', size: 3.7, strength: 0.36 },
  },
};
/** It shines by itself, whatever the colours of the page. */
const SUN: Gem = {
  hue: 42, ramp: ['#d8430a', '#ff8a14', '#ffc93c', '#fff3c4', '#fffbe8'], inside: 'star', metal: ['#6a2a04', '#431702', '#270b00', '#541f03'], halo: '#fff3c0', corona: { color: '#ffa838', size: 6, strength: 0.9 },
};

/** What the sky is made of, seen from here: it takes no light, and it has no sides. */
const HEAVEN: Matter = {
  grain: 'sky', roughness: 0.94, metalness: 0, inkMetalness: 0, clearing: 0.85, gloss: 0.02, glow: 0.62, specular: 0.12, isSeamless: true, flakes: { count: 0, size: 1 },
};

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
    ownHue: [22, 50],
    matter: {
      grain: 'cracks', hand: 'forge', roughness: 0.62, metalness: 0, inkMetalness: 0.1, clearing: 2.4, gloss: 0.12, glow: 1.2, inside: 'lava', flakes: { count: 0, size: 1 },
    },
    others: () => ({
      hue: 16, ramp: [...ASH, '#c8330f', '#ffb347'], metal: ['#fffbe0', '#ffe9a0', '#ffc247', '#fff3c4'], stain: ['#d02a05', '#ff7a14', '#ffe9a8'],
    }),
    // The same cinders, with the fire of the theme.
    d20: ({ hue, ramp }) => ({
      hue, ramp: [...ASH, ramp[2], ramp[4]], metal: ['#ffffff', '#ffffff', ramp[4], '#ffffff'], stain: [ramp[2], ramp[3], paled(ramp[4], 0.45)],
    }),
  },
  {
    id: 'dragon',
    nameKey: 'dragonDice',
    matter: {
      grain: 'polished', numerals: 'fine', roughness: 0.1, metalness: 0.92, inkMetalness: 0.05, clearing: 0.4, gloss: 0.8, glow: 0.7, inside: 'gilt', flakes: { count: 8, size: 0.8, color: '#fffbe0' },
    },
    others: () => ({
      hue: 44, ramp: GOLD, metal: ['#6a0c1c', '#430611', '#1f0207', '#430611'], halo: GOLD[4], edge: GOLD_EDGE,
    }),
    // The gems of the hoard have only left a gleam in its hollows. Its numerals are cut in them.
    d20: (theme) => ({ ...dyed(theme, GOLD), dye: 0.26, edge: GOLD_EDGE }),
  },
  {
    id: 'obsidian',
    nameKey: 'obsidianDice',
    ownHue: [262, 55],
    matter: {
      grain: 'glass', roughness: 0.07, metalness: 0.1, inkMetalness: 0.6, clearing: 1.6, gloss: 1, glow: 0.35, hasSoftEdges: true, flakes: { count: 6, size: 0.7, color: '#d9ccff' },
    },
    others: () => ({
      hue: 268, ramp: ['#040307', '#0b0811', '#191223', '#4c3a70', '#a58fd6'], metal: SILVER_INK, edge: ['#0c0912', '#1c1529', '#3b2d57'],
    }),
    d20: ({ hue, ramp }) => ({
      hue, ramp: ['#040307', '#0a0710', ramp[1], ramp[2], ramp[4]], metal: SILVER_INK, edge: ['#0a0710', ramp[0], ramp[1]],
    }),
  },
  {
    id: 'bone',
    nameKey: 'boneDice',
    alsoCalled: 'oeil d\'horus os ancien ancient bone',
    matter: {
      grain: 'carved', hand: 'knife', roughness: 0.3, metalness: 0, inkMetalness: 0, clearing: 0.5, gloss: 0.8, glow: 0.26, iridescence: 0.8, relief: 0.8, flakes: { count: 0, size: 1 },
    },
    others: () => ({
      hue: 40, ramp: NACRE, lustre: LUSTRE, stain: INLAYS, metal: ['#23428f', '#162c6c', '#0a1740', '#1d3880'], halo: NACRE[4], edge: GOLD_BEVEL,
    }),
    // The same pearl, with the stones of the theme.
    d20: (theme) => ({
      hue: theme.hue, ramp: NACRE, lustre: LUSTRE, stain: [theme.ramp[2], theme.ramp[1], paled(theme.ramp[2], 0.3)], metal: [theme.ramp[1], theme.ramp[1], theme.ramp[0], theme.ramp[1]], halo: NACRE[4], edge: GOLD_BEVEL,
    }),
  },
  {
    id: 'frost',
    nameKey: 'frostDice',
    matter: {
      grain: 'marble', roughness: 0.09, metalness: 0, inkMetalness: 0.1, clearing: 0.9, gloss: 1, glow: 0.46, clarity: 0.36, inside: 'ice', isSeamless: true, flakes: { count: 0, size: 1 },
    },
    others: () => ({
      hue: 205, ramp: BLUE_ICE, metal: ['#2a5b8c', '#1c4270', '#0e2748', '#24507e'], halo: '#ffffff', cast: ['#4fbcff'],
    }),
    // The same ice. The theme is only what is written on it.
    d20: (theme) => ({
      hue: theme.hue, ramp: BLUE_ICE, metal: inkOf(theme), halo: '#ffffff', cast: ['#4fbcff'],
    }),
  },
  {
    id: 'night',
    nameKey: 'nightDice',
    matter: {
      grain: 'marble', roughness: 0.2, metalness: 0, inkMetalness: 0.7, clearing: 1.1, gloss: 1, glow: 0.62, inside: 'space', isSeamless: true, flakes: { count: 0, size: 1 },
    },
    others: () => ({
      hue: 232, ramp: ['#02041a', '#050a2a', '#0c1546', '#1d2a7c', '#5a62cc'], metal: ['#fffbe6', '#ffe9a8', '#e8c768', '#fff5cf'], stain: ['#3446d8'],
    }),
    // Its nebula is that of the theme.
    d20: ({ hue, ramp }) => ({
      hue, ramp: ['#02041a', '#060a2a', '#0e1440', ramp[1], ramp[2], ramp[4]], metal: ['#fffbe6', '#ffe9a8', '#e8c768', '#fff5cf'], stain: [ramp[2]],
    }),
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
    ownHue: [42, 24],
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
    ownHue: CODE_HUE,
    matter: {
      grain: 'code', hand: 'terminal', roughness: 0.12, metalness: 0, inkMetalness: 0, clearing: 2.4, gloss: 1, glow: 1.25, flakes: { count: 0, size: 1 },
    },
    others: () => CODE,
    d20: turned(CODE, CODE_HUE),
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
      grain: 'panes', roughness: 0.12, metalness: 0, inkMetalness: 0.2, clearing: 1.5, gloss: 1, glow: 0.85, clarity: 0.3, isHollow: true, flakes: { count: 0, size: 1 },
    },
    // Every gem in the same window.
    others: () => ({
      hue: 45, ramp: [LEAD[0], ...Object.values(GEMS).map(({ ramp }) => ramp[2])], stain: Object.values(GEMS).map(({ ramp }) => ramp[3]), metal: ['#ffffff', '#fff6da', '#ffe7a8', '#ffffff'], edge: LEAD, cast: Object.values(GEMS).map(({ ramp }) => ramp[3]),
    }),
    d20: ({ hue, ramp }) => ({
      hue, ramp: [LEAD[0], ramp[2], paled(ramp[1], 0.12), ramp[2]], stain: [ramp[3], ramp[4], ramp[2], paled(ramp[3], 0.35), ramp[3]], metal: ['#ffffff', '#fff6da', '#ffe7a8', '#ffffff'], edge: LEAD, cast: [ramp[2], ramp[3], ramp[4], ramp[2], ramp[3]],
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
    ownHue: [222, 40],
    matter: {
      grain: 'paper', hand: 'pen', roughness: 0.94, metalness: 0, inkMetalness: 0, clearing: 0, gloss: 0.02, glow: 0.34, flakes: { count: 0, size: 1 },
    },
    others: () => ({ hue: 222, ramp: PAPER, metal: PEN }),
    inGem: (gem) => ({ hue: gem.hue, ramp: PAPER, metal: [gem.ramp[2], gem.ramp[1], gem.ramp[1]] }),
    // The ink of the theme has run a little.
    d20: (theme) => ({
      hue: theme.hue, ramp: PAPER, metal: [theme.ramp[2], theme.ramp[1], theme.ramp[1]], stain: [paled(theme.ramp[2], 0.42), paled(theme.ramp[2], 0.6), paled(theme.ramp[2], 0.76), paled(theme.ramp[2], 0.9)],
    }),
  },
  {
    id: 'phylactery',
    nameKey: 'phylacteryDice',
    ownHue: SOUL_HUE,
    matter: {
      grain: 'soul', numerals: 'seal', hand: 'runes', roughness: 0.08, metalness: 0, inkMetalness: 0, clearing: 1.3, gloss: 1, glow: 1.05, inside: 'soul', isSeamless: true, flakes: { count: 0, size: 1 },
    },
    others: () => SOUL,
    d20: turned(SOUL, SOUL_HUE),
  },
  {
    id: 'opal',
    nameKey: 'opalDice',
    matter: {
      grain: 'opal', numerals: 'fine', roughness: 0.16, metalness: 0, inkMetalness: 0.2, clearing: 0.7, gloss: 1, glow: 0.34, iridescence: 1, inside: 'fires', flakes: { count: 12, size: 1, color: '#ffffff' },
    },
    others: () => ({
      hue: 300, ramp: MILK, stain: EVERY_FIRE, metal: ['#6a5a8c', '#443763', '#261c40', '#54467a'], halo: '#ffffff',
    }),
    // All its fires are those of the theme.
    d20: (theme) => ({
      hue: theme.hue, ramp: MILK, stain: [theme.ramp[1], theme.ramp[2], theme.ramp[3], theme.ramp[4], theme.ramp[3], theme.ramp[2]], metal: inkOf(theme), halo: '#ffffff',
    }),
  },
  {
    id: 'kintsugi',
    nameKey: 'kintsugiDice',
    ownHue: [160, 40],
    matter: {
      grain: 'mended', roughness: 0.13, metalness: 0, inkMetalness: 0.1, clearing: 0.62, gloss: 0.7, glow: 0.42, inside: 'gilt', relief: 1.8, flakes: { count: 0, size: 1 },
    },
    others: () => ({
      hue: 160, ramp: CELADON, stain: MENDING, metal: ['#1d4540', '#12302d', '#081a19', '#17393a'], halo: '#e6f4ea',
    }),
    // Its glaze is that of the theme.
    d20: ({ hue, ramp }) => ({
      hue, ramp: [ramp[0], ramp[1], ramp[2], paled(ramp[2], 0.24), paled(ramp[2], 0.62)], stain: MENDING, metal: ['#ffffff', '#fffaea', '#f4dfae', '#fffdf4'],
    }),
  },
  {
    id: 'jelly',
    nameKey: 'jellyDice',
    ownHue: [96, 45],
    matter: {
      grain: 'jelly', roughness: 0.1, metalness: 0, inkMetalness: 0, clearing: 1.1, gloss: 1, glow: 0.62, clarity: 0.48, isJelly: true, flakes: { count: 9, size: 2.1, color: '#f4ffd6' },
    },
    others: () => ({
      hue: 96, ramp: JELLY, metal: ['#215c12', '#123e09', '#082204', '#1a4c0f'], halo: '#efffc6', edge: JELLY_EDGE, cast: ['#7ac42c'],
    }),
    inGem: flavoured,
    // Of the flavour of the theme, and it has swallowed a diamond.
    d20: (theme) => ({ ...flavoured(theme), stain: ['#ffffff'] }),
  },
  {
    // Its name on the sheets is that of its first life: a black set that nobody took.
    id: 'forgotten',
    nameKey: 'forgottenDice',
    // Its purple. The gold and the other pigments do not turn.
    ownHue: [324, 30],
    matter: {
      grain: 'illuminated', roughness: 0.6, metalness: 0, inkMetalness: 0.85, clearing: 1.1, gloss: 0.28, glow: 0.42, relief: 0.7, flakes: { count: 0, size: 1 },
    },
    others: (sides) => {
      const [main, second] = PAINTED[sides] ?? ['purple', 'verdigris'];
      return illuminated(324, PIGMENTS[main], PIGMENTS[second]);
    },
    // A whole book in one pigment, and in its darkest coat on every other side.
    d20: ({ hue, ramp }) => illuminated(
      hue,
      [deepened(ramp[2], 0.62), deepened(ramp[2], 0.36), deepened(ramp[2], 0.14), ramp[2], paled(ramp[2], 0.3)],
      [deepened(ramp[2], 0.78), deepened(ramp[2], 0.66), deepened(ramp[2], 0.54), deepened(ramp[2], 0.42), deepened(ramp[2], 0.2)],
    ),
    // A page that nobody has painted yet.
    dropped: {
      hue: 0, ramp: ['#6d6a64', '#8a867f', '#a5a199', '#bbb7ae', '#d0ccc3'], metal: ['#3a3835', '#33312e', '#2a2826', '#363431'], halo: '#cfcbc2',
    },
    // The same page, once the water has run over it.
    renewed: ({ ramp }) => [{
      hue: 40, ramp: VELLUM.map((tone) => blended(tone, ramp[2], 0.2)), metal: ['#6b4526', '#55341a', '#432812', '#5c3a1f'], halo: '#fbf3df', edge: ['#a98d5c', '#d5bd8c', '#f7ebcf'],
    }, {
      grain: 'illuminated', roughness: 0.78, metalness: 0, inkMetalness: 0.1, clearing: 1, gloss: 0.1, glow: 0.46, relief: 0.7, flakes: { count: 0, size: 1 },
    }],
  },
  {
    id: 'eclipse',
    nameKey: 'eclipseDice',
    matter: HEAVEN,
    // The moon and four planets.
    others: (sides) => PLANETS[sides] ?? MOON,
    d20: () => SUN,
    hasOwnD20: true,
    // With an advantage, what will hide it one day comes along.
    second: {
      hue: 225, ramp: ['#090b14', '#1a1f31', '#343b55', '#757d9a', '#cbd1e1'], phase: 0.28, skin: 'moon', metal: BY_NIGHT, metalOnPale: BY_DAY, halo: '#cbd1e1', corona: { color: '#b4c2f4', size: 4.6, strength: 0.5 },
    },
    dropped: { hue: 0, ramp: ['#040406', '#08090d', '#101117', '#181a22', '#242732'], metal: ['#8a90a6', '#737990', '#565b70', '#7d839a'] },
    // On a natural 1, the sun goes out: the moon was behind it, without any night on it, for the 1 to be read.
    renewed: () => [{ ...MOON, phase: 1.25, corona: { color: '#ff7a5c', size: 4.4, strength: 0.5 } }, HEAVEN],
  },
] as const satisfies readonly DiceSet[];

export type DiceSetId = (typeof DICE_SETS)[number]['id'];
export const DEFAULT_DICE_SET: DiceSetId = 'gems';
export const DICE_SET_FIELD = 'jeu_de_des';

/** Those one can choose. The sheet may already hold one that this browser has not found: it keeps it. */
export const openDiceSets = (found: readonly string[], current?: string) => DICE_SETS.filter(({ id }) => id === DEFAULT_DICE_SET || id === current || found.includes(id));

/** What the d20 takes its colour from: the theme unless told otherwise, the other dice of its set, or one gem that nothing changes. */
export const D20_COLOR_FIELD = 'couleur_d20';
export type D20Color = 'theme' | 'set' | GemName;
export const D20_COLORS: readonly D20Color[] = ['theme', 'set', ...GEM_NAMES];
/** What the player has asked for, if anything. */
export const askedColorOf = (data: SheetData) => D20_COLORS.find((color) => color === fieldText(data[D20_COLOR_FIELD]));
export const d20ColorOf = (data: SheetData): D20Color => askedColorOf(data) ?? 'theme';

export const diceSetNamed = (id: unknown): DiceSet => DICE_SETS.find((set) => set.id === id) ?? DICE_SETS[0];

/**
 * Tells the second d20 of each advantage from the first, in a set where they differ. An odd one stays as it is. `front`
 * is the place of the one that has to be the second of its two, whichever came first.
 */
export function pairedOff<Die extends { sides: number }>(id: DiceSetId, dice: readonly Die[], front?: number): (Die & { isSecond?: boolean })[] {
  const count = dice.filter(({ sides }) => sides === 20).length;
  if (!diceSetNamed(id).second || count % 2) return [...dice];
  const places = dice.flatMap(({ sides }, index) => (sides === 20 ? [index] : []));
  const seconds = places.filter((_, rank) => rank % 2 === 1).map((second, pair) => (places[pair * 2] === front ? front : second));
  return dice.map((die, index) => (seconds.includes(index) ? { ...die, isSecond: true } : die));
}

/** All of its dice may take the colour of one gem together. */
export const hasOneColor = (id: DiceSetId) => diceSetNamed(id).ownHue !== undefined;
/** The colour of the d20 of a character. A set of a single colour keeps its own as long as nobody asks for another one. */
export const diceColorOf = (data: SheetData, set: DiceSetId): D20Color => askedColorOf(data) ?? (hasOneColor(set) ? 'set' : 'theme');

export const keepsItsD20 = (id: DiceSetId) => Boolean(diceSetNamed(id).hasOwnD20);

/** What a die of the set is made of, for a theme of this hue. Without one, the d20 is like the others. In a set of a single colour, the others follow the d20. */
export function gemOfDie(id: DiceSetId, sides: number, themeHue?: number, isSecond = false): Gem {
  const set = diceSetNamed(id);
  if (isSecond && set.second) return set.second;
  // None of the other gems is the ruby: it is free for the d20.
  const theme = themeHue === undefined ? 'ruby' : closestGem(themeHue);
  if (set.ownHue && themeHue !== undefined && sides !== 20) return (set.inGem ?? set.d20)(GEMS[theme]);
  return sides === 20 && (themeHue !== undefined || set.hasOwnD20) ? set.d20(GEMS[theme]) : set.others(sides, theme);
}
