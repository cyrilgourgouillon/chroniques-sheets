import {
  DICE_SET_FIELD, DICE_SETS, diceSetOf, type DiceSetId,
} from '@/features/dice/model';
import { inBothLanguages, t } from '@/shared/i18n';
import type { SheetData } from '@/shared/sheet/types';
import type { PaletteEntry } from './paletteTypes';
import { normalized } from './search';

/** The sets already found, to change dice without going through the settings. */
export const diceSetEntries = (data: SheetData, found: readonly DiceSetId[]): PaletteEntry[] => (found.length ? DICE_SETS : [])
  .filter(({ id }) => id !== diceSetOf(data) && (id === 'gems' || found.includes(id)))
  .map(({ id, nameKey }) => ({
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

const exactName = (value: string) => normalized(value).replaceAll('’', "'").trim();

/** Hidden until the exact translated name is typed, never suggested by a partial match. */
export const secretEntries = (input: string, found: readonly DiceSetId[]): PaletteEntry[] => DICE_SETS
  .filter(({ id, nameKey }) => id !== 'gems' && !found.includes(id) && exactName(input) === exactName(t(nameKey)))
  .map(({ id, nameKey }) => ({
    key: `unlock-dice-${id}`,
    icon: 'die',
    kind: t('diceSet'),
    title: t('unlockDice', { name: t(nameKey) }),
    rank: 0,
    actions: [{ id: 'run', label: t('paletteRun'), effect: { type: 'shell', command: 'unlock-dice', value: id } }],
  }));
