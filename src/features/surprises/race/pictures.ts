import { PixelGrid } from '@/features/appearance/pixels/PixelGrid';

export const INK = '#1d1328';

/** Two pictures, one after the other: that is all the animation there is. */
export type Pair = readonly [PixelGrid, PixelGrid];

/** Breathing: the second picture is one row shorter, its foot in the same place. */
export function breathing(picture: PixelGrid, row: number): Pair {
  const low = new PixelGrid(picture.width, picture.height);
  low.fill(0, 1, picture.width, picture.height - 1, (x, y) => picture.at(x, y <= row ? y - 1 : y));
  return [picture, low];
}
