import { currentRound, restOf } from '@/features/character/model';
import { namesDamage } from '@/features/combat/model';
import type { Roll } from '@/features/dice/model';
import { purseValue, readPurse } from '@/shared/sheet/currency';
import { readHitPoints, type SheetHistoryEntry } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';

const D20 = 20;

/** Everything that adds up over a session. */
const COUNTERS = [
  'rolls', 'd20Count', 'd20Total', 'triumphs', 'failures', 'damageDealt', 'damageTaken', 'healed', 'falls', 'slots', 'rounds', 'fights', 'copper', 'experience',
] as const;
export type Counter = (typeof COUNTERS)[number];
export const emptyCounters = () => Object.fromEntries(COUNTERS.map((counter) => [counter, 0])) as Record<Counter, number>;

/** What one roll or one change of the sheet brings. */
export type Contribution = Partial<Record<Counter, number>>;

export interface BestHit {
  total: number;
  /** The weapon or the spell. */
  source: string;
}

export interface SessionStats extends Record<Counter, number> {
  startedAt: number;
  updatedAt: number;
  bestHit: BestHit | null;
}

export const emptySession = (now: number): SessionStats => ({
  startedAt: now,
  updatedAt: now,
  bestHit: null,
  ...emptyCounters(),
});

export const isEmptyContribution = (contribution: Contribution) => Object.values(contribution).every((amount) => !amount);

/** Adds a contribution, or takes it back with a `sign` of −1. Only money and experience can go below nothing. */
export function withContribution<Counted extends Record<Counter, number>>(stats: Counted, contribution: Contribution, sign: 1 | -1 = 1): Counted {
  const next: Record<Counter, number> = { ...stats };
  COUNTERS.forEach((counter) => {
    const total = stats[counter] + sign * (contribution[counter] ?? 0);
    next[counter] = counter === 'copper' || counter === 'experience' ? total : Math.max(0, total);
  });
  return next as Counted;
}

/** `Épée · dégâts` → what is worth naming. */
const sourceOf = (label: string) => label.split(' · ')[0].trim();

/** The hardest blow of a roll, and all the damage it deals. */
function damageOf({
  request, total, damage, strikes, dice,
}: Roll): { dealt: number; best: number; source: string } | null {
  if (strikes) {
    const blows = strikes.flatMap((strike) => strike.damage?.total ?? []);
    return blows.length ? { dealt: blows.reduce((sum, blow) => sum + blow, 0), best: Math.max(...blows), source: request.weaponName ?? sourceOf(request.label) } : null;
  }
  if (damage) return { dealt: damage.total, best: damage.total, source: request.weaponName ?? sourceOf(damage.label) };
  // A d20 is a check, whatever its name says.
  const isDamage = request.isDamage || (namesDamage(request.label) && dice.every(({ sides }) => sides !== D20));
  // A critical hit completed afterwards counts again what the first dice gave.
  return isDamage ? { dealt: total - (request.alreadyDealt ?? 0), best: total, source: request.weaponName ?? sourceOf(request.label) } : null;
}

function worthOf(roll: Roll): Contribution & { bestHit?: BestHit } {
  const checks = roll.dice.filter(({ sides, dropped }) => sides === D20 && !dropped).map(({ value }) => value);
  const damage = damageOf(roll);
  return {
    rolls: 1,
    d20Count: checks.length,
    d20Total: checks.reduce((sum, value) => sum + value, 0),
    triumphs: checks.filter((value) => value === D20).length,
    failures: checks.filter((value) => value === 1).length,
    damageDealt: Math.max(0, damage?.dealt ?? 0),
    ...(damage && damage.best > 0 ? { bestHit: { total: damage.best, source: damage.source } } : {}),
  };
}

/** What the dice add to the session. A roll that completes another one, already counted, only adds what has changed. */
export function rollContribution(roll: Roll): Contribution & { bestHit?: BestHit } {
  if (!roll.completes) return worthOf(roll);
  const [{ bestHit, ...worth }, known] = [worthOf(roll), worthOf(roll.completes.roll)];
  const changes = Object.fromEntries(COUNTERS.map((counter) => [counter, (worth[counter] ?? 0) - (known[counter] ?? 0)]));
  return { ...changes, ...(bestHit ? { bestHit } : {}) };
}

const SPELL_SLOT = /^emplacement_sort_\d+_\d+$/;
const experience = (data: SheetData) => Number.parseInt(String(data.px ?? ''), 10) || 0;

/** What a change of the sheet adds to the session. A rest gives back, a level grows: neither is part of the fight. */
export function changeContribution({
  before, changes, mergeKey, label,
}: SheetHistoryEntry<SheetData>): Contribution {
  // A whole new sheet tells nothing of what happened.
  if (label || restOf(mergeKey)) return {};
  const after = { ...before };
  changes.forEach(({ field, after: value }) => { after[field] = value; });
  const [old, next] = [readHitPoints(before), readHitPoints(after)];
  const hasGrown = old.maximum !== next.maximum;
  const lost = hasGrown ? 0 : old.current + old.temporary - next.current - next.temporary;
  const [oldRound, round] = [currentRound(before), currentRound(after)];
  const slots = changes.filter(({ field }) => SPELL_SLOT.test(field)).reduce((sum, change) => sum + (change.after === 'true' ? 1 : -1), 0);
  return {
    damageTaken: Math.max(0, lost),
    healed: hasGrown ? 0 : Math.max(0, next.current - old.current),
    falls: old.current > 0 && next.current === 0 && next.maximum ? 1 : 0,
    slots,
    rounds: round !== null && round > (oldRound ?? 0) ? round - (oldRound ?? 0) : 0,
    fights: oldRound === null && round !== null ? 1 : 0,
    copper: purseValue(readPurse(after)) - purseValue(readPurse(before)),
    experience: experience(after) - experience(before),
  };
}
