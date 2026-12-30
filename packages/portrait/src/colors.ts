import { say, type Name } from './names';

export interface Swatch {
  value: string;
  label: Name;
  /** Without one, the colour comes with the model, or with the object. */
  color?: string;
}

/** What each colour is called, wherever it is. */
const COLOR_NAMES = {
  amethyst: say('Améthyste', 'Amethyst'),
  ashBlond: say('Blond cendré', 'Ash blond'),
  azure: say('Azur', 'Azure'),
  black: say('Noir', 'Black'),
  blond: say('Blond', 'Blond'),
  brown: say('Marron', 'Brown'),
  burgundy: say('Bordeaux', 'Burgundy'),
  chestnut: say('Châtain', 'Chestnut'),
  copper: say('Cuivré', 'Copper'),
  coral: say('Corail', 'Coral'),
  emerald: say('Émeraude', 'Emerald'),
  honey: say('Miel', 'Honey'),
  iceBlue: say('Bleu glacier', 'Ice blue'),
  lavender: say('Lavande', 'Lavender'),
  lime: say('Vert citron', 'Lime'),
  moss: say('Vert mousse', 'Moss'),
  navy: say('Bleu nuit', 'Navy'),
  rose: say('Rose', 'Rose'),
  sand: say('Sable', 'Sand'),
  scarlet: say('Écarlate', 'Scarlet'),
  silver: say('Argenté', 'Silver'),
  slate: say('Ardoise', 'Slate'),
  steel: say('Acier', 'Steel'),
  violet: say('Violet', 'Violet'),
  white: say('Blanc', 'White'),
} as const;

/** By code: the colour of a top or of a hat, a little darker on the legs. */
export const CLOTHING_COLORS = {
  crimson: { label: COLOR_NAMES.scarlet, color: '#b84f48', trousers: '#a54642' },
  coral: { label: COLOR_NAMES.coral, color: '#e67c65', trousers: '#bb5e51' },
  rose: { label: COLOR_NAMES.rose, color: '#ca7198', trousers: '#a4557d' },
  plum: { label: COLOR_NAMES.amethyst, color: '#775a91', trousers: '#654b7b' },
  violet: { label: COLOR_NAMES.violet, color: '#57439e', trousers: '#473882' },
  navy: { label: COLOR_NAMES.navy, color: '#34497e', trousers: '#2d3d68' },
  ocean: { label: COLOR_NAMES.azure, color: '#397a9a', trousers: '#315d83' },
  ice: { label: COLOR_NAMES.iceBlue, color: '#90c9db', trousers: '#6babbf' },
  teal: { label: COLOR_NAMES.emerald, color: '#438b78', trousers: '#376b5c' },
  moss: { label: COLOR_NAMES.moss, color: '#677d45', trousers: '#536338' },
  lime: { label: COLOR_NAMES.lime, color: '#adec6d', trousers: '#83b74e' },
  gold: { label: COLOR_NAMES.honey, color: '#d09a3d', trousers: '#a8782e' },
  sand: { label: COLOR_NAMES.sand, color: '#d7bc90', trousers: '#b79970' },
  brown: { label: COLOR_NAMES.brown, color: '#8b5e3c', trousers: '#70472f' },
  steel: { label: COLOR_NAMES.steel, color: '#9ca6b6', trousers: '#788497' },
  charcoal: { label: COLOR_NAMES.slate, color: '#4d5364', trousers: '#3e4352' },
  black: { label: COLOR_NAMES.black, color: '#27272a', trousers: '#26262a' },
  white: { label: COLOR_NAMES.white, color: '#f3f1e9', trousers: '#deddd7' },
} as const;
export type ClothingColor = keyof typeof CLOTHING_COLORS;

/** The codes come from a file anyone can edit. */
export const isClothingColor = (value: unknown): value is ClothingColor => typeof value === 'string' && Object.hasOwn(CLOTHING_COLORS, value);

export const CLOTHES: readonly Swatch[] = Object.entries(CLOTHING_COLORS).map(([value, { label, color }]) => ({ value, label, color }));
/** The first one leaves an object as it is usually made. */
export const OBJECT_COLORS: readonly Swatch[] = [{ value: 'default', label: say('D’origine', 'Original') }, ...CLOTHES];

export const HAIR_COLORS: readonly Swatch[] = [
  { value: 'default', label: say('Selon l’espèce', 'From the species') },
  { value: 'black', label: COLOR_NAMES.black, color: '#28232b' },
  { value: 'brown', label: COLOR_NAMES.brown, color: '#684332' },
  { value: 'blond', label: COLOR_NAMES.blond, color: '#d6b15e' },
  { value: 'copper', label: COLOR_NAMES.copper, color: '#ac5134' },
  { value: 'silver', label: COLOR_NAMES.silver, color: '#a7a8b4' },
  { value: 'white', label: COLOR_NAMES.white, color: '#e9dfd3' },
  { value: 'teal', label: COLOR_NAMES.emerald, color: '#39795e' },
  { value: 'plum', label: COLOR_NAMES.amethyst, color: '#79578f' },
  { value: 'chestnut', label: COLOR_NAMES.chestnut, color: '#935b38' },
  { value: 'ash', label: COLOR_NAMES.ashBlond, color: '#aa967c' },
  { value: 'burgundy', label: COLOR_NAMES.burgundy, color: '#752d46' },
  { value: 'pink', label: COLOR_NAMES.rose, color: '#ce769c' },
  { value: 'blue', label: COLOR_NAMES.azure, color: '#417bac' },
  { value: 'ice', label: COLOR_NAMES.iceBlue, color: '#8bcad4' },
  { value: 'moss', label: COLOR_NAMES.moss, color: '#637943' },
  { value: 'lavender', label: COLOR_NAMES.lavender, color: '#ae92ce' },
];

/** Skins of every kind, then scales and stranger colours. */
export const SKIN_COLORS: readonly Swatch[] = [
  { value: 'default', label: say('Selon l’espèce', 'From the species') },
  { value: 'porcelain', label: say('Porcelaine', 'Porcelain'), color: '#f4cdb3' },
  { value: 'fair', label: say('Clair', 'Fair'), color: '#ecb68c' },
  { value: 'tan', label: say('Hâlé', 'Tan'), color: '#d59a6b' },
  { value: 'amber', label: say('Ambré', 'Amber'), color: '#b67a4d' },
  { value: 'brown', label: say('Brun', 'Brown'), color: '#925f40' },
  { value: 'ebony', label: say('Ébène', 'Ebony'), color: '#704736' },
  { value: 'moss', label: COLOR_NAMES.moss, color: '#7fa65d' },
  { value: 'teal', label: COLOR_NAMES.emerald, color: '#43937c' },
  { value: 'ocean', label: COLOR_NAMES.azure, color: '#4c86bf' },
  { value: 'plum', label: COLOR_NAMES.amethyst, color: '#8767b3' },
  { value: 'rose', label: COLOR_NAMES.rose, color: '#d98599' },
  { value: 'crimson', label: COLOR_NAMES.scarlet, color: '#bb443f' },
  { value: 'copper', label: COLOR_NAMES.copper, color: '#b9683a' },
  { value: 'gold', label: say('Doré', 'Gold'), color: '#d3a13a' },
  { value: 'silver', label: COLOR_NAMES.silver, color: '#b9c3cf' },
  { value: 'charcoal', label: COLOR_NAMES.slate, color: '#565c6b' },
  { value: 'white', label: COLOR_NAMES.white, color: '#ece7de' },
];

export const colorIn = (swatches: readonly Swatch[], value: unknown) => swatches.find((swatch) => swatch.value === value)?.color;
