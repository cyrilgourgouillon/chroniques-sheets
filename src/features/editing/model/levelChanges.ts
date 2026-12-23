import {
  characterLevel, derivedSpellSaveDC, formatModifier, maxHitDice, proficiencyBonus,
} from '@/features/character/model';
import { castsSpells, spellSlotOverrideField, spellSlotRows } from '@/features/magic/model';
import { t } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import { readHitPoints } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import { compareSheets, type SheetComparison } from './compareSheets';

/** What a level changes by itself, before it is taken. */
export function levelChanges(data: SheetData, grown: SheetData): SheetComparison[] {
  const compare = compareSheets(data, grown);
  return [
    ...compare(t('level'), (sheet) => String(characterLevel(sheet))),
    ...compare(t('maximumHitPoints'), (sheet) => String(readHitPoints(sheet).maximum ?? '')),
    ...compare(t('hitPointsLabel'), (sheet) => String(readHitPoints(sheet).current)),
    ...compare(t('hitDice'), (sheet) => String(maxHitDice(sheet))),
    ...compare(t('proficiencyBonus'), (sheet) => formatModifier(proficiencyBonus(sheet))),
    ...(castsSpells(data) ? [
      ...(data.dd_sauvegarde ? [] : compare(t('spellSaveDc'), (sheet) => String(derivedSpellSaveDC(sheet)))),
      ...spellSlotRows(data).flatMap(({ spellLevel }) => compare(t('slotsOfLevel', { level: spellLevel }), (sheet) => String(spellSlotRows(sheet)[spellLevel - 1].total))),
    ] : []),
  ];
}

/** Slots typed by hand no longer follow the level. */
export const hasOwnSlots = (data: SheetData) => castsSpells(data)
  && spellSlotRows(data).some(({ spellLevel }) => fieldText(data[spellSlotOverrideField(spellLevel)]).trim() !== '');
