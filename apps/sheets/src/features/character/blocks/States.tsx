import { useEffect, useState } from 'react';
import {
  characterStates, savingThrowBonus, stateLabel, type CharacterState,
} from '@/features/character/model';
import { CheckDie } from '@/features/dice';
import { t } from '@/shared/i18n';
import { useEditing } from '@/shared/sheet/editing';
import {
  afterConcentrationSave, concentrationSpell, MAX_ROUNDS, pendingConcentrationSave, withRounds,
} from '@/shared/sheet/model';
import { useSheet } from '@/shared/sheet/SheetContext';

/** Long enough to be read after the dice. */
const OUTCOME_MS = 9000;
/** A minute, what most spells and powers last. */
const USUAL_ROUNDS = 10;

/** Damage has just put the spell at risk: the saving throw it calls for, one click away. */
export function ConcentrationSave() {
  const { data, apply } = useSheet();
  const [outcome, setOutcome] = useState('');
  const spell = concentrationSpell(data);
  const difficulty = pendingConcentrationSave(data);
  useEffect(() => {
    const timer = window.setTimeout(() => setOutcome(''), OUTCOME_MS);
    return () => window.clearTimeout(timer);
  }, [outcome]);
  if (difficulty === null) return <p className="save-outcome" role="status">{outcome}</p>;
  return (
    <div className="save-call" role="group" aria-label={t('concentrationSave', { difficulty })}>
      <CheckDie
        label={t('concentrationSave', { difficulty })}
        bonus={savingThrowBonus(data, 'constitution')}
        onReveal={(total) => {
          setOutcome(t(total >= difficulty ? 'concentrationHeld' : 'concentrationLost', { total, spell }));
          apply((sheet) => afterConcentrationSave(sheet, total));
        }}
      />
      <p role="status">{t('concentrationAtRisk', { spell, difficulty })}</p>
      <button
        type="button"
        onClick={() => {
          setOutcome('');
          apply((sheet) => afterConcentrationSave(sheet));
        }}
      >
        {t('concentrationHeldAnyway')}
      </button>
    </div>
  );
}

/** How long a state lasts, for those who count. Below one round, nobody counts any more. */
export function StateRounds({ state: { id, label, rounds } }: { state: CharacterState }) {
  const { apply } = useSheet();
  const count = (next: number | null) => apply((sheet) => withRounds(sheet, id, next));
  if (rounds === null) return <button type="button" className="rounds-start" aria-label={t('countRoundsOf', { name: label })} onClick={() => count(USUAL_ROUNDS)}>{t('countRounds')}</button>;
  return (
    <span className="rounds" role="group" aria-label={t('roundsOf', { name: label })}>
      <button type="button" aria-label={t('oneLess', { name: t('roundsOf', { name: label }) })} onClick={() => count(rounds - 1)}>−</button>
      <b>{t(rounds === 1 ? 'oneRound' : 'roundCount', { count: rounds })}</b>
      <button type="button" aria-label={t('oneMore', { name: t('roundsOf', { name: label }) })} disabled={rounds >= MAX_ROUNDS} onClick={() => count(rounds + 1)}>+</button>
    </span>
  );
}

/** What weighs on the character. A click recalls what it does, and lets it go. */
export default function States() {
  const { data, apply } = useSheet();
  const { edit } = useEditing();
  const [openId, setOpenId] = useState('');
  const states = characterStates(data);
  const open = states.find(({ id }) => id === openId);
  return (
    <div className="states" role="group" aria-label={t('states')}>
      <ConcentrationSave />
      <div className="state-list">
        {states.map((state) => (
          <button key={state.id} type="button" className="state reach" data-state={state.id} aria-expanded={state.id === open?.id} aria-controls="state-effect" onClick={() => setOpenId(state.id === openId ? '' : state.id)}>{stateLabel(state)}</button>
        ))}
        <button type="button" className="state state--add reach" aria-label={t('editStates')} title={t('editStates')} onClick={() => edit({ kind: 'states' })}>{t('addState')}</button>
      </div>
      <div id="state-effect">
        {open && (
          <div className="state-effect">
            <p>{open.effect}</p>
            <button type="button" className="state-remove" aria-label={t('removeStateNamed', { name: open.label })} onClick={() => apply(open.remove)}>{open.removeLabel}</button>
            {!open.isLasting && <StateRounds state={open} />}
          </div>
        )}
      </div>
    </div>
  );
}
