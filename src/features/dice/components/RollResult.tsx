import type { ReactNode } from 'react';
import { t } from '@/shared/i18n';
import { formatModifier } from '@/shared/utils/formatModifier';
import type { Roll, RolledDice } from '../model/dice';
import { placeOfStrike } from '../model/reroll';
import { CRITICAL_LABELS, ROLL_MODES } from '../model/diceTypes';
import { successText, targetText } from '../model/rollText';
import DieShape, { dieShapeOf } from './DieShape';

/** What the small dice of a result do. A die is counted from those of the attack, as they lie in its roll. */
export interface DicePicker {
  onReroll: (place: number) => void;
  /** The mouse is on a die, or has left it. */
  onPoint?: (place?: number) => void;
  /** The dice on the table are buttons already: neither the keyboard nor a screen reader needs them twice. */
  isDouble?: boolean;
}

/** The dice that fell, the discarded ones faded, then the bonus. A die that was thrown again comes after what it showed before. */
export function FallenDice({
  dice, modifier, pick, first = 0,
}: Pick<RolledDice, 'dice' | 'modifier'> & { pick?: DicePicker; /** Where the first of them is in the roll. */ first?: number }) {
  const shown = dice.flatMap(({ former = [], ...die }, index) => [
    ...former.map((value) => ({
      ...die, value, dropped: true, place: undefined,
    })),
    { ...die, place: first + index },
  ]);
  return (
    <span className="fallen-dice">
      {shown.map(({
        sides, value, dropped, place,
      }, index) => {
        const look = { className: 'fallen-die', 'data-sides': dieShapeOf(sides), 'data-dropped': dropped || undefined };
        const face = (
          <>
            <DieShape sides={sides} />
            <b>{value}</b>
          </>
        );
        if (!pick || place === undefined) return <span key={index} {...look} title={`d${sides}`}>{face}</span>;
        const label = t('rerollThisDie', { sides, value });
        return (
          <button
            key={index}
            type="button"
            {...look}
            title={label}
            aria-label={label}
            tabIndex={pick.isDouble ? -1 : undefined}
            onClick={() => pick.onReroll(place)}
            // The result may come under a mouse that nobody moves: this is not aiming at it.
            onPointerMove={({ pointerType, movementX, movementY }) => { if (pointerType !== 'touch' && (movementX || movementY)) pick.onPoint?.(place); }}
            onPointerLeave={() => pick.onPoint?.()}
          >
            {face}
          </button>
        );
      })}
      {modifier !== 0 && <span>{formatModifier(modifier)}</span>}
    </span>
  );
}

function RollLine({
  label, result, critical, note, pick, first, children,
}: { label: string; result: RolledDice; critical?: string; note?: string; pick?: DicePicker; first?: number; children?: ReactNode }) {
  return (
    <div className="roll-line" data-critique={critical}>
      <span className="roll-label">
        {label}
        {note && <small>{note}</small>}
      </span>
      <strong>{result.total}</strong>
      <FallenDice dice={result.dice} modifier={result.modifier} pick={pick} first={first} />
      {children}
    </div>
  );
}

/** What was rolled, which dice fell, and the total. Damage thrown with an attack gets its own line. */
export default function RollResult({ roll, pick }: { roll: Roll; pick?: DicePicker }) {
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
        pick={pick}
        first={placeOfStrike(strikes, index).attack}
        critical={strike.critical ?? undefined}
        note={[
          target && strike.success !== undefined && successText(strike.success, target), strike.damage && t('strikeDamage', { total: strike.damage.total }),
        ].filter(Boolean).join(', ')}
      >
        {strike.damage && <FallenDice dice={strike.damage.dice} modifier={strike.damage.modifier} pick={pick} first={placeOfStrike(strikes, index).damage} />}
      </RollLine>
    ));
  }
  return (
    <>
      <RollLine label={request.label} result={roll} critical={critical ?? undefined} note={note} pick={pick} />
      {damage && <RollLine label={damage.label} result={damage} pick={pick} first={roll.dice.length} />}
    </>
  );
}
