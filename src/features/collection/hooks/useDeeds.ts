import { useEffect, useRef } from 'react';
import { useDice } from '@/features/dice';
import { DEFAULT_THEME } from '@/shared/sheet/defaults';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import { deedsOfChange, deedsOfRoll, recordDeeds } from '../model';

/** Watches the dice and the sheet for what earns a set. */
export function useDeeds() {
  const { log, thrownByHand } = useDice();
  const { data, actionHistory } = useSheet();
  const theme = fieldText(data.theme) || DEFAULT_THEME;
  const lastRoll = useRef(0);
  const seen = useRef(new Set(actionHistory.map(({ id }) => id)));

  useEffect(() => {
    const fresh = log.filter(({ id }) => id > lastRoll.current).reverse();
    lastRoll.current = log[0]?.id ?? lastRoll.current;
    fresh.forEach((roll) => recordDeeds(deedsOfRoll(roll, { theme, isByHand: roll.id === thrownByHand })));
  }, [log, theme, thrownByHand]);

  useEffect(() => {
    const fresh = actionHistory.filter(({ id }) => !seen.current.has(id)).reverse();
    fresh.forEach(({ id }) => seen.current.add(id));
    fresh.forEach((entry) => recordDeeds(deedsOfChange(entry)));
  }, [actionHistory]);
}
