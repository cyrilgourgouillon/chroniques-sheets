import type { FaceShape } from './face';
import {
  GOLD, INK, LIGHT, SHADOW, type Layer,
} from './layers';

/** Hair cut short, along the forehead of each species. */
const HAIRLINES: Record<Exclude<FaceShape, 'dragonborn'>, string> = {
  human: 'M13 10h2V8h4V7h11v1h4v2h1v8h-2v-4h-3v-2h-4v-1h-5v2h-4v4h-3v-3h-1Z',
  elf: 'M13 11h2V9h3V7h12v1h4v2h1v7h-2v-4h-4v-2h-6v1h-4v2h-3v3h-2v-4h-1Z',
  dwarf: 'M13 10h2V8h4V7h10v1h4v2h2v9h-3v-5h-3v-2H19v2h-3v5h-3Z',
  gnome: 'M12 11h2V9h3V7h4V6h5v1h5v1h4v3h1v6h-3v-4h-6v-2h-4v2h-5v2h-3v3h-2v-4h-1Z',
  halfling: 'M12 11h2V9h3V7h5v1h4V7h5v2h4v2h2v5h-3v3h-3v-5h-4v-1h-4v1h-5v2h-2v3h-3v-4h-1Z',
  orc: 'M13 12h2V9h4V8h3V7h7v1h4v2h2v4h-2v-2h-4v-1h-6v1h-5v2h-3v3h-2Z',
  tiefling: 'M13 11h2V9h3V8h4V7h8v1h4v3h1v7h-2v-4h-4v-2h-3v-1h-3v2h-4v1h-3v3h-3Z',
};

/** What a hairstyle draws, and where: the clothes and the hat come in between. */
interface Hair {
  behind?: Layer[];
  front?: Layer[];
  /** What stands above the head. A hat flattens it. */
  crest?: Layer[];
  overClothes?: Layer[];
}

const SHEEN: Layer = [LIGHT, 'M17 9h3V8h8v1h-7v1h-4ZM15 11h2v2h-2Z', 0.23];

const cropped = (hair: string, hairline: string): Layer[] => [[hair, hairline], SHEEN];

const falling = (hair: string): Layer => [hair, 'M13 13h4v7h1v3h2v3h-5v-2h-2v-3h-1v-5h1ZM31 13h4v3h1v6h-1v3h-2v2h-4v-3h2Z'];
const FALLING_SHEEN: Layer = [LIGHT, 'M14 16h1v6h-1ZM32 19h1v5h-1Z', 0.24];

const HAIRSTYLES = {
  short: (hair, hairline) => ({ front: cropped(hair, hairline) }),
  long: (hair, hairline) => ({ front: [falling(hair), ...cropped(hair, hairline), FALLING_SHEEN] }),
  curly: (hair) => ({
    front: [
      [hair, 'M18 5h3v-1h6v1h4v1h3v2h1v3h1v5h1v3h-1v2h-2v-3h-1v-5h-2v-3h-4v-1h-5v1h-5v3h-2v5h-1v3h-2v-2h-1v-3h1v-5h1v-3h2v-2h3Z'],
      [LIGHT, 'M19 6h2v1h-2ZM25 5h2v1h-2ZM15 9h1v2h-1ZM30 7h2v1h-2ZM13 14h1v2h-1Z', 0.3],
      [SHADOW, 'M22 7h2v1h-2ZM28 8h2v1h-2ZM17 9h2v1h-2ZM33 10h1v2h-1ZM34 15h1v2h-1ZM13 18h1v2h-1Z', 0.34],
    ],
  }),
  braids: (hair, hairline) => ({
    front: cropped(hair, hairline),
    overClothes: [
      [INK, 'M11 17h6v16h-1v1h-4v-1h-1ZM31 17h6v16h-1v1h-4v-1h-1Z'],
      [hair, 'M12 17h4v4h-4ZM13 21h2v1h-2ZM12 22h4v3h-4ZM13 25h2v1h-2ZM12 26h4v3h-4ZM12 31h4v2h-4ZM32 17h4v4h-4ZM33 21h2v1h-2ZM32 22h4v3h-4ZM33 25h2v1h-2ZM32 26h4v3h-4ZM32 31h4v2h-4Z'],
      [LIGHT, 'M12 18h1v2h-1ZM12 22h2v1h-2ZM12 26h2v1h-2ZM32 18h1v2h-1ZM32 22h2v1h-2ZM32 26h2v1h-2Z', 0.32],
      [SHADOW, 'M14 20h2v1h-2ZM14 24h2v1h-2ZM14 28h2v1h-2ZM34 20h2v1h-2ZM34 24h2v1h-2ZM34 28h2v1h-2Z', 0.34],
      [GOLD, 'M12 29h4v2h-4ZM32 29h4v2h-4Z'],
    ],
  }),
  bun: (hair, hairline) => ({
    front: cropped(hair, hairline),
    crest: [
      [hair, 'M20 2h8v1h1v3h-1v1h-8v-1h-1v-3h1Z'],
      [LIGHT, 'M21 3h4v1h-4ZM20 4h1v1h-1Z', 0.34],
      [SHADOW, 'M24 5h4v1h-4ZM27 3h1v2h-1Z', 0.3],
      [GOLD, 'M20 7h8v1h-8Z'],
    ],
  }),
  ponytail: (hair, hairline) => ({
    behind: [
      [hair, 'M32 7h4v1h2v2h2v4h1v8h-1v3h-1v2h-3v-2h-1v-3h1v-6h-1v-4h-3Z'],
      [LIGHT, 'M36 9h1v3h-1ZM38 12h1v8h-1Z', 0.34],
      [SHADOW, 'M36 16h1v8h-1ZM39 21h1v3h-1Z', 0.3],
    ],
    front: [...cropped(hair, hairline), [GOLD, 'M33 8h2v3h-2Z']],
  }),
  mohawk: (hair) => ({
    // The sides are shaved: the scalp shows through.
    front: [[hair, 'M16 9h16v2h2v3h-2v-1H16v1h-2v-3h2Z', 0.42]],
    crest: [
      [hair, 'M21 2h5v1h2v8h-1v2h-6v-2h-1V3h1Z'],
      [LIGHT, 'M21 3h2v5h-2Z', 0.32],
      [SHADOW, 'M26 4h2v7h-2ZM23 5h1v6h-1Z', 0.28],
    ],
  }),
  shaved: () => ({ front: [[LIGHT, 'M18 10h5v1h-5ZM17 11h2v1h-2Z', 0.42]] }),
} satisfies Record<string, (hair: string, hairline: string) => Hair>;

type HairstyleName = keyof typeof HAIRSTYLES;
export const HAIRSTYLE_NAMES = Object.keys(HAIRSTYLES) as HairstyleName[];
const isHairstyleName = (value: string): value is HairstyleName => Object.hasOwn(HAIRSTYLES, value);

/** Hats that leave no room above the head. */
const TIGHT_HATS = ['cap', 'hood', 'wizard', 'beret', 'helmet', 'straw', 'kerchief', 'feather', 'skullcap'];

/** Scales do not grow hair. Everyone else has the cut of their model, long for a feminine one. */
export function hairLayers({
  shape, style, hair, feminine, hat,
}: { shape: FaceShape; style: string; hair: string; feminine: boolean; hat: string }): Required<Hair> {
  const none = {
    behind: [], front: [], crest: [], overClothes: [],
  };
  if (shape === 'dragonborn') return none;
  const usual = feminine ? 'long' : 'short';
  const drawn = { ...none, ...HAIRSTYLES[isHairstyleName(style) ? style : usual](hair, HAIRLINES[shape]) };
  return TIGHT_HATS.includes(hat) ? { ...drawn, crest: [] } : drawn;
}
