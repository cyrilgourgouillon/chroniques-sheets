import {
  addUp, applyMode, diceOf, readDice, readStrike, rollDie, seriesOf, setAside, type DiceExpression, type Roll, type RolledDice, type Strike,
} from './dice';

/** The same dice, one of which has another value. The others of its group may take its place, or leave it to it. */
function withDieAgain({ groups }: DiceExpression, { dice, modifier }: RolledDice, place: number): RolledDice {
  let start = 0;
  return addUp(groups.flatMap((group) => {
    const own = dice.slice(start, start + group.count);
    const again = place - start;
    start += group.count;
    if (again < 0 || again >= own.length) return own;
    const values = own.map(({ value }, index) => (index === again ? rollDie(group.sides) : value));
    const aside = setAside(group, values, again);
    return own.map((die, index) => ({
      ...die, value: values[index], dropped: aside[index], ...(index === again ? { former: [...(die.former ?? []), die.value] } : {}),
    }));
  }), modifier);
}

/** Where the dice of an attack of a series start in its roll, and those of its damage. */
export function placeOfStrike(strikes: readonly Strike[], index: number) {
  const count = (list: readonly Strike[], part: 'result' | 'damage') => list.reduce((sum, strike) => sum + (strike[part]?.dice.length ?? 0), 0);
  const before = strikes.slice(0, index);
  return { attack: count(before, 'result'), damage: count(strikes, 'result') + count(before, 'damage') };
}

/**
 * One die is thrown again, for a reason that the table knows: the two-handed sword of a fighter, a halfling, luck. The
 * others stay as they fell. `place` counts the dice of the attack, then those of the damage. An attack that hits at last
 * brings its damage with it, and one that misses in the end takes it away.
 */
export function withReroll(roll: Roll, place: number): Roll {
  const { request, strikes } = roll;
  const hits: Strike[] = strikes ?? [{ result: addUp(roll.dice, roll.modifier), critical: roll.critical, damage: roll.damage }];
  const parts = [
    ...hits.map(({ result }, hit) => ({ hit, isDamage: false, length: result.dice.length })),
    ...hits.map(({ damage }, hit) => ({ hit, isDamage: true, length: damage?.dice.length ?? 0 })),
  ];
  let left = place;
  const part = parts.find(({ length }) => {
    if (left < length) return true;
    left -= length;
    return false;
  });
  if (!part) return roll;

  const known = hits.map((hit, index): Strike => {
    if (index !== part.hit) return hit;
    if (!part.isDamage) return { ...hit, result: withDieAgain(applyMode(request.expression, request.mode ?? 'normal'), hit.result, left) };
    // Outside a series, the dice that a critical hit doubles are thrown afterwards.
    const dealt = request.damage?.[strikes && hit.critical ? 'critical' : 'normal'];
    return dealt && hit.damage ? { ...hit, damage: withDieAgain(dealt.expression, hit.damage, left) } : hit;
  });
  const next = strikes
    ? seriesOf(request, known.map((hit, index) => (index === part.hit ? readStrike(request, hit.result, hit) : hit)))
    : readDice(request, known[0].result, known[0].damage);

  let start = roll.dice.length;
  const from = [...roll.dice.keys(), ...(next.strikes ?? [next]).flatMap(({ damage }, index) => {
    const first = start;
    start += hits[index].damage?.dice.length ?? 0;
    const isKnown = damage?.dice === known[index].damage?.dice;
    return damage?.dice.map((_, die) => (isKnown ? first + die : undefined)) ?? [];
  })];
  const thrown = diceOf(next).filter((_, index) => from[index] === undefined || from[index] === place);
  return { ...next, completes: { roll, thrown, again: { place, from } } };
}
