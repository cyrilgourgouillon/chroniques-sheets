import { t } from '@/shared/i18n';
import CombatIncludeCheckbox from './CombatIncludeCheckbox';

export default function CombatIncludeToggle({ name, defaultField, ariaLabel }: {
  name: string; defaultField: string; ariaLabel: string;
}) {
  return (
    <label className="combat-include-toggle">
      <CombatIncludeCheckbox name={name} defaultField={defaultField} aria-label={ariaLabel} />
      <span>{t('combatSummary')}</span>
    </label>
  );
}
