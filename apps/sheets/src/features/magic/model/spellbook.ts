import { readyRollExpressions } from '@/features/dice/model';
import { fieldText } from '@/shared/sheet/fieldText';
import { filledRows } from '@/shared/sheet/rowLists';
import { SPELLS } from '@/shared/sheet/sheetLists';
import type { SheetData } from '@/shared/sheet/types';
import type { spellSlotRows } from './spellSlots';
import { isCantrip } from './spells';

export const SPELL_COMPONENTS = { verbale: 'verbal', somatique: 'somatic', materiel: 'material' } as const;

const text = (value: unknown) => fieldText(value).trim();

/** 0 for a cantrip, null when the sheet does not say. */
const spellLevel = (data: SheetData, row: number) => {
  if (isCantrip(data, row)) return 0;
  const level = Number(text(data[SPELLS.field(row, 'niveau')]) || NaN);
  return Number.isInteger(level) && level > 0 ? level : null;
};

/** The spells of the sheet, in the order the player gave them. */
export const knownSpells = (data: SheetData) => filledRows(data, 'sorts').map(({ row, title }) => ({
  row,
  title,
  level: spellLevel(data, row),
  time: text(data[SPELLS.field(row, 'temps')]),
  range: text(data[SPELLS.field(row, 'portee')]),
  concentration: data[SPELLS.field(row, 'concentration')] === 'true',
  ritual: data[SPELLS.field(row, 'rituel')] === 'true',
  /** Markdown. */
  description: fieldText(data[SPELLS.field(row, 'notes')]),
  rolls: readyRollExpressions(data, SPELLS.field(row, 'jets')),
}));

export type Spell = ReturnType<typeof knownSpells>[number];
type SpellSlots = ReturnType<typeof spellSlotRows>[number];

/** Spells next to the slots that cast them, cantrips first. A level is listed as soon as it has either. */
export function groupSpellsByLevel(spells: Spell[], slots: SpellSlots[]) {
  const levels = new Set([...spells.map(({ level }) => level), ...slots.map((slot) => slot.spellLevel)]);
  return [...levels]
    .sort((left, right) => (left ?? Infinity) - (right ?? Infinity))
    .map((level) => ({
      level,
      slots: slots.find((slot) => slot.spellLevel === level) ?? null,
      spells: spells.filter((spell) => spell.level === level),
    }));
}

const SPELLCASTING_FIELDS = ['caracteristique_incantation', 'modificateur_incantation', 'dd_sauvegarde', 'bonus_attaque_sort'];

/** Every sheet has default slots: only what the player entered tells that the character casts spells. */
export const castsSpells = (data: SheetData) => filledRows(data, 'sorts').length > 0
  || SPELLCASTING_FIELDS.some((field) => Boolean(text(data[field])))
  || Object.entries(data).some(([field, value]) => (/^emplacement_sort_\d+_\d+$/.test(field) && value === 'true')
    || (/^emplacements_sorts_niveau_\d+$/.test(field) && Boolean(text(value))));
