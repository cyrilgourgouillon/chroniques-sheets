import type { TablePoint } from '../model/throwPhysics';

/** Between two dice, in die radii. */
const APART = 2.1;
/** Between a die and an edge: that of the table, or that of the result. */
const FROM_EDGE = 1.15;
/** A die that the result only touches still shows enough of itself. */
const HIDDEN_WITHIN = 0.5;
/** Places are tried this far from each other. */
const STEP = 0.5;

/** What the result covers, from the middle of the table, in die radii. */
export interface Cover {
  left: number;
  right: number;
  low: number;
  high: number;
}

const isUnder = ({ x, y }: TablePoint, cover: Cover, margin: number) => (
  x > cover.left - margin && x < cover.right + margin && y > cover.low - margin && y < cover.high + margin
);

/**
 * Where each die goes for the result to hide none of them: those that lie under it slip out, to the nearest place that is
 * free. A place is never lent to two dice, and a die that finds none stays where it is.
 */
export function slipOut(dice: readonly TablePoint[], cover: Cover, { width, height }: { width: number; height: number }): TablePoint[] {
  const [across, up] = [width / 2 - FROM_EDGE, height / 2 - FROM_EDGE];
  const taken = [...dice];
  dice.forEach((die, index) => {
    if (!isUnder(die, cover, HIDDEN_WITHIN)) return;
    let nearest: { place: TablePoint; away: number } | undefined;
    for (let x = -across; x <= across; x += STEP) {
      for (let y = -up; y <= up; y += STEP) {
        const place = { x, y };
        const away = Math.hypot(x - die.x, y - die.y);
        const isFree = () => !isUnder(place, cover, FROM_EDGE) && taken.every((other, position) => position === index || Math.hypot(x - other.x, y - other.y) >= APART);
        if (away < (nearest?.away ?? Infinity) && isFree()) nearest = { place, away };
      }
    }
    if (nearest) taken[index] = nearest.place;
  });
  return taken;
}
