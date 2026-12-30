import type { PixelGrid } from '@chroniques/common/pixels';
import type { Look } from '@chroniques/portrait';

export const PARTY = { width: 200, height: 96 };
/** The row under which nobody is seen: a table, a log or a bank of snow hides the rest. */
export const WAIST = 66;

/** The middle of each seat: the character first, then the friends as they come. Once the bench is full, they stand behind. */
export const SEATS = [
  { x: 100, isBehind: false },
  { x: 64, isBehind: false },
  { x: 136, isBehind: false },
  { x: 28, isBehind: false },
  { x: 172, isBehind: false },
  { x: 82, isBehind: true },
  { x: 118, isBehind: true },
  { x: 46, isBehind: true },
  { x: 154, isBehind: true },
] as const;
/** Where the party sits. Each place paints what never moves once, and the rest at each picture. */
export interface Place {
  /** The light on the edge of everybody. */
  light: string;
  /** What those who stand behind fade into. */
  far: string;
  /** Out there, they keep their weapons at hand, and nobody has a mug. */
  isArmed?: true;
  /** What one wears there. */
  dress?: (look: Look) => Look;
  /** What the weather does to whoever stands there. */
  touch?: (character: PixelGrid) => PixelGrid;
  /** Behind everybody. */
  backdrop: () => PixelGrid;
  /** Before them, from the waist down. */
  front: () => PixelGrid;
  /** What moves behind them: they are so many. */
  behind?: (picture: PixelGrid, tick: number, crowd: number) => void;
  /** The light on them, or what goes by between them and the front. */
  among?: (picture: PixelGrid, tick: number) => void;
  /** What moves before all the rest. */
  before?: (picture: PixelGrid, tick: number, crowd: number) => void;
  /** The place kept for the next guest. */
  chair?: (picture: PixelGrid, center: number) => void;
  /** Where the cat sleeps, if it can. */
  bed?: { left: number; feet: number };
}
