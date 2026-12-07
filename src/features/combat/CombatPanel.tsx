import Checkbox from '@/shared/ui/fields/Checkbox';
import TextField from '@/shared/ui/fields/TextField';
import StaticPanel from '@/shared/ui/common/StaticPanel';
import { sectionAnchor } from '@/shared/sheet/sections';
import { useSheet } from '@/shared/sheet/SheetContext';
import { t } from '@/shared/i18n';
import {
  derivedInitiative,
  derivedPassivePerception,
  formatModifier,
} from '@/features/character/model';

/**
 * `hint` fields show what the sheet computes while they are empty; typing a
 * value overrides it. Armour class stays fully manual — armour, shields and
 * spells like Mage Armor make it impossible to derive.
 */
const COMBAT_FIELDS = [
  { label: '🛡️ Classe d’Armure', name: 'classe_armure', className: 'ef big' },
  {
    label: '⚡ Initiative',
    name: 'initiative',
    className: 'ef big',
    hint: (data) => formatModifier(derivedInitiative(data)),
  },
  { label: '🏃 Vitesse', name: 'vitesse', className: 'ef big' },
  { label: '📏 Taille', name: 'taille', className: 'ef medium' },
  {
    label: '👁️ Perception Passive',
    name: 'perception_passive',
    className: 'ef big',
    hint: (data) => String(derivedPassivePerception(data)),
  },
];

export default function CombatPanel() {
  const { data } = useSheet();

  return (
    <StaticPanel id={sectionAnchor('combat')} title={t('Combat')}>
      <div className="combat-row">
        {COMBAT_FIELDS.map(({
          label, name, className, hint,
        }) => (
          <div className="combat-block" key={name}>
            <div className="lbl">{label}</div>
            <TextField
              name={name}
              className={hint ? `${className} derived` : className}
              placeholder={hint?.(data)}
            />
          </div>
        ))}
        <div className="combat-block">
          <div className="lbl">{t('🛡️ Bouclier')}</div>
          <div className="shield-toggle">
            <Checkbox name="bouclier" />
          </div>
        </div>
      </div>
    </StaticPanel>
  );
}
