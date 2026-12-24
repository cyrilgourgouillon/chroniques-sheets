import {
  allowsAdvantage, applyMode, formatDiceExpression, isSingleD20, readDice, rollDie, type Roll, type RolledDie, type RollMode,
} from './dice';

const D20 = 20;
export type ForgottenMode = Exclude<RollMode, 'normal'>;

/** Where the d20 of a check lies, or −1 when a second one has no place beside it. */
function placeOfD20({
  request: { expression, mode = 'normal' }, strikes, completes,
}: Roll) {
  if (mode !== 'normal' || strikes || completes || !allowsAdvantage(expression)) return -1;
  return expression.groups.slice(0, expression.groups.findIndex(isSingleD20)).reduce((sum, { count }) => sum + count, 0);
}

/** What may be remembered once the d20 has fallen. An advantage does nothing for a 20, nor a disadvantage against a 1. */
export function forgottenModes(roll: Roll): ForgottenMode[] {
  const value = roll.dice[placeOfD20(roll)]?.value;
  if (value === undefined) return [];
  return [...(value < D20 ? ['avantage'] as const : []), ...(value > 1 ? ['desavantage'] as const : [])];
}

/**
 * « Ah, j’avais l’avantage ! » A second d20 joins the first one, which stays as it fell, and so does the damage already
 * thrown. On a tie the new one counts: the die that everybody is looking at is never the one set aside for nothing.
 */
export function withSecondD20(roll: Roll, mode: ForgottenMode): Roll {
  const { request, dice, modifier } = roll;
  const place = placeOfD20(roll);
  const [first, value] = [dice[place].value, rollDie(D20)];
  const isKept = mode === 'avantage' ? value >= first : value <= first;
  const second: RolledDie = { sides: D20, value, dropped: !isKept };
  const isWritten = request.formula === formatDiceExpression(request.expression);
  const next = readDice(
    { ...request, mode, formula: isWritten ? formatDiceExpression(applyMode(request.expression, mode)) : request.formula },
    {
      dice: [...dice.slice(0, place), { ...dice[place], dropped: isKept }, second, ...dice.slice(place + 1)],
      modifier,
      total: roll.total + (isKept ? value - first : 0),
    },
    roll.damage,
  );
  // An attack that hits at last brings its damage with it.
  const thrown = [second, ...(roll.damage ? [] : next.damage?.dice ?? [])];
  return { ...next, completes: { roll, thrown } };
}
