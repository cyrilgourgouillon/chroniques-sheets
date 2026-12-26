import { Color } from 'three';
import {
  scale, unit, dot, type Vector,
} from '../model/dieMesh';
import { gemOfDie, type DiceSetId } from '../model/diceSets';
import { hueOfDye, NO_DYE } from '../model/dye';
import {
  chipsAt, marble, RESIN, type Gem, type Matter,
} from '../model/gems';

export { NO_DYE };

/** The gem of a die, for a `dye` which is the accent of a theme, the name of a gem, or `none`. */
export const pickGem = (set: DiceSetId, sides: number, dye: string, isSecond = false): Gem => gemOfDie(set, sides, hueOfDye(dye), isSecond);

const ease = (share: number) => share * share * (3 - 2 * share);
const mix = (from: readonly number[], to: readonly number[], share: number) => from.map((channel, index) => channel + (to[index] - channel) * share) as Vector;

/** Light enters from the top left and leaves through the opposite side. */
const GRAIN = unit([-0.42, 0.62, 0.66]);
/** From the dark half of a die to its pale one. The highest results of all the dice lie across the two. */
const ACROSS = unit([0.67, -0.72, 0.19]);
const SEAM = 0.03;
/** Where the sun is, for a die that has phases, and how soft its night begins. */
const SUNWARD = unit([0.72, 0.34, 0.6]);
const DUSK = 0.13;

/** How deep in its colours a point of the die is, from the darkest at 0 to the brightest at 1. */
const DEPTHS: Record<Matter['grain'], (point: Vector, lit: number) => number> = {
  marble: (point, lit) => 0.44 + lit * 0.44 + marble(...scale(point, 1.05)) * 0.2,
  // The fire shows where the crust has split.
  cracks: (point) => {
    const crust = marble(...scale(point, 1.35)) * 0.74 + marble(...scale(point, 3.6)) * 0.26;
    return 0.17 + crust * 0.13 + Math.max(0, 1 - Math.abs(crust) / 0.19) ** 1.7 * 0.84;
  },
  // Growth lines, tight and irregular.
  rings: (point, lit) => {
    const [x, y, z] = point;
    return 0.66 + lit * 0.24 + Math.sin(x * 13 + y * 5 + marble(...scale(point, 0.9)) * 3.2) * 0.07 + marble(x * 2.2, y * 2.2, z * 2.2) * 0.08;
  },
  // Pearl, in thin sheets that lie over each other.
  carved: (point, lit) => {
    const [x, y, z] = point;
    const sheets = marble(...scale(point, 1.2));
    return 0.6 + lit * 0.24 + sheets * 0.1 + Math.sin(sheets * 5 + x * 3 - y * 2 + z) * 0.05;
  },
  // Dark, with a few folds that catch the light.
  glass: (point, lit) => {
    const fold = Math.max(0, Math.sin(marble(...scale(point, 1.15)) * 3.2 + lit * 2.4)) ** 4;
    return 0.13 + lit * 0.1 + fold * 0.76;
  },
  // A mirror of metal: broad warm tones, and next to each gleam, the shadow that sets it off.
  polished: (point, lit) => {
    const curve = marble(...scale(point, 0.95)) * 2.7 + lit * 2.2;
    const gleam = Math.max(0, Math.sin(curve)) ** 13;
    const shadow = Math.max(0, Math.sin(curve + 0.95)) ** 6;
    return 0.5 + lit * 0.16 + marble(...scale(point, 0.6)) * 0.06 + gleam * 0.5 - shadow * 0.27;
  },
  brushed: (point, lit) => {
    const [x, y, z] = point;
    return 0.6 + lit * 0.3 + Math.sin((x * 0.5 - y + z * 0.3) * 46 + marble(...scale(point, 1.4)) * 2) * 0.045 + marble(...scale(point, 0.9)) * 0.1;
  },
  // Two matters that meet along a winding seam, which takes the middle colour.
  halves: (point, lit) => {
    const side = (dot(point, ACROSS) + marble(...scale(point, 0.8)) * 0.24) / SEAM;
    const beyond = Math.min(1, Math.max(0, Math.abs(side) - 1) * 1.1);
    return 0.5 + beyond * (Math.sign(side) * 0.32 + lit * 0.08 + marble(...scale(point, 1.5)) * 0.09);
  },
  // Milk, before the fires that are caught in it.
  opal: (point, lit) => 0.55 + lit * 0.4 + marble(...scale(point, 0.9)) * 0.16,
  // Smooth and plain, a little brighter toward the light.
  ball: (_, lit) => 0.5 + lit * 0.3,
  // The lead between the panes, which are drawn over it.
  panes: (_, lit) => 0.4 + lit * 0.4,
  // The squares are drawn over it: only the outline is left.
  pixels: () => 0.5,
  // White, barely uneven. The lines are drawn over it.
  paper: (point, lit) => 0.62 + lit * 0.34 + marble(...scale(point, 2.6)) * 0.04,
  // A light that wanders in the dark, in long wisps. Some of the glass stays empty.
  soul: (point, lit) => {
    const [x, y, z] = point;
    const drift = marble(...scale(point, 0.62));
    const wisp = 1 - Math.abs(marble(x * 1.15 + drift * 0.55, y * 0.85 - drift * 0.4, z * 1.15 + drift * 0.3));
    const veil = Math.max(0, 0.62 + marble(x * 0.7 + 3, y * 0.7, z * 0.7) * 0.5);
    return 0.07 + lit * 0.05 + wisp ** 3.4 * veil * 0.92 + Math.max(0, drift) * 0.1;
  },
  // A glaze that has run down before it set: thicker on the shadow side. The gold is drawn over it.
  mended: (point, lit) => 0.46 + lit * 0.46 + marble(...scale(point, 0.75)) * 0.09,
  // What hangs in the sky: smooth, before what is drawn on its sides.
  sky: (point, lit) => 0.5 + lit * 0.34 + marble(...scale(point, 0.9)) * 0.1,
  // The light goes through, and gathers on the side where it leaves.
  jelly: (point, lit) => 0.5 - lit * 0.26 + marble(...scale(point, 0.7)) * 0.2 + Math.max(0, -lit) * 0.34,
  // Egg and pigment, laid with a small brush. The gold and the bare skin are drawn over it.
  illuminated: (point, lit) => 0.42 + lit * 0.2 + marble(...scale(point, 2.4)) * 0.06,
  // A dark screen: the signs are drawn over it.
  code: (point, lit) => 0.05 + lit * 0.03 + marble(...scale(point, 0.9)) * 0.03,
};

/** The same moon, seen from one night to the next: its seas can hardly be made out on the side where it is night. */
function moonlight(point: Vector, phase: number) {
  const day = ease(Math.min(1, Math.max(0, 0.5 + (dot(unit(point), SUNWARD) - 1 + phase * 2) / (DUSK * 2))));
  const seas = marble(...scale(point, 1.3)) * 0.65 + marble(...scale(point, 3.1)) * 0.35;
  return 0.12 + seas * 0.06 + day * (0.68 + seas * 0.1);
}

/** From one colour of a ramp to the next, for a depth from 0 to 1. */
function createRamp(colors: readonly string[]) {
  const stops = colors.map((color) => {
    const { r, g, b } = new Color(color).convertLinearToSRGB();
    return [r * 255, g * 255, b * 255] as const;
  });
  return (depth: number): Vector => {
    const position = Math.min(0.999, Math.max(0, depth)) * (stops.length - 1);
    const index = Math.floor(position);
    return mix(stops[index], stops[index + 1], ease(position - index));
  };
}

/** The matter always shows through a stain. */
const THICKEST = 0.9;
/** How far a stain has spread at a point: thick in the shadow, gone in the light, with a few broad wisps between them. */
const spreadAt = (point: Vector, lit: number) => THICKEST * ease(Math.min(1, Math.max(0, 0.44 - lit * 0.86 + marble(...scale(point, 0.85)) * 0.44)));

/** Chips to a die radius. */
const CHIPS = 4.6;
/** How much of the chip next to it shows at the border of a chip. */
const MELTING = 0.16;

/** The fires of an opal. Chips next to each other have close hues, and each burns at its own strength, most of all in its heart. */
function withFire(milk: Vector, point: Vector, fireOf: (hue: number) => Vector) {
  const [here, next] = chipsAt(...scale(point, CHIPS)).map(({
    heart, distance, one, other,
  }) => {
    const hue = 0.5 + marble(...scale(heart, 0.8 / CHIPS)) * 0.46 + (one - 0.5) * 0.24;
    return { distance, color: mix(milk, fireOf(hue), (0.08 + other ** 1.6 * 0.86) * (1.08 - distance * 0.5)) };
  });
  return mix(here.color, next.color, 0.5 * (1 - ease(Math.min(1, (next.distance - here.distance) / MELTING))));
}

/** White from afar. From up close, it is never quite the same white. */
const withLustre = (pearl: Vector, point: Vector, lustreAt: (depth: number) => Vector) => {
  const sheets = marble(...scale(point, 0.85));
  return mix(pearl, lustreAt(0.5 + sheets * 0.36 + marble(...scale(point, 2.1)) * 0.16), 0.52);
};

/** Their other colours are under the faces, and not in them. */
const DEEP: readonly Matter['inside'][] = ['space', 'fires', 'lava'];
/** What they have besides their matter is drawn face by face, or lies inside. */
const HAND_PAINTED: readonly Matter['grain'][] = ['panes', 'pixels', 'mended', 'jelly', 'illuminated', 'carved'];

/** Colour of the die at a point of it, as sRGB channels from 0 to 255. */
export function createGemShader({
  ramp, stain, lustre, phase, dye = 1,
}: Pick<Gem, 'ramp' | 'stain' | 'lustre' | 'phase' | 'dye'>, { grain, inside }: Pick<Matter, 'grain' | 'inside'> = RESIN) {
  const colorAt = createRamp(ramp);
  const stainAt = stain && createRamp(stain);
  const lustreAt = lustre && createRamp(lustre);
  const depthAt = phase === undefined ? DEPTHS[grain] : (point: Vector) => moonlight(point, phase);
  return (point: Vector, depth = depthAt(point, dot(point, GRAIN))): Vector => {
    if (lustreAt) return withLustre(colorAt(depth), point, lustreAt);
    if (!stainAt || HAND_PAINTED.includes(grain) || (inside && DEEP.includes(inside))) return colorAt(depth);
    if (grain === 'opal') return withFire(colorAt(depth), point, stainAt);
    // The stain keeps the pattern of the matter: dyed bone still has its growth lines.
    return mix(colorAt(depth), stainAt(depth), spreadAt(point, dot(point, GRAIN)) * dye);
  };
}
