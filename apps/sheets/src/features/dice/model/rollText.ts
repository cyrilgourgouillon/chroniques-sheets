import { t } from '@/shared/i18n';
import {
  MAX_DICE_PER_ROLL, type DiceExpressionError, type Roll, type RollTarget, type Strike,
} from '@chroniques/dice-core';
import { CRITICAL_LABELS } from './diceTypes';

/** `DD 15`, `CA 14`. */
export const targetText = ({ kind, value }: RollTarget) => t(kind === 'armor' ? 'armorTarget' : 'difficultyTarget', { value });

/** Whether it was enough, in the words of an attack or of a check. */
export function successText(success: boolean, target: RollTarget) {
  if (target.kind === 'armor') return t(success ? 'attackHits' : 'attackMisses');
  return t(success ? 'checkSucceeds' : 'checkFails');
}

const announceStrike = ({
  result, critical, success, damage,
}: Strike, target?: RollTarget) => [
  result.total,
  critical && t(CRITICAL_LABELS[critical]),
  target && success !== undefined && successText(success, target),
  damage && t('strikeDamage', { total: damage.total }),
].filter(Boolean).join(', ');

/** The result as screen readers announce it. */
export function announceRoll({
  request, total, critical, damage, success, strikes,
}: Roll) {
  const { label, target } = request;
  if (strikes) return t('rollAnnouncement', { label, total: strikes.map((strike) => announceStrike(strike, target)).join(' ; ') });
  return [
    t('rollAnnouncement', { label, total }),
    critical && t(CRITICAL_LABELS[critical]),
    target && success !== undefined && successText(success, target),
    damage && t('rollAnnouncement', { label: damage.label, total: damage.total }),
  ].filter(Boolean).join(', ');
}

/** What the roll that completes an attack does. */
export function followUpLabel({ request, critical }: Roll) {
  if (request.damage?.withAttack) return t('completeCriticalDamage');
  return t(critical === 'reussite' ? 'rollCriticalDamage' : 'rollDamage');
}

/** Why an expression cannot be thrown, and what to type instead. */
export function expressionErrorText(error: DiceExpressionError) {
  if (error === 'limit') return t('diceExpressionLimit', { max: MAX_DICE_PER_ROLL });
  return t(error === 'reference' ? 'diceExpressionReference' : 'diceExpressionInvalid');
}
