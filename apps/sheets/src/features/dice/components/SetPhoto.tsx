import type { CSSProperties } from 'react';
import { useSheet } from '@/shared/sheet/SheetContext';
import {
  DICE_SETS, diceColorOf, hasOneColor, type DiceSetId,
} from '@chroniques/dice-3d';

/** The dice of a set, on a sheet photographed ahead of time by `npm run photos`. The theme says which sheet, and a set that keeps its own colour is on another one. */
export default function SetPhoto({ set }: { set: DiceSetId }) {
  const { data } = useSheet();
  const row = DICE_SETS.findIndex(({ id }) => id === set) / (DICE_SETS.length - 1);
  const isOwn = hasOneColor(set) && diceColorOf(data, set) === 'set';
  return <span className="set-photo" data-set={set} data-own={isOwn || undefined} aria-hidden="true"><i style={{ '--row': row } as CSSProperties} /></span>;
}
