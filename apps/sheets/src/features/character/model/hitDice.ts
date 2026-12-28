import type { SheetData } from '../../../shared/sheet/types';
import { fieldInteger } from '../../../shared/sheet/fieldText';
import { abilityModifier, characterLevel } from './characterMath';

export const HIT_DIE_FIELD = 'des_vie_type';
export const HIT_DIE_SIZES = [6, 8, 10, 12] as const;

/** Hit die of each class, by the start of its French or English name. */
const CLASS_HIT_DICE: readonly [sides: number, names: readonly string[]][] = [
  [12, ['barbar']],
  [10, ['guerrier', 'fighter', 'paladin', 'rodeur', 'ranger']],
  [6, ['magicien', 'wizard', 'ensorceleu', 'sorcerer']],
];
const DEFAULT_HIT_DIE = 8;

const plain = (value: unknown) => String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').trim()
  .toLowerCase();

/** Dice typed with their size, as in `3d8` or, for two classes, `3d8+2d10`. */
const readGroups = (value: unknown) => Array.from(plain(value).matchAll(/(\d+)\s*d\s*(\d+)/g), (match) => ({
  text: match[0], count: Number(match[1]), sides: Number(match[2]),
}));

const readCount = (value: unknown) => {
  const groups = readGroups(value);
  if (groups.length) return groups.reduce((sum, { count }) => sum + count, 0);
  const parsed = fieldInteger(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : null;
};

const isHitDie = (sides: number) => HIT_DIE_SIZES.some((size) => size === sides);

/** The die the player chose, the first one left when they are typed with their size, or the one of the class. */
export function hitDieSides(data: SheetData): number {
  const typed = readGroups(data.des_vie || data.des_vie_max).filter(({ count, sides }) => count > 0 && isHitDie(sides));
  const chosen = Number(data[HIT_DIE_FIELD]);
  if (isHitDie(chosen) && (!typed.length || typed.some(({ sides }) => sides === chosen))) return chosen;
  if (typed.length) return typed[0].sides;
  const className = plain(data.classe);
  return CLASS_HIT_DICE.find(([, names]) => names.some((name) => className.startsWith(name)))?.[0] ?? DEFAULT_HIT_DIE;
}

/** One hit die per level, unless the sheet says otherwise. */
export const maxHitDice = (data: SheetData) => readCount(data.des_vie_max) ?? characterLevel(data);
export const remainingHitDice = (data: SheetData) => readCount(data.des_vie) ?? maxHitDice(data);

export const hitDieExpression = (data: SheetData) => {
  const constitution = abilityModifier(data.constitution);
  return `1d${hitDieSides(data)}${constitution < 0 ? '' : '+'}${constitution}`;
};

/** The field with one die less, in the notation the player uses. */
function spendOne(data: SheetData) {
  const written = plain(data.des_vie || data.des_vie_max);
  const sides = hitDieSides(data);
  const group = readGroups(written).find((candidate) => candidate.count > 0 && candidate.sides === sides);
  if (group) return written.replace(group.text, `${group.count - 1}d${group.sides}`);
  return String(remainingHitDice(data) - 1);
}

/** The dice of one more level, in the notation the player uses. Left empty, they already follow the level. */
export function withOneMoreDie(data: SheetData, sides: number): SheetData {
  const grown = (value: unknown) => {
    const written = plain(value);
    const groups = readGroups(written);
    const group = groups.find((candidate) => candidate.sides === sides);
    if (group) return written.replace(group.text, `${group.count + 1}d${sides}`);
    return groups.length ? `${written}+1d${sides}` : String((readCount(value) ?? 0) + 1);
  };
  return Object.fromEntries(['des_vie', 'des_vie_max'].filter((field) => plain(data[field])).map((field) => [field, grown(data[field])]));
}

/** Spends one die and heals at least 1 hit point, never above the maximum. */
export function afterHitDie(data: SheetData, rolled: number): SheetData {
  if (!remainingHitDice(data)) return data;
  const current = Math.max(0, fieldInteger(data.points_vie_actuel) || 0);
  const maximum = fieldInteger(data.points_vie_max);
  const healed = current + Math.max(1, rolled);
  return {
    ...data,
    des_vie: spendOne(data),
    // Hit points already above the maximum stay where they are.
    points_vie_actuel: String(Number.isFinite(maximum) ? Math.max(current, Math.min(maximum, healed)) : healed),
  };
}
