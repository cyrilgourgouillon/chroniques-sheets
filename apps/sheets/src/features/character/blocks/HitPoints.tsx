import { useRef, useState, type FormEvent } from 'react';
import {
  afterDeathSave, areDeathSavesOver, DEATH_SAVE_ACTION, DEATH_SAVE_BOXES, DEATH_SAVE_FAILURE, DEATH_SAVE_SUCCESS, deathSaveMarks, isDead, isDying, withDeathSaveMarks,
} from '@/features/character/model';
import { readDamage } from '@/features/combat/model';
import {
  DieShape, RollModeButton, ROLL_MODES, useDice,
} from '@/features/dice';
import { setMourning } from '@/features/surprises';
import { t } from '@/shared/i18n';
import { usePreferences } from '@/shared/preferences';
import { useEditing } from '@/shared/sheet/editing';
import { changeHitPoints, readHitPoints, type HitPointChange } from '@/shared/sheet/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import Beads from '@/shared/ui/blocks/Beads';
import States from './States';

/** The value and its gauge, as the band and the top bar show them. */
export function HitPointGauge({ onEdit }: { onEdit?: () => void }) {
  const { data } = useSheet();
  const { current, maximum, temporary } = readHitPoints(data);
  const total = Math.max(maximum ?? current, current + temporary, 1);
  const outOf = t('hitPointsOutOf', { maximum: maximum ?? '?' });
  return (
    <div className="hp-gauge" data-low={(maximum !== null && current <= maximum / 4) || undefined}>
      <p className="hp-value">
        <b>{current}</b>
        {onEdit ? <button type="button" className="reach" title={t('editHitPoints')} aria-label={`${outOf}, ${t('editHitPoints')}`} onClick={onEdit}>{outOf}</button> : <span>{outOf}</span>}
        {temporary > 0 && <em>{t('temporaryAmount', { amount: temporary })}</em>}
      </p>
      <div className="hp-bar" aria-hidden="true">
        <i style={{ width: `${(current / total) * 100}%` }} />
        <i className="temp" style={{ width: `${(temporary / total) * 100}%` }} />
      </div>
    </div>
  );
}

/** Stays out of the way until the character falls. */
function DeathSaves() {
  const { data, apply } = useSheet();
  const { rollCheck } = useDice();
  const { plainSheet } = usePreferences();
  const over = areDeathSavesOver(data);
  const marks = (group: string, label: string, tone: 'good' | 'bad') => {
    const count = deathSaveMarks(data, group);
    const mark = (next: number) => apply((sheet) => withDeathSaveMarks(sheet, group, next));
    return (
      <span className="death-marks">
        <span aria-hidden="true">{label}</span>
        {/* A bead lights up when it is marked: the supply is read the other way round. */}
        <Beads tone={tone} total={DEATH_SAVE_BOXES} spent={DEATH_SAVE_BOXES - count} label={label} onSpend={() => mark(count - 1)} onRestore={() => mark(count + 1)} />
      </span>
    );
  };
  return (
    <div className="death" role="group" aria-label={t('deathSavingThrows')}>
      {marks(DEATH_SAVE_SUCCESS, t('successes'), 'good')}
      {marks(DEATH_SAVE_FAILURE, t('failures'), 'bad')}
      <RollModeButton
        label={t('deathSave')}
        buttonLabel={t(over ? 'deathSavesOver' : 'rollDeathSave')}
        className="death-roll"
        modes={ROLL_MODES}
        disabled={over}
        onRoll={(mode) => rollCheck(t('deathSave'), 0, mode, { isFinal: true, onReveal: ({ total }) => apply((sheet) => afterDeathSave(sheet, total), DEATH_SAVE_ACTION) })}
      >
        <DieShape sides={20} facets />
        {t('rollTheSave')}
      </RollModeButton>
      {isDead(data) && !plainSheet && <button type="button" className="quiet" onClick={() => setMourning(true)}>{t('gravePayRespects')}</button>}
    </div>
  );
}

/** Hit points, and the few gestures that change them during a fight. */
export default function HitPoints() {
  const { data, apply } = useSheet();
  const { edit } = useEditing();
  const [typed, setTyped] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const amount = readDamage(typed);
  const change = (kind: HitPointChange) => {
    if (amount) apply((sheet) => changeHitPoints(sheet, kind, amount));
    else field.current?.focus();
    setTyped('');
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    change(/^\s*\+/.test(typed) ? 'heal' : 'damage');
  };
  return (
    <div className="hp" role="group" aria-label={t('hitPointsLabel')}>
      <HitPointGauge onEdit={() => edit({ kind: 'hitPoints' })} />
      <form className="hp-change" onSubmit={submit}>
        <input
          ref={field}
          value={typed}
          aria-label={t('hitPointAmount')}
          placeholder={t('hitPointsShort')}
          inputMode="numeric"
          autoComplete="off"
          onChange={(event) => setTyped(event.target.value)}
        />
        <button type="submit">{t('damage')}</button>
        <button type="button" onClick={() => change('heal')}>{t('healing')}</button>
        <button type="button" onClick={() => change('temp')}>{t('temporary')}</button>
      </form>
      {isDying(data) && <DeathSaves />}
      <States />
    </div>
  );
}
