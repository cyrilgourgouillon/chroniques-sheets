import type { DiceExpression } from '@chroniques/dice-core';

/** The outline of each die, on a grid of 32. It is what tells that something rolls. */
const SHAPES: Record<number, { outline: string; facets?: string }> = {
  4: { outline: '16,3 30,28 2,28' },
  6: { outline: '5,5 27,5 27,27 5,27' },
  8: { outline: '16,1.5 29,16 16,30.5 3,16', facets: 'M3 16h26' },
  10: { outline: '16,1.5 30,18 16,30.5 2,18', facets: 'M2 18l8-3 6-13.5L22 15l8 3M10 15l6 15.5 6-15.5' },
  12: { outline: '16,1.5 30,12 24.6,29 7.4,29 2,12' },
  20: { outline: '16,1 29,8.5 29,23.5 16,31 3,23.5 3,8.5', facets: 'M16 8 24.5 22.5H7.5ZM16 1v7M3 8.5 16 8l13 .5M3 8.5l4.5 14M29 8.5l-4.5 14M3 23.5l4.5-1L16 31l8.5-8.5 4.5 1' },
};

/** A percentile roll is thrown with d10s. Anything else that is not in the set passes for a d20. */
export const dieShapeOf = (sides: number) => {
  if (sides === 100) return 10;
  return sides in SHAPES ? sides : 20;
};

/** What a roll is recognized by. */
export const biggestDie = ({ groups }: Pick<DiceExpression, 'groups'>) => dieShapeOf(groups.reduce((best, { sides }) => Math.max(best, sides), 0));

export default function DieShape({ sides, facets = false }: { sides: number; facets?: boolean }) {
  const shape = SHAPES[dieShapeOf(sides)];
  return (
    <svg className="shape" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <polygon points={shape.outline} />
      {facets && shape.facets && <path d={shape.facets} />}
    </svg>
  );
}
