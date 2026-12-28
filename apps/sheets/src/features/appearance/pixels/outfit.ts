import {
  GOLD, INK, LIGHT, SHADOW, type Layer,
} from './layers';

const STEEL = '#aebdc4';

/** The codes come from a file anyone can edit. */
const known = <T>(drawings: Record<string, T>, style: string) => (Object.hasOwn(drawings, style) ? drawings[style] : undefined);

const HATS: Record<string, (color: string) => Layer[]> = {
  cap: (color) => [
    [INK, 'M18 3h12v2h4v3h3v5H13V8h2V5h3Z'],
    [color, 'M18 4h12v2h3v3H16V6h2ZM14 9h22v3H14Z'],
    [LIGHT, 'M18 5h10v1H18ZM15 9h18v1H15Z', 0.4],
    [SHADOW, 'M14 11h22v1H14ZM30 6h3v3h-3Z', 0.38],
  ],
  hood: (color) => [
    [INK, 'M18 4h12v2h5v3h3v12h-2v4h-5v-5h1v-8h-3v-2H19v2h-3v8h1v5h-5v-4h-2V9h3V6h5Z'],
    [color, 'M18 5h12v2h4v3h3v10h-2v4h-3v-3h1V11h-3V9H18v2h-3v10h1v3h-3v-4h-2V10h3V7h4Z'],
    [LIGHT, 'M18 6h10v1H18ZM14 8h4v1h-4ZM12 11h1v7h-1Z', 0.42],
    [SHADOW, 'M35 11h2v9h-2ZM33 21h2v3h-2Z', 0.4],
  ],
  wizard: (color) => [
    [INK, 'M25 1h8v3h-5v3h3v3h8v3H9v-3h7V8h3V5h3V3h3Z'],
    [color, 'M26 2h6v1h-5v5h3v2H17V9h3V6h3V4h3ZM10 11h28v1H10Z'],
    [LIGHT, 'M23 5h2v2h-2ZM20 7h2v2h-2ZM13 11h19v1H13Z', 0.48],
    [SHADOW, 'M17 9h13v1H17Z', 0.52],
    [GOLD, 'M23 8h3v2h-3Z'],
  ],
  crown: (color) => [
    [INK, 'M13 4h5v3h3V3h6v4h3V4h5v5h-1v4H14V9h-1Z'],
    [color, 'M14 5h3v3h5V4h4v4h5V5h3v4h-1v3H15V9h-1Z'],
    [LIGHT, 'M14 5h3v1h-3ZM22 4h4v1h-4ZM31 5h3v1h-3ZM16 9h16v1H16Z', 0.6],
    [SHADOW, 'M15 11h18v1H15Z', 0.4],
    ['#a9364c', 'M23 8h3v3h-3Z'],
    ['#f08a80', 'M23 8h1v1h-1Z'],
  ],
  beret: (color) => [
    [INK, 'M19 3h5v2h8v2h4v5h-5v2H13v-2h-3V8h3V6h6Z'],
    [color, 'M20 4h3v2h9v2h3v3h-5v2H14v-2h-3V9h3V7h6Z'],
    [LIGHT, 'M15 8h6V7h8v1h-7v1h-7Z', 0.48],
    [SHADOW, 'M11 10h23v1h-4v2H14v-2h-3Z', 0.5],
  ],
  helmet: (color) => [
    [INK, 'M17 4h14v2h4v3h2v12h-3v2h-3v-8h-5v5h-4v-5h-5v8h-3v-2h-3V9h2V6h4Z'],
    [color, 'M17 5h14v2h4v3h1v10h-3v2h-1v-8h-7v5h-2v-5h-7v8h-1v-2h-3V10h2V7h3Z'],
    [STEEL, 'M18 6h12v2h-5v4h10v2H25v5h-2v-5H13v-2h10V8h-5Z'],
    [LIGHT, 'M18 6h11v1H18ZM14 11h7v1h-7ZM13 15h1v4h-1Z', 0.7],
  ],
  circlet: (color) => [
    [INK, 'M13 10h7v1h2V9h4v2h2v-1h7v4h-8v2h-6v-2h-8Z'],
    [color, 'M14 11h6v1h3v-2h2v2h3v-1h6v2h-8v2h-4v-2h-8Z'],
    [LIGHT, 'M14 11h6v1h-6ZM28 11h6v1h-6Z', 0.65],
    ['#eee1bc', 'M23 12h2v2h-2Z'],
  ],
};

export const hatLayers = (style: string, color: string): Layer[] => known(HATS, style)?.(color) ?? [];

const trouserLegs = (color: string): Layer[] => [
  [INK, 'M13 41h10v11H13ZM25 41h10v11H25Z'],
  [color, 'M14 41h8v10h-8ZM26 41h8v10h-8Z'],
  [LIGHT, 'M15 42h2v8h-2ZM27 42h2v8h-2Z', 0.23],
  [SHADOW, 'M20 43h2v8h-2ZM32 43h2v8h-2Z', 0.35],
];

const BOOTS: Layer[] = [
  [INK, 'M13 51h10v1h1v2H12v-2h1ZM25 51h10v1h2v2H25Z'],
  ['#755044', 'M14 51h8v1h1v1H13v-1h1ZM26 51h8v1h2v1H26Z'],
  ['#aa7860', 'M14 51h4v1h-4ZM26 51h4v1h-4Z'],
];

const TROUSERS: Record<string, (color: string, skin: string) => Layer[]> = {
  puffy: (color) => [
    [INK, 'M13 42h10v2h1v5h-2v2h-9v-2h-2v-5h2ZM26 42h9v2h2v5h-2v2h-9v-2h-2v-5h2Z'],
    [color, 'M14 42h8v3h1v3h-2v2h-7v-2h-2v-3h2ZM27 42h7v3h2v3h-2v2h-7v-2h-2v-3h2Z'],
    [LIGHT, 'M14 44h2v4h-2ZM27 44h2v4h-2Z', 0.4],
    [SHADOW, 'M18 47h3v2h-3ZM31 47h3v2h-3Z', 0.4],
  ],
  leggings: (color) => [
    [INK, 'M14 41h9v11h-9ZM25 41h9v11h-9Z'],
    [color, 'M16 41h6v10h-6ZM26 41h6v10h-6Z'],
    [LIGHT, 'M16 42h1v8h-1ZM26 42h1v8h-1Z', 0.42],
    [INK, 'M13 46h3v5h-3ZM32 46h3v5h-3Z'],
    [color, 'M14 47h2v4h-2ZM32 47h2v4h-2Z'],
  ],
  shorts: (color, skin) => [
    [skin, 'M15 47h6v4h-6ZM27 47h6v4h-6Z'],
    [SHADOW, 'M19 48h2v3h-2ZM31 48h2v3h-2Z', 0.3],
    [color, 'M14 45h8v2h-8ZM26 45h8v2h-8Z'],
    [LIGHT, 'M14 46h8v1h-8ZM26 46h8v1h-8Z', 0.55],
  ],
  greaves: () => [
    [INK, 'M15 44h7v2h1v4h-2v2h-6v-2h-2v-4h2ZM27 44h7v2h1v4h-2v2h-6v-2h-2v-4h2Z'],
    [STEEL, 'M15 45h7v4h-2v2h-4v-2h-2v-3h1ZM27 45h7v4h-2v2h-4v-2h-2v-3h1Z'],
    ['#eef2df', 'M15 46h5v1h-5ZM17 47h1v3h-1ZM27 46h5v1h-5ZM29 47h1v3h-1Z'],
  ],
  cargo: (color) => [
    [INK, 'M11 43h8v7h-8ZM29 43h8v7h-8Z'],
    [color, 'M12 44h6v5h-6ZM30 44h6v5h-6Z'],
    [LIGHT, 'M12 44h6v2h-6ZM30 44h6v2h-6Z', 0.5],
    [GOLD, 'M14 46h2v1h-2ZM32 46h2v1h-2Z'],
  ],
  skirt: (color) => [
    [INK, 'M15 41h18v3h3v4h2v3H10v-3h2v-4h3Z'],
    [color, 'M16 41h16v4h3v4h2v1H11v-1h2v-4h3Z'],
    [LIGHT, 'M17 43h2v3h-1v3h-2v-3h1ZM24 43h2v6h-2Z', 0.45],
    [SHADOW, 'M29 43h2v4h2v3h-4ZM11 49h26v1H11Z', 0.35],
  ],
  kilt: (color, skin) => [
    [skin, 'M15 46h6v5h-6ZM27 46h6v5h-6Z'],
    [INK, 'M14 41h20v2h1v5H13v-5h1Z'],
    [color, 'M15 41h18v3h1v3H14v-3h1Z'],
    [SHADOW, 'M17 42h2v5h-2ZM28 42h2v5h-2ZM14 45h20v2H14Z', 0.45],
    [LIGHT, 'M15 43h18v1H15ZM21 42h1v5h-1ZM31 42h1v5h-1Z', 0.45],
    ['#614139', 'M22 43h5v3h-1v1h-3v-1h-1Z'],
  ],
  riding: (color) => [
    [INK, 'M12 44h11v8H12ZM25 44h11v8H25Z'],
    ['#755044', 'M13 45h9v7h-9ZM26 45h9v7h-9Z'],
    [color, 'M13 45h9v2h-9ZM26 45h9v2h-9Z'],
    ['#aa7860', 'M14 48h2v4h-2ZM27 48h2v4h-2Z'],
    [GOLD, 'M19 46h2v2h-2ZM32 46h2v2h-2Z'],
  ],
};

export const trouserLayers = (style: string, color: string, skin: string): Layer[] => [
  ...(style === 'leggings' ? [] : trouserLegs(color)),
  ...(known(TROUSERS, style)?.(color, skin) ?? []),
  ...BOOTS,
];

const bodice = (color: string, skin: string): Layer[] => [
  [INK, 'M15 26h18v2h5v2h3v11h-5v2H12v-2H7V30h3v-2h5Z'],
  [color, 'M15 27h18v2h4v2h3v8h-5v3H13v-3H8v-8h3v-2h4Z'],
  [LIGHT, 'M11 29h7v2h-7ZM9 31h2v6H9ZM14 32h2v7h-2Z', 0.35],
  [SHADOW, 'M32 30h3v12h-3ZM38 32h2v7h-2ZM13 41h22v1H13Z', 0.38],
  [INK, 'M19 27h10v2h-2v2h-6v-2h-2Z'],
  [skin, 'M21 27h6v2h-6ZM8 38h4v3H8ZM36 38h4v3h-4Z'],
];

const TOPS: Record<string, (color: string, skin: string) => Layer[]> = {
  tunic: () => [
    [LIGHT, 'M18 28h2v2h2v2h4v-2h2v-2h2v2h-2v2h-2v2h-4v-2h-2v-2h-2Z', 0.62],
    ['#593a36', 'M13 37h22v3H13Z'],
    ['#9c6d53', 'M13 37h22v1H13Z'],
    [GOLD, 'M21 36h6v5h-6ZM23 37v3h2v-3Z'],
  ],
  doublet: () => [
    [SHADOW, 'M18 29h12v2h2v10H16V31h2Z', 0.48],
    [LIGHT, 'M17 30h3v2h2v2h-3v-2h-2ZM28 30h3v2h-2v2h-3v-2h2Z', 0.55],
    [INK, 'M23 31h2v11h-2Z'],
    [GOLD, 'M23 33h2v1h-2ZM23 36h2v1h-2ZM23 39h2v1h-2Z'],
    [LIGHT, 'M8 36h4v1H8ZM36 36h4v1h-4Z', 0.48],
  ],
  robe: (color) => [
    [INK, 'M13 38h22v4h2v7H27v-2h-6v2H11v-7h2Z'],
    [color, 'M14 38h20v5h2v5h-8v-2h-8v2h-8v-5h2Z'],
    [SHADOW, 'M30 39h3v7h2v2h-5ZM18 42h2v4h-2Z', 0.35],
    [GOLD, 'M18 28h2v3h2v2h4v-2h2v-3h2v4h-2v2h-2v11h-2V34h-3v-2h-3ZM13 46h5v1h-5ZM30 46h5v1h-5Z'],
  ],
  armor: (color) => [
    [INK, 'M10 28h8v7h-3v2H8v-7h2ZM30 28h8v2h2v7h-7v-2h-3Z'],
    [STEEL, 'M11 29h6v4h-2v2H9v-4h2ZM31 29h6v2h2v4h-6v-2h-2Z'],
    ['#eef2df', 'M11 29h5v1h-5ZM31 29h5v1h-5Z'],
    [INK, 'M17 31h14v8h-2v2H19v-2h-2Z'],
    [color, 'M18 32h12v6h-2v2h-8v-2h-2Z'],
    [STEEL, 'M18 35h12v2H18ZM20 38h8v1h-8Z'],
    [GOLD, 'M23 33h2v2h-2Z'],
  ],
  cape: (color, skin) => [
    [INK, 'M14 28h7v6h-3v13h-2v3H6v-6h2V33h3v-3h3ZM27 28h7v2h3v3h3v11h2v6H32v-3h-2V34h-3Z'],
    [color, 'M14 29h6v4h-3v13h-2v3H7v-4h2V34h3v-3h2ZM28 29h6v2h2v3h3v11h2v4h-8v-3h-2V33h-3Z'],
    [LIGHT, 'M14 30h5v1h-5ZM11 34h2v10h-2ZM9 44h2v4H9Z', 0.45],
    [SHADOW, 'M35 35h3v10h2v3h-5ZM14 37h2v9h-2Z', 0.43],
    [GOLD, 'M17 32h3v1h8v-1h3v3h-3v-1h-8v1h-3Z'],
    [skin, 'M8 38h4v3H8ZM36 38h4v3h-4Z'],
  ],
  tabard: (color) => [
    [INK, 'M16 29h16v15h-3v2H19v-2h-3Z'],
    ['#e4cf9f', 'M17 30h14v13h-3v2h-8v-2h-3Z'],
    ['#c6a16d', 'M29 31h2v12h-3v2h-2v-2h3Z'],
    [color, 'M22 32h4v3h3v3h-3v4h-4v-4h-3v-3h3Z'],
  ],
  coat: (color) => [
    [INK, 'M13 36h22v7h2v5h-9v-2h-8v2h-9v-5h2Z'],
    [color, 'M14 36h20v8h2v3h-7v-2H19v2h-7v-3h2Z'],
    [SHADOW, 'M22 30h4v15h-4ZM31 36h3v8h2v3h-5Z', 0.52],
    [LIGHT, 'M16 28h4v3h2v3h-3v-2h-3ZM28 28h4v4h-3v2h-3v-3h2Z', 0.55],
    [GOLD, 'M18 36h2v1h-2ZM18 40h2v1h-2ZM28 36h2v1h-2ZM28 40h2v1h-2Z'],
  ],
  vest: () => [
    ['#d9c5a3', 'M11 29h6v4h-2v5h-3v-1H8v-6h3ZM31 29h6v2h3v6h-4v1h-3v-5h-2Z'],
    [LIGHT, 'M9 32h4v1H9ZM35 32h4v1h-4Z', 0.65],
    [INK, 'M19 29h2v2h2v2h2v-2h2v-2h2v3h-2v2h-2v8h-2v-8h-2v-2h-2Z'],
    [GOLD, 'M24 35h1v1h-1ZM24 38h1v1h-1Z'],
    [SHADOW, 'M15 36h5v1h-5ZM28 36h5v1h-5Z', 0.42],
  ],
  mail: (color) => [
    [STEEL, 'M9 31h4v6H9ZM35 31h4v6h-4ZM15 30h5v2h8v-2h5v9H15Z'],
    ['#586a76', 'M10 32h2v1h-2ZM36 32h2v1h-2ZM16 32h3v1h-3ZM21 33h3v1h-3ZM26 32h3v1h-3ZM29 34h3v1h-3ZM17 35h3v1h-3ZM23 36h3v1h-3ZM28 37h3v1h-3Z'],
    [LIGHT, 'M16 31h2v1h-2ZM20 34h2v1h-2ZM25 34h2v1h-2ZM27 35h2v1h-2ZM18 37h2v1h-2Z', 0.75],
    [color, 'M13 38h22v3H13Z'],
    [GOLD, 'M22 38h4v3h-4Z'],
  ],
};

export const topLayers = (style: string, color: string, skin: string): Layer[] => [
  ...bodice(color, skin),
  ...(known(TOPS, style)?.(color, skin) ?? []),
];

const WEAPONS: Record<string, (color: string) => Layer[]> = {
  axe: () => [
    ['#78513a', 'M8 29h2v15h-2Z'],
    ['#aeb8b9', 'M4 27h7v6h-7Z'],
    ['#d7dedd', 'M3 28h2v4h-2Z'],
    ['#d7dedd', 'M5 29h5v2h-5Z'],
  ],
  sword_one: () => [
    ['#cbd5d9', 'M39 23h2v15h-2Z'],
    ['#e4ebeb', 'M38 20h4v4h-4Z'],
    ['#d09a3d', 'M36 37h8v2h-8Z'],
    ['#78513a', 'M39 39h2v5h-2Z'],
  ],
  sword_two: () => [
    ['#cbd5d9', 'M39 12h2v25h-2Z'],
    ['#e4ebeb', 'M38 9h4v4h-4Z'],
    ['#d09a3d', 'M35 36h10v2h-10Z'],
    ['#78513a', 'M39 38h2v7h-2Z'],
  ],
  sword_shield: (color) => [
    ['#d09a3d', 'M4 31h9v11h-9Z'],
    [color, 'M6 33h5v7h-5Z'],
    ['#f2dba9', 'M8 34h1v5h-1Z'],
    ['#cbd5d9', 'M39 23h2v15h-2Z'],
    ['#e4ebeb', 'M38 20h4v4h-4Z'],
    ['#d09a3d', 'M36 37h8v2h-8Z'],
    ['#78513a', 'M39 39h2v5h-2Z'],
  ],
  bow: () => [
    ['#78513a', 'M7 24h2v3h-2Z'],
    ['#78513a', 'M5 27h2v4h-2Z'],
    ['#78513a', 'M4 31h2v9h-2Z'],
    ['#78513a', 'M5 40h2v4h-2Z'],
    ['#78513a', 'M7 44h2v3h-2Z'],
    ['#e9e0ca', 'M9 27h1v17h-1Z'],
    ['#78513a', 'M8 34h25v1h-25Z'],
    ['#cbd5d9', 'M32 32h3v5h-3Z'],
  ],
  staff: () => [
    ['#5f3d2c', 'M40 14h2v38h-2Z'],
    ['#8d6144', 'M40 15h1v36h-1Z'],
    // Its head holds a crystal between two branches.
    ['#5f3d2c', 'M38 7h1v4h1v2h2v-2h1v-4h1v5h-1v2h-1v1h-2v-1h-1v-2h-1Z'],
    ['#3fa9d8', 'M40 6h2v1h1v3h-1v1h-2v-1h-1v-3h1Z'],
    ['#c9f4ff', 'M40 7h1v2h-1Z'],
    ['#e7ba63', 'M39 17h4v1h-4ZM39 47h4v1h-4Z'],
  ],
  boxing: () => [
    ['#b84f48', 'M6 35h6v1h1v4h-1v1h-6v-1h-1v-4h1Z'],
    ['#ca6258', 'M6 33h5v4h-5Z'],
    ['#b84f48', 'M36 35h6v1h1v4h-1v1h-6v-1h-1v-4h1Z'],
    ['#ca6258', 'M37 33h5v4h-5Z'],
    ['#f2dba9', 'M6 39h6v1h-6Z'],
    ['#f2dba9', 'M36 39h6v1h-6Z'],
  ],
};

/** The shield wears the colour of the top. */
export const weaponLayers = (weapon: string, color: string): Layer[] => known(WEAPONS, weapon)?.(color) ?? [];
