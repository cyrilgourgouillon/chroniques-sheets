import { fieldInteger, fieldText } from '@/shared/sheet/fieldText';
import { concentrateOn } from '@/shared/sheet/model/concentration';
import { MAX_SPELL_LEVEL, PACT_SLOTS_BY_LEVEL, SPELL_SLOTS_BY_LEVEL } from '../data/spellSlotTable';
import { characterLevel, isFlagged } from '../../character/model/characterMath';
import { spendPart } from '../../character/model/turn';
import { normalized } from '../../../shared/utils/normalized';
import { range } from '../../../shared/utils/range';
import type { SheetData } from '../../../shared/sheet/types';
import { castingPart } from './castingTime';

export const spellSlotField = (spellLevel: number, slotIndex: number) => `emplacement_sort_${spellLevel}_${slotIndex + 1}`;
export const spellSlotOverrideField = (spellLevel: number) => `emplacements_sorts_niveau_${spellLevel}`;
export const PACT_MAGIC_FIELD = 'magie_pacte';
export const SLOT_PROGRESSION_FIELD = 'progression_sorts';

export const SLOT_PROGRESSIONS = ['full', 'half', 'third', 'pact'] as const;
export type SlotProgression = (typeof SLOT_PROGRESSIONS)[number];

const spentSlots = (data: SheetData, spellLevel: number, total: number) => range(total)
  .filter((slotIndex) => isFlagged(data, spellSlotField(spellLevel, slotIndex))).length;

export const usesPactMagic = (data: SheetData) => isFlagged(data, PACT_MAGIC_FIELD);

export function slotProgression(data: SheetData): SlotProgression {
  if (usesPactMagic(data)) return 'pact';
  const chosen = data[SLOT_PROGRESSION_FIELD];
  return chosen === 'half' || chosen === 'third' ? chosen : 'full';
}

export const withSlotProgression = (data: SheetData, progression: SlotProgression): SheetData => ({
  ...data, [PACT_MAGIC_FIELD]: String(progression === 'pact'), [SLOT_PROGRESSION_FIELD]: progression === 'pact' ? '' : progression,
});

/** By the start of the name of a class, in French or in English. */
const CLASS_PROGRESSIONS: readonly [name: RegExp, progression: SlotProgression][] = [
  [/^(?:paladin|rodeu|ranger|artific)/, 'half'],
  [/^(?:occultiste|warlock)/, 'pact'],
  [/^(?:magicien|wizard|clerc|cleric|pretre|druid|barde?$|ensorcel|sorcer)/, 'full'],
];
const THIRD_CASTERS = /chevalier occulte|eldritch knight|(?:escroc|filou|mystificat\w*) arcanique|arcane trickster/;

/** What the class of the character usually follows. Null when the sheet cannot tell, as with several classes. */
export function usualProgression(data: SheetData): SlotProgression | null {
  if (THIRD_CASTERS.test(normalized(fieldText(data.sous_classe)))) return 'third';
  const named = new Set(normalized(fieldText(data.classe)).split(/[^a-z]+/)
    .flatMap((word) => CLASS_PROGRESSIONS.filter(([name]) => name.test(word)).map(([, progression]) => progression)));
  return named.size === 1 ? [...named][0] : null;
}

/** The sheet counts as for a wizard, and this class would want something else. Nobody is asked twice, nor when the slots were typed by hand. */
export function advisedProgression(data: SheetData): Exclude<SlotProgression, 'full'> | null {
  const usual = usualProgression(data);
  const isSettled = usesPactMagic(data) || fieldText(data[SLOT_PROGRESSION_FIELD]) !== '' || range(MAX_SPELL_LEVEL).some((index) => fieldText(data[spellSlotOverrideField(index + 1)]).trim() !== '');
  return isSettled || usual === 'full' ? null : usual;
}

/** The level of the wizard who has as many slots. A paladin starts at once, as in the 2024 rules, and a third of magic at level 3. */
const CASTER_LEVELS: Record<'full' | 'half' | 'third', (level: number) => number> = {
  full: (level) => level,
  half: (level) => Math.ceil(level / 2),
  third: (level) => (level < 3 ? 0 : Math.ceil(level / 3)),
};

const defaultSlots = (data: SheetData) => {
  const level = characterLevel(data);
  const progression = slotProgression(data);
  if (progression !== 'pact') return SPELL_SLOTS_BY_LEVEL[CASTER_LEVELS[progression](level)];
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

/** The opposite: the last slot spent at this level comes back. */
export const restoreSpellSlot = (data: SheetData, level: number): SheetData => {
  const slot = spellSlotRows(data)[level - 1];
  if (!slot) return data;
  const field = range(slot.total)
    .map((index) => spellSlotField(level, index))
    .reverse()
    .find((name) => isFlagged(data, name));
  return field ? { ...data, [field]: 'false' } : data;
};

/** Casting takes a slot, its part of the turn, and the concentration of the character when the spell asks for it. */
export const castSpell = (data: SheetData, spell: { title: string; time: string; concentration: boolean }, level: number): SheetData => {
  const next = spendPart(spendSpellSlot(data, level), castingPart(spell.time));
  return spell.concentration ? concentrateOn(next, spell.title) : next;
};

/** The slot a spell takes: the lowest one left, from its own level up. */
export const slotForSpell = (data: SheetData, level: number) => spellSlotRows(data)
  .find(({ spellLevel, total, spent }) => spellLevel >= level && spent < total);
