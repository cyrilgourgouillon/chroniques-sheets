import type { ReactNode } from 'react';
import type { Roll, RolledDice } from '@chroniques/dice-core';
import { DEFAULT_DICE_SET, type DiceSetId } from '@chroniques/dice-3d';
import type { CardSide } from '@chroniques/dice-3d/throw';
import DieShape, { dieShapeOf } from './DieShape';
import SetEmblem from './SetEmblem';
import SetNumber from './SetNumber';
import { useSetColors } from './useSetColors';

/** What the small dice of a result do. A die is counted from those of the attack, as they lie in its roll. */
export interface DicePicker {
  label: (sides: number, value: number) => string;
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
        const look = {
          className: 'fallen-die', 'data-sides': dieShapeOf(sides), 'data-dropped': dropped || undefined, 'data-wide': value >= 100 || undefined,
        };
        const face = (
          <>
            <DieShape sides={sides} />
            <b>{value}</b>
          </>
        );
        if (!pick || place === undefined) return <span key={index} {...look} title={`d${sides}`}>{face}</span>;
        const label = pick.label(sides, value);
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
      {modifier !== 0 && <span>{modifier > 0 ? `+${modifier}` : `−${Math.abs(modifier)}`}</span>}
    </span>
  );
}

interface RollLineProps {
  label: string;
  total: number;
  detail?: Pick<RolledDice, 'dice' | 'modifier'>;
  note?: string;
  critical?: Roll['critical'];
  children?: ReactNode;
}

/** Compact, read-only presentation for a log. Older entries may only have a total. */
export function RollLine({
  label, total, detail, note, critical, children,
}: RollLineProps) {
  return (
    <span className="roll-line" data-critique={critical ?? undefined}>
      <span className="roll-label">
        {label}
        {note && <small>{note}</small>}
      </span>
      <strong>{total}</strong>
      {detail && <FallenDice dice={detail.dice} modifier={detail.modifier} />}
      {children}
    </span>
  );
}

function Total({
  label, result, set, pick, first,
}: { label?: string; result: RolledDice; set: DiceSetId; pick?: DicePicker; first?: number }) {
  const { total, dice, modifier } = result;
  return (
    <div>
      {label && <span>{label}</span>}
      <strong className="dice-flash-total" data-long={String(total).length > 3 || undefined}><SetNumber set={set} value={total} /></strong>
      <FallenDice dice={dice} modifier={modifier} pick={pick} first={first} />
    </div>
  );
}

export function CardTitle({ set, children, hidden }: { set: DiceSetId; children: ReactNode; hidden?: boolean }) {
  return (
    <header aria-hidden={hidden || undefined}>
      {set !== DEFAULT_DICE_SET && <SetEmblem set={set} />}
      {children}
    </header>
  );
}

interface RollCardProps {
  roll: Roll;
  set: DiceSetId;
  /** A floating result has a separate live announcement and sits above or below the dice. */
  side?: CardSide;
  note?: string;
  criticalTitle?: string;
  pick?: DicePicker;
  attackLabel?: string;
  damageLabel?: string;
  /** A series has its own breakdown in place of the usual totals. */
  series?: ReactNode;
  children?: ReactNode;
}

/** The same result in a sheet, a tray or a standalone roller. The host owns actions and wording. */
export function RollCard({
  roll, set, side, note, criticalTitle, pick, attackLabel, damageLabel, series, children,
}: RollCardProps) {
  const { request, critical, damage } = roll;
  const { light, dressCard } = useSetColors(set);
  const announced = !!side;
  const hidden = announced && (!pick || pick.isDouble);
  return (
    <div ref={dressCard} className="dice-flash-result" data-side={side ?? 'inline'} data-set={set} data-critique={critical ?? undefined} data-still={!side || undefined} style={light}>
      {critical && criticalTitle && (
        <div className="dice-critical-title" aria-hidden={announced || undefined}>
          <span>{criticalTitle}</span>
        </div>
      )}
      <div className="result-card">
        <CardTitle set={set} hidden={announced}>
          {request.name || request.formula}
          {note && <small>{note}</small>}
        </CardTitle>
        {series ? <div aria-hidden={hidden || undefined}>{series}</div> : (
          <div className="result-totals" aria-hidden={hidden || undefined}>
            <Total label={damage && attackLabel} result={roll} set={set} pick={pick} />
            {damage && <Total label={damageLabel} result={damage} set={set} pick={pick} first={roll.dice.length} />}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
