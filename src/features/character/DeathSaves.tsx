import Checkbox from '@/shared/ui/fields/Checkbox';

import { t } from '@/shared/i18n';

const DEATH_SAVE_BOXES = 3;

const DEATH_SAVE_GROUPS = [
  {
    labelKey: 'successes', name: 'mort_succes', tone: 'success', hintKey: 'deathSaveSuccessHint',
  },
  {
    labelKey: 'failures', name: 'mort_echecs', tone: 'failure', hintKey: 'deathSaveFailureHint',
  },
] as const;

export default function DeathSaves() {
  return (
    <div className="death-row" role="group" aria-label={t('deathSavingThrows')}>
      {DEATH_SAVE_GROUPS.map(({
        labelKey, name, tone, hintKey,
      }) => (
        <div className={`death-group ${tone}`} key={name}>
          <div className="death-group-heading">
            <div className={`death-label ${tone}`}>{t(labelKey)}</div>
            <span className="death-hint">{t(hintKey)}</span>
          </div>
          <div className="death-boxes" role="group" aria-label={t(labelKey)}>
            {Array.from({ length: DEATH_SAVE_BOXES }, (_, index) => (
              <label className="death-mark" key={index}>
                <Checkbox name={`${name}_${index + 1}`} aria-label={t('deathSaveNumber', { label: t(labelKey), number: index + 1 })} />
                <span>{index + 1}</span>
              </label>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
