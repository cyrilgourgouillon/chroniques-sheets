import type { ReactNode } from 'react';
import { t } from '@/shared/i18n';
import RollDice from './RollDice';
import type { Roll, RolledDice } from '../model/dice';
import { CRITICAL_LABELS, ROLL_MODES } from '../model/diceTypes';

function RollLine({
  label, result, critical, note,
}: { label: string; result: RolledDice; critical?: string; note?: ReactNode }) {
  return (
    <div className="roll" data-critique={critical}>
      <div className="roll-breakdown">
        <span className="roll-label">{label}</span>
        <RollDice dice={result.dice} modifier={result.modifier} />
        {note && <span className="roll-note">{note}</span>}
      </div>
      <span className="roll-total" data-wide={String(result.total).length > 5 || undefined}>{result.total}</span>
    </div>
  );
}

/** What was rolled, which dice fell, and the total. Damage thrown with an attack gets its own line. */
export default function RollResult({ roll }: { roll: Roll }) {
  const { request, critical, damage } = roll;
  const mode = ROLL_MODES.find(({ value }) => value === request.mode && value !== 'normal');
  const note = [mode && t(mode.labelKey), critical && t(CRITICAL_LABELS[critical])].filter(Boolean).join(' · ');
  return (
    <>
      <RollLine label={request.label} result={roll} critical={critical ?? undefined} note={note} />
      {damage && <RollLine label={damage.label} result={damage} />}
    </>
  );
}
