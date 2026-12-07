import Checkbox from '@/shared/ui/fields/Checkbox';
import Panel from '@/shared/ui/common/SheetPanel';
import TextAreaField from '@/shared/ui/fields/TextAreaField';

import { t } from '@/shared/i18n';

const ARMOR_PROFICIENCIES = [
  { name: 'armures_legeres', labelKey: 'lightArmor' },
  { name: 'armures_intermediaires', labelKey: 'mediumArmor' },
  { name: 'armures_lourdes', labelKey: 'heavyArmor' },
  { name: 'armures_boucliers', labelKey: 'shields' },
] as const;

export default function ProficienciesPanel() {
  return (
    <Panel id="maitrises" title={t('proficienciesTraining')}>
      <div className="three-col proficiencies-grid">
        <div>
          <div className="meta-label">{t('armor')}</div>
          {ARMOR_PROFICIENCIES.map(({ name, labelKey }) => (
            <label className="proficiency-item" key={name}>
              <Checkbox name={name} />
              {' '}
              {t(labelKey)}
            </label>
          ))}
        </div>
        <div>
          <div className="meta-label">{t('weaponProficiencies')}</div>
          <TextAreaField name="armes_maitrises" className="ef short" />
        </div>
        <div>
          <div className="meta-label">{t('tools')}</div>
          <TextAreaField name="outils_maitrises" className="ef short" />
        </div>
      </div>
    </Panel>
  );
}
