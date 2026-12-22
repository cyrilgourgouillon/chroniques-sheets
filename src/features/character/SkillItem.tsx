import type { SKILLS } from '@/shared/sheet/abilities';
import { t } from '@/shared/i18n';
import Checkbox from '@/shared/ui/fields/Checkbox';
import { RollButton } from '@/features/dice';
import TextField from '@/shared/ui/fields/TextField';
import { formatModifier, skillBonus } from '@/features/character/model';
import { useSheet } from '@/shared/sheet/SheetContext';

const ABILITY_ABBREVIATION_LENGTH = 3;

export default function SkillItem({ skill }: { skill: typeof SKILLS[number] }) {
  const { data } = useSheet();
  const bonus = skillBonus(data, skill);

  return (
    <div className="skill-item" data-skill={skill.key}>
      <Checkbox name={skill.key} />
      <span className="skill-bonus">{formatModifier(bonus)}</span>
      <span className="skill-name">{t(skill.labelKey)}</span>
      <TextField name={`${skill.key}_particularite`} className="skill-note" type="number" min="1" step="1" placeholder="×1" title={t('skillMultiplierHelp')} aria-label={t('skillMultiplier', { skill: t(skill.labelKey) })} />
      <span className="skill-stat" data-ability={skill.ability}>{skill.ability.slice(0, ABILITY_ABBREVIATION_LENGTH).toUpperCase()}</span>
      <RollButton label={t(skill.labelKey)} bonus={bonus} />
    </div>
  );
}
