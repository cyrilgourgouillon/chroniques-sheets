import type { FaceShape } from './face';
import {
  GOLD, INK, LIGHT, SHADOW, type Layer,
} from './layers';

/** What a beard draws on the face, over the mouth, and what falls on the clothes. */
interface Beard {
  face?: Layer[];
  overClothes?: Layer[];
}

const MOUTH: Layer = [INK, 'M22 21h4v1h-4Z', 0.7];
const SHEEN: Layer = [LIGHT, 'M19 22h2v1h-2ZM21 24h2v1h-2ZM25 23h2v2h-2Z', 0.26];

const trimmed = (hair: string): Layer[] => [[hair, 'M17 20h4v-1h2v1h2v-1h2v1h4v3h-2v2h-3v2h-4v-2h-3v-2h-2Z'], MOUTH, SHEEN];
const thick = (hair: string): Layer[] => [[hair, 'M15 18h2v3h3v-1h8v1h3v-3h2v5h-2v2h-3v2h-8v-2h-3v-2h-2Z'], MOUTH, SHEEN];

const flowing = (hair: string): Layer[] => [
  [INK, 'M16 24h16v4h-1v4h-2v3h-2v2h-6v-2h-2v-3h-2v-4h-1Z'],
  [hair, 'M17 23h14v5h-1v3h-2v3h-2v2h-4v-2h-2v-3h-2v-3h-1Z'],
  [LIGHT, 'M19 24h1v5h-1ZM22 27h1v6h-1ZM26 25h1v4h-1Z', 0.28],
  [SHADOW, 'M21 25h1v6h-1ZM24 28h1v7h-1ZM28 24h2v5h-2ZM27 30h1v3h-1Z', 0.3],
];

const plaited = (hair: string): Layer[] => [
  [INK, 'M20 25h8v13h-1v1h-6v-1h-1Z'],
  [hair, 'M21 24h6v4h-6ZM22 28h4v1h-4ZM21 29h6v3h-6ZM22 32h4v1h-4ZM21 35h6v2h-6ZM22 37h4v1h-4Z'],
  [LIGHT, 'M21 25h1v2h-1ZM21 29h3v1h-3Z', 0.32],
  [SHADOW, 'M25 26h2v2h-2ZM24 31h3v1h-3ZM25 36h2v1h-2Z', 0.34],
  [GOLD, 'M21 33h6v2h-6Z'],
];

const BEARDS = {
  none: () => ({}),
  stubble: (hair) => ({ face: [[hair, 'M14 19h3v1h4v-1h6v1h4v-1h3v3h-2v2h-3v1h-3v1h-4v-1h-3v-1h-3v-2h-2Z', 0.36]] }),
  mustache: (hair) => ({ face: [[hair, 'M20 20h1v-1h6v1h1v1h1v1h-2v-1h-6v1h-2v-1h1Z'], [LIGHT, 'M21 19h2v1h-2Z', 0.26]] }),
  goatee: (hair) => ({ face: [[hair, 'M21 20h6v1h-6ZM21 23h6v2h-1v2h-1v1h-2v-1h-1v-2h-1Z'], [LIGHT, 'M22 23h1v2h-1Z', 0.3]] }),
  short: (hair) => ({ face: trimmed(hair) }),
  full: (hair) => ({ face: thick(hair) }),
  long: (hair) => ({ face: thick(hair), overClothes: flowing(hair) }),
  braided: (hair) => ({ face: thick(hair), overClothes: plaited(hair) }),
} satisfies Record<string, (hair: string) => Beard>;

export type BeardName = keyof typeof BEARDS;
export const BEARD_NAMES = Object.keys(BEARDS) as BeardName[];
const isBeardName = (value: string): value is BeardName => Object.hasOwn(BEARDS, value);

const JAW_FRINGE = 'M15 22h2v2h2v2h10v-2h2v-2h2v3h-2v2h-2v1H19v-1h-2v-2h-2Z';

/** A muzzle wears the same names in its own way: spikes along the jaw, or whiskers. */
const DRAGON_BEARDS: Record<BeardName, (hair: string) => Beard> = {
  none: () => ({}),
  stubble: (hair) => ({ overClothes: [[hair, 'M15 22h1v2h-1ZM17 24h1v3h-1ZM20 26h1v3h-1ZM27 26h1v3h-1ZM30 24h1v3h-1ZM32 22h1v2h-1Z']] }),
  mustache: (hair) => ({
    overClothes: [
      [INK, 'M16 19h3v2h-2v1h-1v4h-1v3h-3v-3h1v-4h1v-2h2ZM32 19h-3v2h2v1h1v4h1v3h3v-3h-1v-4h-1v-2h-2Z'],
      [hair, 'M16 20h2v1h-2v1h-1v4h-1v2h-1v-2h1v-4h1v-1h1ZM32 20h-2v1h2v1h1v4h1v2h1v-2h-1v-4h-1v-1h-1Z'],
    ],
  }),
  goatee: (hair) => ({ overClothes: [[INK, 'M20 25h8v4h-1v2h-1v1h-4v-1h-1v-2h-1Z'], [hair, 'M21 25h6v3h-1v2h-1v1h-2v-1h-1v-2h-1Z'], [LIGHT, 'M22 26h1v3h-1Z', 0.3]] }),
  short: (hair) => ({ overClothes: [[hair, JAW_FRINGE], [LIGHT, 'M18 25h1v1h-1ZM21 26h2v1h-2ZM27 26h1v1h-1Z', 0.3]] }),
  full: (hair) => ({ overClothes: [[hair, `${JAW_FRINGE}M18 27h12v2h-2v2h-8v-2h-2Z`], [LIGHT, 'M18 25h1v1h-1ZM21 26h1v4h-1ZM26 27h1v2h-1Z', 0.3], [SHADOW, 'M23 27h1v4h-1ZM28 26h1v2h-1Z', 0.3]] }),
  long: (hair) => ({ overClothes: [...flowing(hair), [hair, JAW_FRINGE]] }),
  braided: (hair) => ({ overClothes: [...plaited(hair), [hair, JAW_FRINGE]] }),
};

/** Only dwarves and gnomes come with a beard. Anyone can grow one. */
const usualBeard = (shape: FaceShape, feminine: boolean): BeardName => {
  if (feminine) return 'none';
  if (shape === 'dwarf') return 'full';
  return shape === 'gnome' ? 'short' : 'none';
};

export function beardLayers({
  shape, style, hair, feminine,
}: { shape: FaceShape; style: string; hair: string; feminine: boolean }): Required<Beard> {
  const beards = shape === 'dragonborn' ? DRAGON_BEARDS : BEARDS;
  return { face: [], overClothes: [], ...beards[isBeardName(style) ? style : usualBeard(shape, feminine)](hair) };
}
