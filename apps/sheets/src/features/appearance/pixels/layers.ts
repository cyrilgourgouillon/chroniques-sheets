import { INK } from '@chroniques/dice-3d/pixels';

/** One flat shape of the drawing: its colour, its contour along the pixel grid, and its strength. */
export type Layer = readonly [fill: string, contour: string, opacity?: number];

export { INK };
export const LIGHT = '#fff0ce';
export const SHADOW = '#201923';
/** Buckles, trims, and what ties hair and beards. */
export const GOLD = '#e7ba63';
