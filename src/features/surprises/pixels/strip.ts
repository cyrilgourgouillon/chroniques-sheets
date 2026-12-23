import { PixelGrid } from '@/features/appearance/pixels/PixelGrid';

/** A small stage, as wide as the list of the search. */
export const STRIP = { width: 140, height: 44 };

export const newStrip = () => new PixelGrid(STRIP.width, STRIP.height);

/** The set does not move: it is painted once, then copied under what plays. */
export function painted(paint: (picture: PixelGrid) => void) {
  let set: PixelGrid | null = null;
  return () => {
    if (!set) {
      set = newStrip();
      paint(set);
    }
    return set.map((pixel) => pixel);
  };
}
