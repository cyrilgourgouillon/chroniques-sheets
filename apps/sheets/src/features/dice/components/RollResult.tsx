import { t } from '@/shared/i18n';
import type { Roll } from '@chroniques/dice-core';
import { FallenDice, RollLine } from '@chroniques/dice-react';
import { CRITICAL_LABELS, ROLL_MODES } from '../model/diceTypes';
import { successText, targetText } from '../model/rollText';

/** What was rolled, which dice fell, and the total. Damage thrown with an attack gets its own line. */
export default function RollResult({ roll }: { roll: Roll }) {
  const {
    request, critical, damage, success, strikes,
  } = roll;
  const { target } = request;
  const mode = ROLL_MODES.find(({ value }) => value === request.mode && value !== 'normal');
  const note = [
    mode && t(mode.labelKey),
    target && targetText(target),
    target && success !== undefined && successText(success, target),
    critical && t(CRITICAL_LABELS[critical]),
  ].filter(Boolean).join(', ');
  if (strikes) {
    return strikes.map((strike, index) => (
      <RollLine
        key={index}
        label={`${request.label} (${index + 1})`}
        total={strike.result.total}
        detail={strike.result}
        critical={strike.critical ?? undefined}
        note={[
          target && strike.success !== undefined && successText(strike.success, target), strike.damage && t('strikeDamage', { total: strike.damage.total }),
        ].filter(Boolean).join(', ')}
      >
        {strike.damage && <FallenDice dice={strike.damage.dice} modifier={strike.damage.modifier} />}
      </RollLine>
    ));
  }
  return (
    <>
      <RollLine label={request.label} total={roll.total} detail={roll} critical={critical} note={note} />
      {damage && <RollLine label={damage.label} total={damage.total} detail={damage} />}
    </>
  );
}
