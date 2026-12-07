import Checkbox from '@/shared/ui/fields/Checkbox';
import { RollButton } from '@/features/dice';
import TextField from '@/shared/ui/fields/TextField';
import { abilityModifier, formatModifier, savingThrowBonus } from '@/features/character/model';
import { useSheet } from '@/shared/sheet/SheetContext';

import { t } from '@/shared/i18n';

export default function AbilityCard({ ability }) {
  const { data } = useSheet();
  const modifier = abilityModifier(data[ability.key]);
  const save = savingThrowBonus(data, ability.key);

  return (
    <div className="stat-card" data-ability={ability.key}>
      <div className="stat-name">
        <span>{t(ability.label)}</span>
      </div>
      <div className="stat-mod">{formatModifier(modifier)}</div>
      <TextField name={ability.key} className="ef center stat-val" />
      <div className="saves-list">
        <div className="save-item">
          <Checkbox name={`save_${ability.key}`} />
          <span className="save-val">{formatModifier(save)}</span>
          {t('Sauvegarde')}
          <RollButton label={t(`${t(ability.label)} · Sauvegarde`)} bonus={save} />
        </div>
      </div>
    </div>
  );
}
