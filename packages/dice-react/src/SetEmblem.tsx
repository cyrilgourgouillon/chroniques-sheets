import type { DiceSetId } from '@chroniques/dice-3d';
import { EMBLEMS, PIXEL_EMBLEM } from '@chroniques/dice-3d/symbols';

/** On the grid of 48 of the others. */
const HEART = PIXEL_EMBLEM.flatMap((row, y) => [...row].flatMap((mark, x) => (mark === 'x' ? [`M${3 + x * 6} ${6 + y * 6}h6v6h-6z`] : []))).join('');

/** What stands for the 20 on the d20 of a set. */
export default function SetEmblem({ set }: { set: DiceSetId }) {
  const { path, pen } = EMBLEMS[set];
  return (
    <svg className="set-emblem" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path d={path || HEART} fill={pen ? 'none' : 'currentColor'} fillRule="evenodd" stroke={pen ? 'currentColor' : 'none'} strokeWidth={pen} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
