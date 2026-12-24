import { range } from '@/shared/utils/range';
import { fieldText } from './fieldText';
import { listRowCount, rowCountField } from './model/sheetRows';
import { COMPANIONS } from './sheetLists';
import type { SheetData } from './types';

/** As many as there is room for around the table. */
export const MAX_COMPANIONS = 8;
/** Long enough for any name, short enough for a card. */
const LONGEST = 60;

/** The field of a sheet that each column comes from. */
const fieldOf = (column: string) => (column === 'nom' ? 'nom_personnage' : column);
/** What one says of oneself at the table. The notes, the quests and the rest of the sheet stay at home. */
export const COMPANION_FIELDS: readonly string[] = COMPANIONS.fields.map(fieldOf);

/** A sheet with only what the others may know of it. */
export const introduced = (sheet: SheetData): SheetData => Object.fromEntries(COMPANION_FIELDS.flatMap((field) => {
  const text = fieldText(sheet[field]).trim().slice(0, LONGEST);
  return text ? [[field, text]] : [];
}));

export const nameOf = (sheet: SheetData) => fieldText(sheet.nom_personnage).trim();
const sameName = (one: SheetData, other: SheetData) => nameOf(one).localeCompare(nameOf(other), undefined, { sensitivity: 'base' }) === 0;
export const isSamePortrait = (one: SheetData, other: SheetData) => {
  const [first, second] = [introduced(one), introduced(other)];
  return COMPANION_FIELDS.every((field) => first[field] === second[field]);
};

/** The friends of a character, each as a small sheet, in the order in which they came. A name written twice in a file is only read once. */
export const readCompanions = (data: SheetData): SheetData[] => range(listRowCount(data, COMPANIONS))
  .map((row) => introduced(Object.fromEntries(COMPANIONS.fields.map((column) => [fieldOf(column), data[COMPANIONS.field(row, column)]]))))
  .filter((companion, index, all) => nameOf(companion) && all.findIndex((other) => sameName(other, companion)) === index)
  .slice(0, MAX_COMPANIONS);

function withCompanions(data: SheetData, companions: readonly SheetData[]): SheetData {
  const next = { ...data };
  range(listRowCount(data, COMPANIONS)).flatMap(COMPANIONS.rowFields).forEach((field) => delete next[field]);
  delete next[rowCountField(COMPANIONS)];
  companions.forEach((companion, row) => COMPANIONS.fields.forEach((column) => {
    const value = companion[fieldOf(column)];
    if (value) next[COMPANIONS.field(row, column)] = value;
  }));
  if (companions.length > COMPANIONS.defaultRows) next[rowCountField(COMPANIONS)] = String(companions.length);
  return next;
}

export const isKnown = (data: SheetData, sheet: SheetData) => readCompanions(data).some((companion) => sameName(companion, sheet));

/** Somebody sits down. Who was already there only changes clothes. */
export function withCompanion(data: SheetData, sheet: SheetData): SheetData {
  const [companions, newcomer] = [readCompanions(data), introduced(sheet)];
  const seat = companions.findIndex((companion) => sameName(companion, newcomer));
  if (seat < 0) return companions.length < MAX_COMPANIONS ? withCompanions(data, [...companions, newcomer]) : data;
  return withCompanions(data, companions.map((companion, index) => (index === seat ? newcomer : companion)));
}

export const withoutCompanion = (data: SheetData, seat: number): SheetData => withCompanions(data, readCompanions(data).filter((_, index) => index !== seat));
