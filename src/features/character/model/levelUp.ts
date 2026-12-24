import { MAX_CHARACTER_LEVEL } from '@/shared/sheet/character';
import { fieldInteger, fieldText } from '@/shared/sheet/fieldText';
import { readHitPoints } from '@/shared/sheet/model/hitPoints';
import type { SheetData } from '@/shared/sheet/types';
import { normalized } from '@/shared/utils/normalized';
import { abilityModifier, characterLevel } from './characterMath';
import { withOneMoreDie } from './hitDice';

/** The experience each level asks for, from the second one. */
const EXPERIENCE_FOR_LEVEL = [
  300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000,
];

/** The level that this much experience gives, and what the next one asks for. Null at the last of them. */
export function levelOfExperience(experience: number) {
  const level = 1 + EXPERIENCE_FOR_LEVEL.filter((wanted) => experience >= wanted).length;
  return { level, from: EXPERIENCE_FOR_LEVEL[level - 2] ?? 0, next: EXPERIENCE_FOR_LEVEL[level - 1] ?? null };
}

export const nextLevel = (data: SheetData) => (characterLevel(data) < MAX_CHARACTER_LEVEL ? characterLevel(data) + 1 : null);

/** The experience written on the sheet is enough for the next level. */
export function hasEarnedLevel(data: SheetData) {
  const next = nextLevel(data);
  return next !== null && (fieldInteger(data.px) || 0) >= EXPERIENCE_FOR_LEVEL[next - 2];
}

/** What a hit die gives to those who would rather not roll it. */
export const averageHitDie = (sides: number) => sides / 2 + 1;

/** The die and the constitution. A level always gives at least 1 hit point. */
export const levelHitPoints = (data: SheetData, die: number) => Math.max(1, die + abilityModifier(data.constitution));

export function afterLevelUp(data: SheetData, { hitPoints, sides }: { hitPoints: number; sides: number }): SheetData {
  const next = nextLevel(data);
  if (next === null) return data;
  const { current, maximum } = readHitPoints(data);
  return {
    ...data,
    niveau: String(next),
    // Left empty, the hit points and the dice stay for the player to fill or for the sheet to work out.
    ...(maximum === null ? {} : { points_vie_max: String(maximum + hitPoints), points_vie_actuel: String(current + hitPoints) }),
    ...withOneMoreDie(data, sides),
  };
}

const IMPROVEMENT_LEVELS = [4, 8, 12, 16, 19];
const EXTRA_IMPROVEMENTS: readonly [levels: readonly number[], names: readonly string[]][] = [
  [[6, 14], ['guerrier', 'fighter']],
  [[10], ['roublard', 'rogue']],
];
const SUBCLASS_LEVEL = 3;

/** What the new level leaves for the player to choose. Two classes hide which one has grown: the player knows. */
export function levelChoices(data: SheetData) {
  const level = characterLevel(data);
  const className = normalized(fieldText(data.classe)).trim();
  const hasSeveralClasses = /[/+,&\d]/.test(className);
  const extra = EXTRA_IMPROVEMENTS.find(([, names]) => names.some((name) => className.startsWith(name)))?.[0] ?? [];
  return {
    improvement: hasSeveralClasses || [...IMPROVEMENT_LEVELS, ...extra].includes(level),
    hasSeveralClasses,
    subclass: level >= SUBCLASS_LEVEL && !fieldText(data.sous_classe).trim(),
  };
}
