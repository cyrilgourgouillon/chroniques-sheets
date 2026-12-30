/** The outline of a d20, on a grid of 32. */
export const HEXAGON = 'M16 1L29 8.5V23.5L16 31L3 23.5V8.5Z';

/** A star of eight points on a grid of 48, cut like the dice: one side of each point catches the light. */
export const STAR = 'M24 1L27.6 15.3L35.7 12.3L32.7 20.4L47 24L32.7 27.6L35.7 35.7L27.6 32.7L24 47L20.4 32.7L12.3 35.7L15.3 27.6L1 24L15.3 20.4L12.3 12.3L20.4 15.3Z';
export const LIT_FACETS = 'M24 24L20.4 15.3L24 1ZM24 24L27.6 15.3L35.7 12.3ZM24 24L32.7 20.4L47 24ZM24 24L32.7 27.6L35.7 35.7ZM24 24L27.6 32.7L24 47ZM24 24L20.4 32.7L12.3 35.7ZM24 24L15.3 27.6L1 24ZM24 24L15.3 20.4L12.3 12.3Z';

/** The same under every theme: the logo is that of the app, not of a character. */
export const LOGO_COLORS = {
  from: '#e2664a', to: '#a01f46', shade: '#f3d9d2', light: '#ffffff', ground: '#241620',
} as const;

/** That of Dice: the same one, cut in the velvet of its box. */
export const VELVET_LOGO_COLORS = {
  from: '#2fa07d', to: '#0c4b3a', shade: '#d3ece3', light: '#ffffff', ground: '#0a2a22',
} as const;

/** That of Portraits: an amethyst, as the pixels of a frame of legend. */
export const PORTRAIT_LOGO_COLORS = {
  from: '#a86bd8', to: '#4a2379', shade: '#e6d8f5', light: '#ffffff', ground: '#1f1430',
} as const;

/** How much smaller the star is than on its own grid, once in the hexagon. */
export const STAR_SCALE = 0.48;
