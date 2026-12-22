import { useEffect, useState } from 'react';
import {
  activeConditions, exhaustionLevel, MAX_EXHAUSTION, savingThrowBonus, withCondition, withExhaustion,
} from '@/features/character/model';
import { CheckDie } from '@/features/dice';
import { getLanguage, t } from '@/shared/i18n';
import { useEditing } from '@/shared/sheet/editing';
import {
  afterConcentrationSave, concentrationSpell, endConcentration, pendingConcentrationSave,
} from '@/shared/sheet/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { SheetData } from '@/shared/sheet/types';

/** Long enough to be read after the dice. */
const OUTCOME_MS = 9000;
const METERS_PER_LEVEL = 1.5;
const FEET_PER_LEVEL = 5;

/** What exhaustion costs, counted for the level reached. */
export function exhaustionEffect(level: number) {
  const distance = getLanguage() === 'fr' ? `${(level * METERS_PER_LEVEL).toLocaleString('fr')} m` : `${level * FEET_PER_LEVEL} ft`;
  return t('exhaustionEffect', { penalty: level * 2, distance });
}

interface State {
  id: string;
  label: string;
  effect: string;
  removeLabel: string;
  remove: (data: SheetData) => SheetData;
}

/** Everything that weighs on the character right now, the concentration first. */
export function characterStates(data: SheetData): State[] {
  const spell = concentrationSpell(data);
  const exhaustion = exhaustionLevel(data);
  return [
    ...(spell ? [{
      id: 'concentration', label: t('concentratingOn', { spell }), effect: t('concentrationEffect'), removeLabel: t('stopConcentrating'), remove: endConcentration,
    }] : []),
    ...activeConditions(data).map(({ value, labelKey, effectKey }) => ({
      id: value, label: t(labelKey), effect: t(effectKey), removeLabel: t('removeState'), remove: (sheet: SheetData) => withCondition(sheet, value, false),
    })),
    ...(exhaustion ? [{
      id: 'exhaustion',
      label: t('exhaustionLevel', { level: Math.min(MAX_EXHAUSTION, exhaustion) }),
      effect: exhaustionEffect(exhaustion),
      removeLabel: t('removeState'),
      remove: (sheet: SheetData) => withExhaustion(sheet, 0),
    }] : []),
  ];
}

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
        {states.map(({ id, label }) => (
          <button key={id} type="button" className="state" data-state={id} aria-expanded={id === open?.id} aria-controls="state-effect" onClick={() => setOpenId(id === openId ? '' : id)}>{label}</button>
        ))}
        <button type="button" className="state state--add" aria-label={t('editStates')} title={t('editStates')} onClick={() => edit({ kind: 'states' })}>{t('addState')}</button>
      </div>
      <div id="state-effect">
        {open && (
          <p className="state-effect">
            {open.effect}
            {' '}
            <button type="button" aria-label={t('removeStateNamed', { name: open.label })} onClick={() => apply(open.remove)}>{open.removeLabel}</button>
          </p>
        )}
      </div>
    </div>
  );
}
