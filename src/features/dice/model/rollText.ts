import { t } from '@/shared/i18n';
import { MAX_DICE_PER_ROLL, type DiceExpressionError, type Roll } from './dice';
import { CRITICAL_LABELS } from './diceTypes';

/** The result as screen readers announce it. */
export function announceRoll({
  request, total, critical, damage,
}: Roll) {
  return [
    t('rollAnnouncement', { label: request.label, total }),
    critical && t(CRITICAL_LABELS[critical]),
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
