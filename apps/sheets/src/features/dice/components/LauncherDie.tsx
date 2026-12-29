import { t } from '@/shared/i18n';
import { usePreferences } from '@/shared/preferences';
import { DieShape } from '@chroniques/dice-react';
import { useDice } from '../context/DiceContext';
import { isJailed } from '../model/jail';

/** The d20 that opens the dice, behind bars when it has it coming. */
export default function LauncherDie() {
  const { log, rolling } = useDice();
  const { plainSheet } = usePreferences();
  if (rolling || plainSheet || !isJailed(log)) return <DieShape sides={20} facets />;
  return (
    <span className="jail" role="img" aria-label={t('dieInJail')} title={t('dieInJail')}>
      <DieShape sides={20} facets />
      <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <path d="M5 1v30M12.3 1v30M19.7 1v30M27 1v30" />
        <path d="M2 6h28M2 26h28" />
      </svg>
    </span>
  );
}
