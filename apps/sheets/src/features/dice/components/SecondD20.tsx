import { t } from '@/shared/i18n';
import { forgottenModes } from '@chroniques/dice-core';
import { useDice } from '../context/DiceContext';
import type { LoggedRoll } from '../hooks/useDiceTray';

const WORDS = {
  avantage: ['hadAdvantage', 'addAdvantage'],
  desavantage: ['hadDisadvantage', 'addDisadvantage'],
} as const;

/** What everybody says a second too late: the roll had advantage, and only its second d20 is missing. */
export default function SecondD20({ roll }: { roll: LoggedRoll }) {
  const { addD20 } = useDice();
  const modes = roll.isFinal ? [] : forgottenModes(roll);
  if (!modes.length) return null;
  return (
    <div className="second-d20">
      <span aria-hidden="true">{t('hadMode')}</span>
      {modes.map((mode) => (
        <button key={mode} type="button" data-mode={mode} aria-label={t(WORDS[mode][1])} title={t(WORDS[mode][1])} onClick={() => addD20(roll, mode)}>{t(WORDS[mode][0])}</button>
      ))}
    </div>
  );
}
