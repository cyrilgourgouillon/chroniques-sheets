import { useId, useState, type FormEvent } from 'react';
import { ConcentrationSave, StateRounds } from '@/features/character';
import {
  characterStates, CONDITIONS, effectState, activeEffects, exhaustionEffect, exhaustionLevel, hasCondition, MAX_EXHAUSTION, withCondition, withEffect,
  withExhaustion,
} from '@/features/character/model';
import { t } from '@/shared/i18n';
import { concentrationSpell, CONCENTRATION_STATE, endConcentration } from '@/shared/sheet/model';
import { filledRows } from '@/shared/sheet/rowLists';
import { useSheet } from '@/shared/sheet/SheetContext';
import {
  Line, Section, Stepper, Switch,
} from '../fields';

/** A blessing, a rage: named by the player, and counted in rounds or not. */
function Effects() {
  const { data, apply } = useSheet();
  const [name, setName] = useState('');
  const [rounds, setRounds] = useState('');
  const known = useId();
  const states = characterStates(data);
  const running = activeEffects(data).flatMap((effect) => states.filter(({ id }) => id === effectState(effect)));
  const add = (event: FormEvent) => {
    event.preventDefault();
    apply((sheet) => withEffect(sheet, name, Number.parseInt(rounds, 10) || null));
    setName('');
    setRounds('');
  };
  return (
    <Section title={t('runningEffects')}>
      {running.map((state) => (
        <div key={state.id} className="line running-effect">
          <span>
            <b>{state.label}</b>
            <button type="button" className="quiet" aria-label={t('removeStateNamed', { name: state.label })} onClick={() => apply(state.remove)}>{state.removeLabel}</button>
          </span>
          <StateRounds state={state} />
        </div>
      ))}
      <form className="new-effect" onSubmit={add}>
        <input className="typed" value={name} list={known} aria-label={t('effectName')} placeholder={t('effectNameHint')} autoComplete="off" onChange={(event) => setName(event.target.value)} />
        <datalist id={known}>
          {(['sorts', 'capacites'] as const).flatMap((list) => filledRows(data, list).filter(({ title }) => title).map(({ row, title }) => <option key={`${list}-${row}`} value={title}>{title}</option>))}
        </datalist>
        <input className="typed" value={rounds} aria-label={t('effectRounds')} placeholder={t('effectRoundsHint')} inputMode="numeric" autoComplete="off" onChange={(event) => setRounds(event.target.value.replace(/\D/g, '').slice(0, 3))} />
        <button type="submit" className="secondary" disabled={!name.trim()}>{t('add')}</button>
      </form>
    </Section>
  );
}

/** Every condition with what it does: the rules are read where they are applied. */
export default function StatesPanel() {
  const { data, apply } = useSheet();
  const spell = concentrationSpell(data);
  const exhaustion = exhaustionLevel(data);
  const held = characterStates(data).find(({ id }) => id === CONCENTRATION_STATE);
  return (
    <>
      <Section title={t('concentration')}>
        {held ? (
          <>
            <ConcentrationSave />
            <Line label={spell}><button type="button" className="quiet" aria-label={t('stopConcentratingOn', { name: spell })} onClick={() => apply(endConcentration)}>{t('stopConcentrating')}</button></Line>
            <StateRounds state={held} />
            <p className="aside">{held.effect}</p>
          </>
        ) : <p className="aside">{t('concentrationNone')}</p>}
      </Section>
      <Effects />
      <Section title={t('states')}>
        {CONDITIONS.map(({ value, labelKey, effectKey }) => (
          <Switch key={value} label={t(labelKey)} hint={t(effectKey)} checked={hasCondition(data, value)} onChange={(isActive) => apply((sheet) => withCondition(sheet, value, isActive))} />
        ))}
      </Section>
      <Section>
        <Line label={t('exhaustion')}>
          <Stepper label={t('exhaustion')} value={exhaustion ? String(exhaustion) : ''} max={MAX_EXHAUSTION} onChange={(level) => apply((sheet) => withExhaustion(sheet, Number.parseInt(level, 10) || 0))} />
        </Line>
        <p className="aside">{exhaustion ? exhaustionEffect(exhaustion) : t('exhaustionHint')}</p>
      </Section>
    </>
  );
}
