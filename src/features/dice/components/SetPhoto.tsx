import type { CSSProperties } from 'react';
import { DICE_SETS, type DiceSetId } from '../model/diceSets';

/** The dice of a set, on a sheet photographed ahead of time by `npm run photos`. The theme says which sheet. */
export default function SetPhoto({ set }: { set: DiceSetId }) {
  const row = DICE_SETS.findIndex(({ id }) => id === set) / (DICE_SETS.length - 1);
  return <span className="set-photo" data-set={set} aria-hidden="true"><i style={{ '--row': row } as CSSProperties} /></span>;
}
