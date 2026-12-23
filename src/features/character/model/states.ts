import { getLanguage, t } from '@/shared/i18n';
import { concentrationSpell, endConcentration } from '@/shared/sheet/model/concentration';
import { CONCENTRATION_STATE, roundsLeft } from '@/shared/sheet/model/durations';
import type { SheetData } from '@/shared/sheet/types';
import {
  activeConditions, exhaustionLevel, withCondition, withExhaustion,
} from './conditions';
import { activeEffects, effectState, withoutEffect } from './effects';

const METERS_PER_LEVEL = 1.5;
const FEET_PER_LEVEL = 5;

/** What exhaustion costs, counted for the level reached. */
export function exhaustionEffect(level: number) {
  const distance = getLanguage() === 'fr' ? `${(level * METERS_PER_LEVEL).toLocaleString('fr')} m` : `${level * FEET_PER_LEVEL} ft`;
  return t('exhaustionEffect', { penalty: level * 2, distance });
}

export interface CharacterState {
  id: string;
  label: string;
  effect: string;
  /** Rounds it still lasts, when they are counted. */
  rounds: number | null;
  /** Levels are not counted in rounds. */
  isLasting?: boolean;
  removeLabel: string;
  remove: (data: SheetData) => SheetData;
}

/** Everything that weighs on the character right now, the concentration first. */
export function characterStates(data: SheetData): CharacterState[] {
  const spell = concentrationSpell(data);
  const exhaustion = exhaustionLevel(data);
  return [
    ...(spell ? [{
      id: CONCENTRATION_STATE, label: t('concentratingOn', { spell }), effect: t('concentrationEffect'), rounds: roundsLeft(data, CONCENTRATION_STATE), removeLabel: t('stopConcentrating'), remove: endConcentration,
    }] : []),
    ...activeEffects(data).map((name) => ({
      id: effectState(name), label: name, effect: t('customEffect'), rounds: roundsLeft(data, effectState(name)), removeLabel: t('removeState'), remove: (sheet: SheetData) => withoutEffect(sheet, name),
    })),
    ...activeConditions(data).map(({ value, labelKey, effectKey }) => ({
      id: value, label: t(labelKey), effect: t(effectKey), rounds: roundsLeft(data, value), removeLabel: t('removeState'), remove: (sheet: SheetData) => withCondition(sheet, value, false),
    })),
    ...(exhaustion ? [{
      id: 'exhaustion', label: t('exhaustionLevel', { level: exhaustion }), effect: exhaustionEffect(exhaustion), rounds: null, isLasting: true, removeLabel: t('removeState'), remove: (sheet: SheetData) => withExhaustion(sheet, 0),
    }] : []),
  ];
}

/** `Empoisonné · 3`: what a state is called where there is only room for a word. */
export const stateLabel = ({ label, rounds }: CharacterState) => (rounds === null ? label : `${label} · ${rounds}`);
