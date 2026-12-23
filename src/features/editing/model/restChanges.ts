import {
  characterStates, DEATH_SAVE_FAILURE, DEATH_SAVE_SUCCESS, deathSaveMarks, exhaustionLevel, maxHitDice, remainingHitDice,
} from '@/features/character/model';
import { spellSlotRows } from '@/features/magic/model';
import { t } from '@/shared/i18n';
import {
  CONCENTRATION_STATE, concentrationSpell, listRowCount, readHitPoints,
} from '@/shared/sheet/model';
import { classFeatureUsage } from '@/shared/sheet/model/classFeatureUsage';
import { rowTitleField } from '@/shared/sheet/rowLists';
import { CLASS_FEATURES } from '@/shared/sheet/sheetLists';
import type { SheetData } from '@/shared/sheet/types';
import { fieldText } from '@/shared/sheet/fieldText';
import { range } from '@/shared/utils/range';
import { compareSheets, type SheetComparison } from './compareSheets';

/** What a rest gives back, before it is taken. */
export function restChanges(data: SheetData, rested: SheetData): SheetComparison[] {
  const compare = compareSheets(data, rested);
  const slotsLeft = (level: number) => (sheet: SheetData) => {
    const { total, spent } = spellSlotRows(sheet)[level - 1];
    return `${total - spent} / ${total}`;
  };
  return [
    ...compare(t('hitPointsLabel'), (sheet) => String(readHitPoints(sheet).current)),
    ...compare(t('temporaryHitPoints'), (sheet) => String(readHitPoints(sheet).temporary)),
    ...compare(t('hitDice'), (sheet) => `${remainingHitDice(sheet)} / ${maxHitDice(sheet)}`),
    ...spellSlotRows(data).flatMap(({ spellLevel }) => compare(t('slotsOfLevel', { level: spellLevel }), slotsLeft(spellLevel))),
    ...range(listRowCount(data, CLASS_FEATURES)).flatMap((row) => compare(fieldText(data[rowTitleField('capacites', row)]).trim() || t('untitled'), (sheet) => {
      const usage = classFeatureUsage(sheet, row);
      return usage ? `${usage.remaining} / ${usage.maximum}` : '';
    })),
    ...compare(t('exhaustion'), (sheet) => String(exhaustionLevel(sheet))),
    ...compare(t('states'), (sheet) => characterStates(sheet).filter(({ id }) => id !== CONCENTRATION_STATE && id !== 'exhaustion').map(({ label }) => label).join(', ') || t('none')),
    ...compare(t('concentration'), (sheet) => concentrationSpell(sheet) || t('none')),
    ...compare(t('restSaveSuccesses'), (sheet) => String(deathSaveMarks(sheet, DEATH_SAVE_SUCCESS))),
    ...compare(t('restSaveFailures'), (sheet) => String(deathSaveMarks(sheet, DEATH_SAVE_FAILURE))),
  ];
}
