import {
  allowsAdvantage, applyMode, expressionRequest, formatDiceExpression, MAX_DICE_PER_ROLL,
  parseDiceExpression, type DiceExpression, type RollMode,
} from '@chroniques/dice-core';

export const SIDES = [4, 6, 8, 10, 12, 20, 100];

export function readTray(text: string) {
  const expression = parseDiceExpression(text.replaceAll('−', '-'));
  return expression?.groups.length ? expression : null;
}

/** What a roll is recognized by: a percentile is thrown with d10s, and anything that is not in the set passes for a d20. */
export function biggestDie(text: string) {
  const sides = Math.max(0, ...(readTray(text)?.groups.map((group) => group.sides) ?? []));
  if (sides === 100) return 10;
  return SIDES.includes(sides) ? sides : 20;
}

export function prepare(text: string, mode: RollMode) {
  const expression = readTray(text);
  if (!expression) return null;
  const extra = mode !== 'normal' && allowsAdvantage(expression);
  const count = expression.groups.reduce((sum, group) => sum + group.count, 0);
  if (extra && count === MAX_DICE_PER_ROLL) return null;
  return expressionRequest(formatDiceExpression(expression).replaceAll('−', '-'), { mode: extra ? mode : 'normal' });
}

export function changeDie(current: DiceExpression | null, sides: number, step: number) {
  const groups = current?.groups.map((group) => ({ ...group })) ?? [];
  const match = groups.slice().reverse().find((group) => group.sides === sides);
  if (match) {
    match.count += step;
    if (match.keep && match.keep.count > match.count) match.keep = { ...match.keep, count: match.count };
  } else if (step > 0) groups.push({ count: 1, sides });
  const remaining = groups.filter((group) => group.count > 0);
  if (!remaining.length) return '';
  return formatDiceExpression({ groups: remaining, modifier: current?.modifier ?? 0 });
}

export const SIZE = { min: 50, max: 200, initial: 100 };

export function readSize(value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return SIZE.initial;
  return Math.max(SIZE.min, Math.min(SIZE.max, Math.round(value)));
}

/** Prepare the physical dice without drawing an outcome or touching the history. */
export function selection(text: string, mode: RollMode) {
  const request = prepare(text, mode);
  if (!request) return [];
  const { groups } = applyMode(request.expression, request.mode ?? 'normal');
  return groups.flatMap(({ sides, count }) => Array.from({ length: count }, () => sides));
}
