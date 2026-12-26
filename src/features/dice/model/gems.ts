/** What one finds under the faces of a die, for those that have something in there. */
export type Depth = 'space' | 'soul' | 'fires' | 'ice' | 'lava' | 'gilt' | 'star' | 'gas' | 'ocean';

/** Colours of a die, from its shaded depths to where the light comes through. */
export interface Gem {
  /** Hue the gem is matched on, in degrees. */
  hue: number;
  ramp: readonly string[];
  /** Metal of the numerals, from the lit side to the other. */
  metal: readonly string[];
  /** Metal of the numerals that fall on a pale part of the die, when some parts are dark and others pale. */
  metalOnPale?: readonly string[];
  /** What sets dark numerals apart from the colours around them. Otherwise, the darkest colour of the die does. */
  halo?: string;
  /** Colours of the polished edges, when they are not those of the faces. */
  edge?: readonly string[];
  /** How much of the die is lit, as the moon is: from 0 for a new one to 1 for a full one. */
  phase?: number;
  /** What is drawn on its sides, in a set whose dice are not alike. */
  skin?: 'moon';
  /** The light that it sheds around itself, instead of a shadow. Its size is in die radii. */
  corona?: { color: string; size: number; strength: number };
  /** Other colours: they seep into it from the shadow side, or are the fires of an opal, the panes of a window, the gold that mends, what a jelly has swallowed. */
  stain?: readonly string[];
  /** What a pearl gives back, from one of its sheets to the next. Its edges do not have it. */
  lustre?: readonly string[];
  /** What is under its faces, when the others of its set do not have the same. */
  inside?: Depth;
  /** The weather of a planet of gas: how many belts, how torn they are, how much they are twisted, and whether a storm never ends there. */
  weather?: readonly [belts: number, torn: number, twisted: number, storm: number];
  /** How much of it there is, 1 being a die that is half dyed. */
  dye?: number;
  /** The light that goes through it, and falls on the table in place of its shadow. */
  cast?: readonly string[];
}

/** What a die is made of, and how it takes the light. From 0 to 1, except for the flakes. */
export interface Matter {
  /** How its colours run through it. */
  grain: 'marble' | 'cracks' | 'rings' | 'glass' | 'brushed' | 'polished' | 'halves' | 'opal' | 'code' | 'ball' | 'panes' | 'pixels' | 'soul' | 'paper' | 'mended' | 'sky' | 'jelly' | 'illuminated' | 'carved';
  /** How the numerals are set, when they are not inlaid in bold. */
  numerals?: 'fine' | 'disc' | 'pixels' | 'seal';
  /** Who draws them, when they are not those of a font. */
  hand?: 'pen' | 'engraver' | 'knife' | 'forge' | 'runes' | 'terminal';
  roughness: number;
  metalness: number;
  /** The numerals are inlaid metal, or ink. */
  inkMetalness: number;
  /** How far the rim of the numerals clears the pattern around them, 1 being a thin line. */
  clearing: number;
  /** The varnish. Never 0: it would take another shader, to be compiled in the middle of a game. */
  gloss: number;
  /** The light it gives back from inside. */
  glow: number;
  /** How much of the room it mirrors, varnish aside. All of it, unless told. */
  specular?: number;
  /** How much its colours turn with the angle, like a film of oil. */
  iridescence?: number;
  /** One sees through it, by this much. */
  clarity?: number;
  /** What it has swallowed is really inside, and it trembles. */
  isJelly?: boolean;
  /** Its other side is seen through the first one. */
  isHollow?: boolean;
  /** What lies under its faces, and is not painted on them. */
  inside?: Depth;
  /** Its edges are of the same matter as its faces: nothing cuts it. */
  isSeamless?: boolean;
  /** The light does not catch on its edges as it does on its faces. */
  hasSoftEdges?: boolean;
  /** How far what is painted on it stands out. */
  relief?: number;
  /** Specks on each face. Without a colour, they are of the metal of the numerals. */
  flakes: { count: number; size: number; color?: string };
}

/** Polished resin. Without the light that crosses it, the dice would look like painted wood. */
export const RESIN: Matter = {
  grain: 'marble', roughness: 0.29, metalness: 0, inkMetalness: 0.47, clearing: 1, gloss: 1, glow: 0.3, flakes: { count: 26, size: 1 },
};

const GOLD = ['#fffbe6', '#ffe08a', '#e2a63e', '#fff0b8'];
const SILVER = ['#ffffff', '#eaf2ff', '#aebfd6', '#ffffff'];

/** The third colour of each ramp is the one its die keeps on the page: see `themes.css`. */
export const GEMS = {
  ruby: { hue: 352, metal: GOLD, ramp: ['#2b0530', '#7d0a44', '#d01f45', '#ff6a4d', '#ffc27a'] },
  amber: { hue: 32, metal: SILVER, ramp: ['#3b0a2a', '#8e1f1c', '#d9560f', '#f99a1d', '#ffd968'] },
  emerald: { hue: 145, metal: GOLD, ramp: ['#03183a', '#04505a', '#07905c', '#4cc95c', '#d6f27a'] },
  lagoon: { hue: 185, metal: GOLD, ramp: ['#1a0f55', '#0b4a8f', '#0a8fae', '#2fd3bd', '#b9f7b8'] },
  sapphire: { hue: 218, metal: GOLD, ramp: ['#1f0647', '#2b1f9c', '#1f5fe0', '#2fa8ff', '#9af0ff'] },
  amethyst: { hue: 272, metal: GOLD, ramp: ['#120a46', '#4a1a9e', '#8c35e0', '#e254cf', '#ffab9e'] },
} as const satisfies Record<string, Gem>;

export type GemName = keyof typeof GEMS;
export const GEM_NAMES = Object.keys(GEMS) as GemName[];

/** A discarded die loses its colour. */
export const SMOKE: Gem = { hue: 0, metal: SILVER, ramp: ['#141416', '#2f3034', '#505257', '#7b7e85', '#b4b7bd'] };

const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

export const closestGem = (hue: number) => GEM_NAMES
  .reduce((best, name) => (hueGap(GEMS[name].hue, hue) < hueGap(GEMS[best].hue, hue) ? name : best));

/** Cheap swirls: sines bent by other sines, continuous across the whole solid. */
export function marble(x: number, y: number, z: number) {
  const bend = Math.sin(x * 2.3 + z * 1.7) + Math.sin(y * 2.9 - x * 1.3);
  const vein = Math.sin(x * 3.1 + y * 2.2 - z * 2.6 + bend * 1.35);
  return vein * 0.6 + Math.sin(vein * 2.4 + z * 3.7 + bend) * 0.4;
}

/** Numbers from 0 to 1 that look drawn at random, looked up many times for each point. */
const SHUFFLED = Array.from({ length: 509 }, (_, index) => Math.abs((Math.sin(index * 12.9898 + 4.1) * 43758.5453) % 1));
const shuffled = (index: number) => SHUFFLED[index % SHUFFLED.length];
/** Which numbers belong to a cell of the grid. Never negative for a point of a die. */
const drawFor = (column: number, row: number, layer: number) => (column + 60) * 73 + (row + 60) * 157 + (layer + 60) * 311;

/**
 * Splits the solid into irregular chips, each around a point of its own in a cell of a grid. Gives the one at this
 * point and the next closest: their heart, how far it is, and two numbers of their own from 0 to 1.
 * It runs for every point of a die: nothing is created before both are known.
 */
export function chipsAt(x: number, y: number, z: number) {
  const nearest = [0, 0, 0];
  const next = [0, 0, 0];
  let [distance, nextDistance] = [Infinity, Infinity];
  for (let layer = Math.floor(z) - 1; layer <= z + 1; layer += 1) {
    for (let row = Math.floor(y) - 1; row <= y + 1; row += 1) {
      for (let column = Math.floor(x) - 1; column <= x + 1; column += 1) {
        const draw = drawFor(column, row, layer);
        const across = x - column - shuffled(draw);
        const up = y - row - shuffled(draw + 101);
        const front = z - layer - shuffled(draw + 211);
        const square = across * across + up * up + front * front;
        if (square < nextDistance) {
          const isNearest = square < distance;
          if (isNearest) {
            [next[0], next[1], next[2]] = nearest;
            nextDistance = distance;
            distance = square;
          } else nextDistance = square;
          const cell = isNearest ? nearest : next;
          cell[0] = column;
          cell[1] = row;
          cell[2] = layer;
        }
      }
    }
  }
  return ([[nearest, distance], [next, nextDistance]] as const).map(([[column, row, layer], square]) => {
    const draw = drawFor(column, row, layer);
    return {
      heart: [column + shuffled(draw), row + shuffled(draw + 101), layer + shuffled(draw + 211)] as [number, number, number],
      distance: Math.sqrt(square),
      one: shuffled(draw + 307),
      other: shuffled(draw + 401),
    };
  });
}
