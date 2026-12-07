/** Dice rolling. Everything here is a plain value — no React, no storage. */

const D20 = 20;
/** More dice than this is a typo, not a roll — an expression asking for more is rejected. */
export const MAX_DICE_PER_ROLL = 20;

/** Uniform in 1..sides. */
export const rollDie = (sides) => Math.floor(Math.random() * sides) + 1;

const sum = (numbers) => numbers.reduce((total, value) => total + value, 0);

const total = (dice, modifier) => sum(dice) + modifier;

/**
 * A plain roll of `count` dice, e.g. the tray's buttons.
 * Returns the shape every roll shares: `{ label, dice, kept, modifier, total }`.
 */
export const rollDice = (sides: number, count = 1, { label }: { label?: string } = {}) => {
  const dice = Array.from({ length: Math.min(count, MAX_DICE_PER_ROLL) }, () => rollDie(sides));
  return {
    label: label || `${dice.length}d${sides}`,
    sides,
    dice,
    kept: dice,
    modifier: 0,
    total: sum(dice),
  };
};

/**
 * A d20 check against a bonus, honouring advantage: both dice are kept in
 * `dice` so the log can show the one that was dropped.
 */
export const rollCheck = ({ label, bonus = 0, mode = 'normal' }) => {
  const twice = mode === 'avantage' || mode === 'desavantage';
  const dice = twice ? [rollDie(D20), rollDie(D20)] : [rollDie(D20)];
  const kept = [mode === 'desavantage' ? Math.min(...dice) : Math.max(...dice)];

  return {
    label, sides: D20, mode, dice, kept, modifier: bonus, total: total(kept, bonus),
  };
};

const DICE_GROUP = /^(\d*)\s*d\s*(\d+)$/i;
const DICE_START = /^(?:\d*\s*d\s*\d|\d+\s*d\b)/i;

type DiceGroup = { count: number; sides: number };
type DiceExpression = { groups: DiceGroup[]; modifier: number };
type DiceExpressionResult = { expression: DiceExpression } | { error: 'other' | 'invalid' | 'limit' };

/** Read additive dice groups and signed integer modifiers, with one limit for the entire roll. */
export function readDiceExpression(input: string): DiceExpressionResult {
  const value = input.trim();
  if (!DICE_START.test(value)) return { error: 'other' };

  const groups: DiceGroup[] = [];
  let modifier = 0;
  let diceCount = 0;
  let maximum = 0;
  for (const [index, term] of value.split(/(?=[+-])/).entries()) {
    const group = DICE_GROUP.exec(term.trim().replace(/^\+\s*/, ''));
    if (group) {
      const count = Number(group[1] || 1);
      const sides = Number(group[2]);
      if (count < 1 || sides < 1 || !Number.isSafeInteger(sides)) return { error: 'invalid' };
      groups.push({ count, sides });
      diceCount += count;
      maximum += count * sides;
    } else {
      const flat = /^([+-])\s*(\d+)$/.exec(term.trim());
      if (!flat || index === 0 || !Number.isSafeInteger(Number(flat[2]))) return { error: 'invalid' };
      modifier += (flat[1] === '-' ? -1 : 1) * Number(flat[2]);
      if (!Number.isSafeInteger(modifier)) return { error: 'invalid' };
    }
  }
  if (diceCount > MAX_DICE_PER_ROLL) return { error: 'limit' };
  if (!Number.isSafeInteger(maximum + Math.max(0, modifier))) return { error: 'invalid' };
  return { expression: { groups, modifier } };
}

export function parseDiceExpression(input: string): DiceExpression | null {
  const result = readDiceExpression(input);
  return 'expression' in result ? result.expression : null;
}

/** Rolls a typed expression such as the damage line of a weapon. */
export const rollExpression = (input, label = input.trim()) => {
  const parsed = parseDiceExpression(input);
  if (!parsed) return null;

  const { groups, modifier } = parsed;
  const dieSides = groups.flatMap(({ count, sides }) => Array<number>(count).fill(sides));
  const dice = dieSides.map(rollDie);
  return {
    label,
    sides: groups.length === 1 ? groups[0].sides : undefined,
    ...(groups.length > 1 ? { dieSides } : {}),
    dice,
    kept: dice,
    modifier,
    total: total(dice, modifier),
  };
};

/**
 * A plausible total for the tumbling animation: the same dice as `roll`, thrown
 * again, so the number that flickers has the right magnitude.
 */
export const randomTotalLike = (roll) => roll.kept.reduce(
  (running, _, index) => running + rollDie(roll.dieSides?.[index] ?? roll.sides),
  roll.modifier,
);

/** Delays between tumbles, slowing down like a die losing momentum. */
export const TUMBLE_DELAYS_MS = [45, 45, 50, 55, 65, 80, 100, 130, 175, 230];

/** A natural 20 or a natural 1 on a d20 — worth showing differently. */
export const criticalOf = (roll) => {
  if (roll.sides !== D20 || roll.kept.length !== 1) return null;
  if (roll.kept[0] === D20) return 'reussite';
  if (roll.kept[0] === 1) return 'echec';
  return null;
};
