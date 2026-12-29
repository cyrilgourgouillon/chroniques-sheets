/** Dice rolling. Everything here is a plain value — no React, no storage. */

export const hasSheetReference = (expression: string) => /\{\{[^{}]*\}\}/.test(expression);

const D20 = 20;
/** More dice than this is a typo, not a roll — an expression asking for more is rejected. */
export const MAX_DICE_PER_ROLL = 40;

export type RollMode = 'normal' | 'avantage' | 'desavantage';
export type Critical = 'reussite' | 'echec';

export interface DiceGroup {
  count: number;
  sides: number;
  /** Only the highest or lowest dice of the group count, as in `4d6kh3`. */
  keep?: { rank: 'highest' | 'lowest'; count: number };
}

export interface DiceExpression {
  groups: DiceGroup[];
  modifier: number;
}

export interface RolledDie {
  sides: number;
  value: number;
  dropped: boolean;
  /** What it showed before it was thrown again, the oldest first. */
  former?: readonly number[];
}

export interface RolledDice {
  dice: RolledDie[];
  modifier: number;
  total: number;
}

/** Everything needed to roll, and to roll again. */
export interface RollRequest {
  /** Identifies the roll in the history and for screen readers. */
  label: string;
  /** Title of the result, shown before `formula`. Empty when the formula says it all. */
  'name': string;
  formula: string;
  expression: DiceExpression;
  mode?: RollMode;
  /** A roll initiated through a sheet action rather than a free expression. */
  fromSheet?: boolean;
  /** The damage of an attack: thrown with it, or offered once the attack has landed. */
  damage?: AttackDamage;
  /** What the roll has to reach. */
  target?: RollTarget;
  /** The same roll several times, in a single throw. */
  repeat?: number;
  /** The weapon that attacks, by its row: it may shoot something from the bag. */
  weapon?: number;
  weaponName?: string;
  /** The total is damage. */
  isDamage?: boolean;
  /** The part of the total that an earlier roll already dealt. */
  alreadyDealt?: number;
}

/** The difficulty of a check, or the armor class an attack aims at. */
export interface RollTarget {
  kind: 'difficulty' | 'armor';
  value: number;
}

/** One roll of a series. */
export interface Strike {
  result: RolledDice;
  critical: Critical | null;
  success?: boolean;
  damage?: RolledDice;
}

export interface AttackDamage {
  normal: RollRequest;
  critical: RollRequest;
  withAttack: boolean;
}

export interface Roll extends RolledDice {
  request: RollRequest;
  critical: Critical | null;
  /** Damage dice thrown together with the attack. */
  damage?: RolledDice & { label: string };
  /** The roll that completes this one, for the player to throw or not. */
  followUp?: RollRequest;
  /** Whether it reached its target, when it has one. */
  success?: boolean;
  /** Each roll of a series. The dice above are then those of the whole throw. */
  strikes?: Strike[];
  /** The roll that this one takes the place of, and the dice that were thrown since. */
  completes?: { roll: Roll; thrown: RolledDie[]; again?: ThrownAgain };
}

/** One of the dice of a roll was thrown again. */
export interface ThrownAgain {
  /** Where it was among them. */
  place: number;
  /** Where each die of the new roll was. Damage that has just been thrown was nowhere. */
  from: readonly (number | undefined)[];
}

/** Every die of a roll: those of the attack, then its damage. */
export const diceOf = ({ dice, damage }: Roll): RolledDie[] => [...dice, ...(damage?.dice ?? [])];

/** What falls on the table. */
export const thrownDice = (roll: Roll): RolledDie[] => roll.completes?.thrown ?? diceOf(roll);

/** What a natural 20 or a natural 1 has to say, once: thrown again beside it, another die does not make it start over. */
export const freshCritical = ({ critical, dice, completes }: Roll) => (
  !completes || dice.some((die) => !die.dropped && completes.thrown.includes(die)) ? critical : null
);

/** Uniform in 1..sides. */
export const rollDie = (sides: number) => Math.floor(Math.random() * sides) + 1;

const DICE_GROUP = /^(\d*)\s*d\s*(\d+)(?:\s*k([hl]?)\s*(\d*))?$/i;
/** The dice can come after numbers, as in `3+1d8`. */
const DICE_START = /^(?:-?\d+\s*[+-]\s*(?:\d+\s*[+-]\s*)*)?(?:\d*\s*d\s*\d|\d+\s*d\b)/i;

/** `other` is not an expression at all, `reference` names something the sheet does not have. */
export type DiceExpressionError = 'other' | 'invalid' | 'limit' | 'reference';

type DiceExpressionResult = { expression: DiceExpression } | { error: DiceExpressionError };

function readDiceGroup(term: string): DiceGroup | null {
  const match = DICE_GROUP.exec(term);
  if (!match) return null;
  const [, count, sides, rank, kept] = match;
  const group: DiceGroup = { count: Number(count || 1), sides: Number(sides) };
  if (rank !== undefined) group.keep = { rank: rank.toLowerCase() === 'l' ? 'lowest' : 'highest', count: Number(kept || 1) };
  return group;
}

const isValidGroup = ({ count, sides, keep }: DiceGroup) => count >= 1 && sides >= 1 && Number.isSafeInteger(sides)
  && (!keep || (keep.count >= 1 && keep.count <= count));

/**
 * Read additive dice groups and signed modifiers, such as `2d6+1d8+3` or `4d6kh3`. References to
 * the sheet are replaced beforehand by `withSheetValues`: one left here is unknown.
 */
export function readDiceExpression(input: string): DiceExpressionResult {
  const value = input.trim();
  if (hasSheetReference(value)) return { error: 'reference' };
  if (!DICE_START.test(value)) return { error: 'other' };

  const groups: DiceGroup[] = [];
  let modifier = 0;
  for (const [index, term] of value.split(/(?=[+-])/).entries()) {
    const group = readDiceGroup(term.trim().replace(/^\+\s*/, ''));
    if (group) {
      if (!isValidGroup(group)) return { error: 'invalid' };
      groups.push(group);
    } else {
      const flat = /^([+-]?)\s*(\d+)$/.exec(term.trim());
      if (!flat || (index > 0 && !flat[1]) || !Number.isSafeInteger(Number(flat[2]))) return { error: 'invalid' };
      modifier += (flat[1] === '-' ? -1 : 1) * Number(flat[2]);
      if (!Number.isSafeInteger(modifier)) return { error: 'invalid' };
    }
  }
  if (groups.reduce((sum, { count }) => sum + count, 0) > MAX_DICE_PER_ROLL) return { error: 'limit' };
  // Critical damage doubles the dice, and its total has to stay exact.
  const maximum = groups.reduce((sum, { count, sides }) => sum + 2 * count * sides, Math.max(0, modifier));
  return Number.isSafeInteger(maximum) ? { expression: { groups, modifier } } : { error: 'invalid' };
}

export function parseDiceExpression(input: string): DiceExpression | null {
  const result = readDiceExpression(input);
  return 'expression' in result ? result.expression : null;
}

const writeKeep = ({ keep }: DiceGroup) => (keep ? `k${keep.rank === 'highest' ? 'h' : 'l'}${keep.count}` : '');

/** The expression as a player types it: `2d6+1d8-1`. */
export function writeDiceExpression({ groups, modifier }: DiceExpression) {
  const dice = groups.map((group) => `${group.count}d${group.sides}${writeKeep(group)}`).join('+');
  if (!modifier) return dice;
  return `${dice}${modifier > 0 ? '+' : ''}${modifier}`;
}

const signed = (modifier: number, space = '') => `${modifier < 0 ? '−' : '+'}${space}${Math.abs(modifier)}`;

/** The expression as it reads on a result: `2d6 + d8 − 1`. */
export function formatDiceExpression({ groups, modifier }: DiceExpression) {
  const dice = groups.map((group) => `${group.count === 1 ? '' : group.count}d${group.sides}${writeKeep(group)}`);
  return `${dice.join(' + ')}${modifier ? ` ${signed(modifier, ' ')}` : ''}`;
}

/** Critical damage doubles the dice, never the modifier. */
export const doubleDice = ({ groups, modifier }: DiceExpression): DiceExpression => ({
  groups: groups.map(({ count, sides, keep }) => ({
    count: count * 2, sides, ...(keep ? { keep: { ...keep, count: keep.count * 2 } } : {}),
  })),
  modifier,
});

export const isSingleD20 = ({ count, sides, keep }: DiceGroup) => count === 1 && sides === D20 && !keep;

/** Advantage applies to a check: a roll with one d20, whatever is added to it. */
export const allowsAdvantage = ({ groups }: DiceExpression) => groups.filter(isSingleD20).length === 1;

/** Advantage throws the d20 twice and keeps one of them. */
export function applyMode(expression: DiceExpression, mode: RollMode): DiceExpression {
  if (mode === 'normal' || !allowsAdvantage(expression)) return expression;
  const rank = mode === 'avantage' ? 'highest' : 'lowest';
  return {
    ...expression,
    groups: expression.groups.map((group) => (isSingleD20(group) ? { count: 2, sides: D20, keep: { rank, count: 1 } } : group)),
  };
}

/**
 * Whether each die of a group is set aside. On a tie the first ones are kept, so the right number is always discarded.
 * The one that everybody is watching comes before them: it is never set aside for nothing.
 */
export function setAside({ keep }: DiceGroup, values: readonly number[], watched?: number): boolean[] {
  if (!keep) return values.map(() => false);
  const direction = keep.rank === 'highest' ? -1 : 1;
  const kept = new Set(values
    .map((value, index) => ({ value, index }))
    .sort((a, b) => direction * (a.value - b.value) || Number(b.index === watched) - Number(a.index === watched) || a.index - b.index)
    .slice(0, keep.count)
    .map(({ index }) => index));
  return values.map((_, index) => !kept.has(index));
}

function rollGroup(group: DiceGroup): RolledDie[] {
  const values = Array.from({ length: group.count }, () => rollDie(group.sides));
  const aside = setAside(group, values);
  return values.map((value, index) => ({ sides: group.sides, value, dropped: aside[index] }));
}

export const addUp = (dice: RolledDie[], modifier: number): RolledDice => ({
  dice, modifier, total: dice.reduce((sum, { value, dropped }) => sum + (dropped ? 0 : value), modifier),
});

const rollDice = ({ groups, modifier }: DiceExpression) => addUp(groups.flatMap(rollGroup), modifier);

/** A natural 20 or a natural 1 on a d20 — worth showing differently. */
export function criticalOf({ dice }: Pick<RolledDice, 'dice'>): Critical | null {
  const kept = dice.filter(({ dropped }) => !dropped);
  if (kept.length !== 1 || kept[0].sides !== D20) return null;
  if (kept[0].value === D20) return 'reussite';
  if (kept[0].value === 1) return 'echec';
  return null;
}

/**
 * A critical hit completes damage already thrown: the same dice again, on top of
 * what they gave.
 */
function completeCritical({ normal, critical }: AttackDamage, thrown: RolledDice): RollRequest {
  const expression = { groups: normal.expression.groups, modifier: thrown.total };
  return {
    ...critical, expression, formula: formatDiceExpression(expression), alreadyDealt: thrown.total,
  };
}

/** A natural 20 always hits and a natural 1 always misses, but only for an attack. */
function reachesTarget({ target }: RollRequest, { total }: RolledDice, critical: Critical | null) {
  if (!target) return undefined;
  if (target.kind === 'armor' && critical) return critical === 'reussite';
  return total >= target.value;
}

const together = (results: RolledDice[]): RolledDice => ({
  dice: results.flatMap(({ dice }) => dice), modifier: 0, total: results.reduce((sum, { total }) => sum + total, 0),
});

/**
 * An attack of a series comes with its damage: doubled on a critical hit, left out on a miss. What it has already dealt,
 * before one of its dice was thrown again, stays as long as it is still worth the same.
 */
export function readStrike(request: RollRequest, result: RolledDice, known?: Strike): Strike {
  const { damage } = request;
  const critical = criticalOf(result);
  const success = reachesTarget(request, result, critical);
  const isMissed = success === false || critical === 'echec';
  const dealt = known?.critical === critical ? known.damage : undefined;
  return {
    result, critical, success, damage: damage && !isMissed ? dealt ?? rollDice(damage[critical ? 'critical' : 'normal'].expression) : undefined,
  };
}

/** The whole series, once each of its attacks is read. */
export function seriesOf(request: RollRequest, strikes: Strike[]): Roll {
  const { damage } = request;
  const damages = strikes.flatMap((strike) => strike.damage ?? []);
  return {
    ...together(strikes.map(({ result }) => result)),
    request,
    critical: null,
    strikes,
    ...(damage && damages.length ? { damage: { ...together(damages), label: damage.normal.label } } : {}),
  };
}

const MAX_SERIES_DICE = 2 * MAX_DICE_PER_ROLL;
const diceCount = ({ groups }: DiceExpression) => groups.reduce((sum, { count }) => sum + count, 0);

/** Even if every attack is a critical hit, the dice have to fit on the table. */
export const canRepeat = ({ expression, mode = 'normal', damage }: RollRequest, count: number) => count >= 2
  && count * (diceCount(applyMode(expression, mode)) + (damage ? diceCount(damage.critical.expression) : 0)) <= MAX_SERIES_DICE;

/** What the dice say once they lie there: whether it is enough, and the damage that comes with it, unless it has already been thrown. */
export function readDice(request: RollRequest, attack: RolledDice, dealt?: RolledDice): Roll {
  const critical = criticalOf(attack);
  const success = reachesTarget(request, attack, critical);
  const roll: Roll = {
    ...attack, request, critical, ...(success === undefined ? {} : { success }),
  };
  const { damage } = request;
  // A miss deals no damage.
  if (!damage || success === false) return roll;

  if (damage.withAttack) {
    const { dice, modifier, total } = dealt ?? rollDice(damage.normal.expression);
    const thrown = { dice, modifier, total };
    return {
      ...roll,
      damage: { ...thrown, label: damage.normal.label },
      ...(roll.critical === 'reussite' ? { followUp: completeCritical(damage, thrown) } : {}),
    };
  }
  // A natural 1 misses: there is no damage to roll.
  if (roll.critical === 'echec') return roll;
  return { ...roll, followUp: roll.critical === 'reussite' ? damage.critical : damage.normal };
}

export function performRoll(request: RollRequest): Roll {
  const attack = () => rollDice(applyMode(request.expression, request.mode ?? 'normal'));
  if (request.repeat && request.repeat > 1) return seriesOf(request, Array.from({ length: request.repeat }, () => readStrike(request, attack())));
  return readDice(request, attack());
}

/** A d20 check against a bonus. */
export const checkRequest = (label: string, bonus = 0, mode: RollMode = 'normal'): RollRequest => ({
  label,
  fromSheet: true,
  name: label,
  formula: bonus ? signed(bonus) : '',
  expression: { groups: [{ count: 1, sides: D20 }], modifier: bonus },
  mode,
});

export interface ExpressionOptions {
  'name'?: string;
  /** Defaults to the name, or to the expression without one. */
  label?: string;
  mode?: RollMode;
  critical?: boolean;
  fromSheet?: boolean;
}

/** A typed expression such as the damage line of a weapon, or `null` when it cannot be read. */
export function expressionRequest(input: string, {
  name = '', label = name || input.trim(), mode = 'normal', critical = false, fromSheet = false,
}: ExpressionOptions = {}): RollRequest | null {
  const parsed = parseDiceExpression(input);
  if (!parsed) return null;
  const expression = critical ? doubleDice(parsed) : parsed;
  return {
    label, name, formula: formatDiceExpression(applyMode(expression, mode)), expression, mode, ...(fromSheet ? { fromSheet } : {}),
  };
}
