import { useEffect, useState } from 'react';
import { PARTY_SIGHTS, type PlaceName } from '@/features/appearance';
import { remember, useCollection } from '@/features/collection';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import { momentOf, whereabouts } from './model/whereabouts';

/** Where the party is, for as long as the window is open. A rare place goes into the notebook. */
export function usePlace(): PlaceName {
  const { data } = useSheet();
  const { deeds: { nights = 0 }, memories, lastSight } = useCollection();
  const [moment] = useState(() => momentOf(data, nights));
  const [place] = useState(() => PARTY_SIGHTS.find((known) => known === lastSight?.sight && lastSight.moment === moment)
    ?? whereabouts(data, { moment, isKnown: (known) => memories[known] !== undefined, month: new Date().getMonth() }));
  const who = fieldText(data.nom_personnage);
  useEffect(() => { if (place) remember(place, who, moment); }, [place, who, moment]);
  return place ?? 'inn';
}
