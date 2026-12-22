import { fieldInteger } from '@/shared/sheet/fieldText';
import { MAX_SPELL_LEVEL, PACT_SLOTS_BY_LEVEL, SPELL_SLOTS_BY_LEVEL } from '../data/spellSlotTable';
import { characterLevel, isFlagged } from '../../character/model/characterMath';
import { range } from '../../../shared/utils/range';
import type { SheetData } from '../../../shared/sheet/types';

export const spellSlotField = (spellLevel: number, slotIndex: number) => `emplacement_sort_${spellLevel}_${slotIndex + 1}`;
export const spellSlotOverrideField = (spellLevel: number) => `emplacements_sorts_niveau_${spellLevel}`;
export const PACT_MAGIC_FIELD = 'magie_pacte';

const spentSlots = (data: SheetData, spellLevel: number, total: number) => range(total)
  .filter((slotIndex) => isFlagged(data, spellSlotField(spellLevel, slotIndex))).length;

export const usesPactMagic = (data: SheetData) => isFlagged(data, PACT_MAGIC_FIELD);

const defaultSlots = (data: SheetData) => {
  const level = characterLevel(data);
  if (!usesPactMagic(data)) return SPELL_SLOTS_BY_LEVEL[level];
  const [count, slotLevel] = PACT_SLOTS_BY_LEVEL[level];
  return range(slotLevel).map((index) => (index === slotLevel - 1 ? count : 0));
};

/** One row per spell level, with how many slots the character has and has spent. */
export const spellSlotRows = (data: SheetData) => {
  const slots = defaultSlots(data);
  return range(MAX_SPELL_LEVEL).map((index) => {
    const spellLevel = index + 1;
    const override = data[spellSlotOverrideField(spellLevel)];
    const defaultTotal = slots[index] || 0;
    const total = override === undefined || override === ''
      ? defaultTotal
      : Math.max(0, Math.min(20, fieldInteger(override) || 0));
    return {
      spellLevel,
      total,
      defaultTotal,
      spent: spentSlots(data, spellLevel, total),
    };
  });
};

export const spendSpellSlot = (data: SheetData, level: number): SheetData => {
  const slot = spellSlotRows(data)[level - 1];
  if (!slot || slot.spent >= slot.total) return data;
  const field = range(slot.total)
    .map((index) => spellSlotField(level, index))
    .find((name) => !isFlagged(data, name));
  return field ? { ...data, [field]: 'true' } : data;
};
