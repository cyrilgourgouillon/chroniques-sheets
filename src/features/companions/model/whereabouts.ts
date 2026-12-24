import { PARTY_SIGHTS, scramble, type PartySight } from '@/features/appearance/pixels/sights';
import { currentRound, exhaustionLevel, hasInspiration } from '@/features/character/model';
import { diceSetOf, hasRandomDice } from '@/features/dice/model';
import { readCompanions } from '@/shared/sheet/companions';
import { fieldText } from '@/shared/sheet/fieldText';
import { readHitPoints } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';

/** The bench is full, the character included: that many friends. */
const FULL_BENCH = 4;
/** Once a place has been seen, it only comes back from time to time. */
const AGAIN = 1 / 3;
const SNOWY_EVENING = 1 / 4;
const WINTER = [11, 0, 1];

/** This moment of the game. Opened again before anything has happened, the window shows the same place. */
export const momentOf = (data: SheetData, nights: number) => ['party', data.nom_personnage, data.points_vie_actuel, data.des_vie, data.px, data.tour, data.epuisement, data.jeu_de_des, nights, readCompanions(data).length].map(fieldText).join('|');

/** How likely each place is, from 0 to 1. What the character goes through leads there, not chance: the first time is never missed. */
function oddsOf(data: SheetData, isKnown: (place: PartySight) => boolean, month: number): Record<PartySight, number> {
  const isFighting = currentRound(data) !== null;
  const { current, maximum } = readHitPoints(data);
  const isFilled = Boolean(maximum) && fieldText(data.points_vie_actuel).trim() !== '';
  const often = (place: PartySight, isThere: boolean) => {
    if (!isThere || isFighting) return 0;
    return isKnown(place) ? AGAIN : 1;
  };
  const inHand = hasRandomDice(data) ? null : diceSetOf(data);
  return {
    // A large party that fights sees one or the other.
    peak: isFighting && readCompanions(data).length >= FULL_BENCH ? 1 - Number(isKnown('peak')) / 2 : 0,
    dungeon: isFighting ? 1 : 0,
    bivouac: often('bivouac', isFilled && current <= (maximum ?? 0) / 2),
    village: often('village', isFilled && current >= (maximum ?? 0) && hasInspiration(data)),
    baths: often('baths', exhaustionLevel(data) > 0),
    totality: often('totality', inHand === 'eclipse'),
    snow: often('snow', inHand === 'frost') || (WINTER.includes(month) && !isFighting ? SNOWY_EVENING : 0),
  };
}

/** Where the party is tonight. What nobody has seen yet comes first, then the rarest. Null for the inn. */
export function whereabouts(data: SheetData, { moment, isKnown, month }: { moment: string; isKnown: (place: PartySight) => boolean; month: number }): PartySight | null {
  if (!readCompanions(data).length) return null;
  const odds = oddsOf(data, isKnown, month);
  const rarestFirst = [...PARTY_SIGHTS].reverse().sort((one, other) => Number(isKnown(one)) - Number(isKnown(other)));
  return rarestFirst.find((place) => scramble(`${place}|${moment}`) < odds[place]) ?? null;
}
