export const CLOTHING_COLORS = {
  crimson: { labelKey: 'scarlet', color: '#b84f48', trousers: '#a54642' },
  coral: { labelKey: 'coral', color: '#e67c65', trousers: '#bb5e51' },
  rose: { labelKey: 'rose', color: '#ca7198', trousers: '#a4557d' },
  plum: { labelKey: 'amethyst', color: '#775a91', trousers: '#654b7b' },
  violet: { labelKey: 'violet', color: '#57439e', trousers: '#473882' },
  navy: { labelKey: 'navy', color: '#34497e', trousers: '#2d3d68' },
  ocean: { labelKey: 'azure', color: '#397a9a', trousers: '#315d83' },
  ice: { labelKey: 'iceBlue', color: '#90c9db', trousers: '#6babbf' },
  teal: { labelKey: 'emerald', color: '#438b78', trousers: '#376b5c' },
  moss: { labelKey: 'moss', color: '#677d45', trousers: '#536338' },
  lime: { labelKey: 'lime', color: '#adec6d', trousers: '#83b74e' },
  gold: { labelKey: 'honey', color: '#d09a3d', trousers: '#a8782e' },
  sand: { labelKey: 'sand', color: '#d7bc90', trousers: '#b79970' },
  brown: { labelKey: 'brown', color: '#8b5e3c', trousers: '#70472f' },
  steel: { labelKey: 'steel', color: '#9ca6b6', trousers: '#788497' },
  charcoal: { labelKey: 'slate', color: '#4d5364', trousers: '#3e4352' },
  black: { labelKey: 'black', color: '#27272a', trousers: '#26262a' },
  white: { labelKey: 'white', color: '#f3f1e9', trousers: '#deddd7' },
} as const;

type ClothingColor = keyof typeof CLOTHING_COLORS;

export function clothingColorKey(value: unknown, fallback: ClothingColor): ClothingColor {
  return typeof value === 'string' && Object.hasOwn(CLOTHING_COLORS, value)
    ? value as ClothingColor
    : fallback;
}

export const CLOTHING_COLOR_OPTIONS = Object.entries(CLOTHING_COLORS).map(([value, color]) => ({
  value, ...color,
}));
