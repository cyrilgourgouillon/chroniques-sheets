import {
  DICE_SET_FIELD, DICE_SETS, diceSetOf, hasRandomDice, RANDOM_DICE, type DiceSetId,
} from '@/features/dice/model';
import { inBothLanguages, t } from '@/shared/i18n';
import type { SheetData } from '@/shared/sheet/types';
import type { PaletteEntry } from './paletteTypes';

/** The sets already found, to change dice without going through the settings, or whichever comes. The others are never named here. */
export function diceSetEntries(data: SheetData, found: readonly DiceSetId[]): PaletteEntry[] {
  if (!found.length) return [];
  const isRandom = hasRandomDice(data);
  return [
    ...DICE_SETS.filter(({ id }) => (isRandom || id !== diceSetOf(data)) && (id === 'gems' || found.includes(id))),
    ...(isRandom ? [] : [{ id: RANDOM_DICE, nameKey: 'randomDice' as const }]),
  ].map(({ id, nameKey }) => ({
    key: `dice-set-${id}`,
    icon: 'die',
    kind: t('diceSet'),
    title: t('diceSetNamed', { name: t(nameKey) }),
    words: `${inBothLanguages(nameKey)} ${inBothLanguages('diceSet')}`,
    rank: 14,
    actions: [{
      id: 'apply', label: t('paletteApply'), effect: { type: 'change', change: (sheet) => ({ ...sheet, [DICE_SET_FIELD]: id }), message: t('diceSetNamed', { name: t(nameKey) }) },
    }],
  }));
}
