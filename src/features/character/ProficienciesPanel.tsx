import Checkbox from '@/shared/ui/fields/Checkbox';
import Panel from '@/shared/ui/common/SheetPanel';
import TextAreaField from '@/shared/ui/fields/TextAreaField';

import { t } from '@/shared/i18n';

const ARMOR_PROFICIENCIES = [
  { name: 'armures_legeres', label: 'Légères' },
  { name: 'armures_intermediaires', label: 'Intermédiaires' },
  { name: 'armures_lourdes', label: 'Lourdes' },
  { name: 'armures_boucliers', label: 'Boucliers' },
];

export default function ProficienciesPanel() {
  return (
    <Panel id="maitrises" title={t('Entraînements & Maîtrises')}>
      <div className="three-col proficiencies-grid">
        <div>
          <div className="meta-label">{t('🛡️ Armures')}</div>
          {ARMOR_PROFICIENCIES.map(({ name, label }) => (
            <label className="proficiency-item" key={name}>
              <Checkbox name={name} />
              {' '}
              {label}
            </label>
          ))}
        </div>
        <div>
          <div className="meta-label">{t('⚔️ Maîtrises d’armes')}</div>
          <TextAreaField name="armes_maitrises" className="ef short" />
        </div>
        <div>
          <div className="meta-label">{t('🔧 Outils')}</div>
          <TextAreaField name="outils_maitrises" className="ef short" />
        </div>
      </div>
    </Panel>
  );
}
