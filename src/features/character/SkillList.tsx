import { SKILLS, sortSkills } from '@/shared/sheet/abilities';
import { useSheet } from '@/shared/sheet/SheetContext';
import SkillSortSelect from '@/shared/sheet/SkillSortSelect';
import { t } from '@/shared/i18n';
import SkillItem from './SkillItem';

export default function SkillList() {
  const { data } = useSheet();
  const skills = sortSkills(SKILLS, data.tri_competences === 'ability' ? 'ability' : 'name');

  return (
    <div className="skills-section">
      <h3 className="subsection-title">{t('Compétences')}</h3>
      <div className="skills-cols">
        {skills.map((skill) => (
          <SkillItem key={skill.key} skill={skill} />
        ))}
      </div>
      <div className="skills-sort-footer">
        <SkillSortSelect />
      </div>
    </div>
  );
}
