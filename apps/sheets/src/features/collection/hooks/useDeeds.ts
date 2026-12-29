import { useEffect, useRef } from 'react';
import { setOmens, setRandomPool, useDice } from '@/features/dice';
import { DEFAULT_THEME } from '@/shared/sheet/defaults';
import { usePreferences } from '@/shared/preferences';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import {
  deedsOfRoll, RAREST_SET, recordChange, recordDeeds, sinceLastLook, useCollection,
} from '../model';

/** Watches the dice and the sheet for what earns a set. */
export function useDeeds(character: string) {
  const { log, thrownByHand } = useDice();
  const { data, actionHistory, undoneActions } = useSheet();
  const theme = fieldText(data.theme) || DEFAULT_THEME;
  const who = fieldText(data.nom_personnage);
  const { found } = useCollection();
  const { plainSheet } = usePreferences();
  const isAwaited = !found.includes(RAREST_SET) && !plainSheet;
  // The dice have to know before they land: the first conjunction stops the sky, whatever they are made of.
  useEffect(() => setOmens({ isAwaited }), [isAwaited]);
  useEffect(() => setRandomPool(found), [found]);
  const lastRoll = useRef(0);
  const seen = useRef(new Map(actionHistory.map((entry) => [entry.id, entry])));

  useEffect(() => {
    const fresh = log.filter(({ id }) => id > lastRoll.current).reverse();
    lastRoll.current = log[0]?.id ?? lastRoll.current;
    fresh.forEach((roll) => recordDeeds(deedsOfRoll(roll, { theme, isByHand: roll.id === thrownByHand }), who));
  }, [log, theme, thrownByHand, who]);

  useEffect(() => {
    const fresh = actionHistory.flatMap((entry) => sinceLastLook(entry, seen.current.get(entry.id)) ?? []).reverse();
    // Done again, an action has already done what it had to.
    seen.current = new Map([...undoneActions, ...actionHistory].map((entry) => [entry.id, entry]));
    fresh.forEach((change) => recordChange(change, character));
  }, [actionHistory, undoneActions, character]);
}
