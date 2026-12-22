import { t } from '@/shared/i18n';
import { formatModifier } from '@/shared/utils/formatModifier';
import type { Roll, RolledDice } from '../model/dice';
import { CRITICAL_LABELS, ROLL_MODES } from '../model/diceTypes';
import { successText, targetText } from '../model/rollText';
import DieShape, { dieShapeOf } from './DieShape';

/** The dice that fell, the discarded ones faded, then the bonus. */
export function FallenDice({ dice, modifier }: Pick<RolledDice, 'dice' | 'modifier'>) {
  return (
    <span className="fallen-dice">
      {dice.map(({ sides, value, dropped }, index) => (
        <span key={index} className="fallen-die" data-sides={dieShapeOf(sides)} data-dropped={dropped || undefined} title={`d${sides}`}>
          <DieShape sides={sides} />
          <b>{value}</b>
        </span>
      ))}
      {modifier !== 0 && <span>{formatModifier(modifier)}</span>}
    </span>
  );
}

function RollLine({
  label, result, critical, note,
}: { label: string; result: RolledDice; critical?: string; note?: string }) {
  return (
    <div className="roll-line" data-critique={critical}>
      <span className="roll-label">
        {label}
        {note && <small>{note}</small>}
      </span>
      <strong>{result.total}</strong>
      <FallenDice dice={result.dice} modifier={result.modifier} />
    </div>
  );
}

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
        result={strike.result}
        critical={strike.critical ?? undefined}
        note={[
          target && strike.success !== undefined && successText(strike.success, target), strike.damage && t('strikeDamage', { total: strike.damage.total }),
        ].filter(Boolean).join(', ')}
      />
    ));
  }
  return (
    <>
      <RollLine label={request.label} result={roll} critical={critical ?? undefined} note={note} />
      {damage && <RollLine label={damage.label} result={damage} />}
    </>
  );
}
