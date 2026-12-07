import StaticPanel from '@/shared/ui/common/StaticPanel';
import Checkbox from '@/shared/ui/fields/Checkbox';
import TextField from '@/shared/ui/fields/TextField';
import { ABILITIES } from '@/shared/sheet/abilities';
import { sectionAnchor } from '@/shared/sheet/sections';
import { useSheet } from '@/shared/sheet/SheetContext';
import { derivedProficiencyBonus, isFlagged } from '@/features/character/model';
import { t } from '@/shared/i18n';
import SkillList from './SkillList';
import AbilityCard from './AbilityCard';

export default function AbilitiesPanel() {
  const { data } = useSheet();
  return (
    <StaticPanel id={sectionAnchor('caracteristiques')} title={t('Caractéristiques & Compétences')}>
      <div className="abilities-layout">
        <aside className="ability-controls">
          <div className="inspiration-control">
            <div className="control-label">{t('💡 Inspiration')}</div>
            <label
              aria-label={t('Inspiration')}
              className={`inspiration-box ${isFlagged(data, 'inspiration') ? 'active' : ''}`}
            >
              <Checkbox name="inspiration" />
            </label>
          </div>
          <div className="proficiency-box">
            <TextField
              name="bonus_maitrise"
              className="val prof-val prof-input"
              placeholder={String(derivedProficiencyBonus(data))}
            />
            <div className="lbl">
              {t('★ Bonus de')}
              <br />
              {t('maîtrise')}
            </div>
          </div>
        </aside>
        <div className="stats-row">
          {ABILITIES.map((ability) => (
            <AbilityCard key={ability.key} ability={ability} />
          ))}
        </div>
      </div>
      <SkillList />
    </StaticPanel>
  );
}
