import type { SheetData } from '@/shared/sheet/types';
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
  initiativeBonus,
} from '@/features/character/model';
import { RollButton } from '@/features/dice';

/**
 * `hint` fields show what the sheet computes while they are empty; typing a
 * value overrides it. Armour class stays fully manual — armour, shields and
 * spells like Mage Armor make it impossible to derive.
 */
const COMBAT_FIELDS = [
  { labelKey: 'armorClass' as const, name: 'classe_armure', className: 'ef big' },
  {
    labelKey: 'initiative' as const,
    name: 'initiative',
    className: 'ef big',
    hint: (data: SheetData) => formatModifier(derivedInitiative(data)),
  },
  { labelKey: 'speed' as const, name: 'vitesse', className: 'ef big' },
  { labelKey: 'size' as const, name: 'taille', className: 'ef medium' },
  {
    labelKey: 'passivePerception' as const,
    name: 'perception_passive',
    className: 'ef big',
    hint: (data: SheetData) => String(derivedPassivePerception(data)),
  },
];

export default function CombatPanel() {
  const { data } = useSheet();

  return (
    <StaticPanel id={sectionAnchor('combat')} title={t('combat')}>
      <div className="combat-row">
        {COMBAT_FIELDS.map(({
          labelKey, name, className, hint,
        }) => (
          <div className="combat-block" key={name}>
            <div className="lbl combat-field-label">
              {t(labelKey)}
              {name === 'initiative' && <RollButton label={t('initiative')} bonus={initiativeBonus(data)} />}
            </div>
            <TextField
              name={name}
              className={hint ? `${className} derived` : className}
              placeholder={hint?.(data)}
            />
          </div>
        ))}
        <div className="combat-block">
          <div className="lbl">{t('shield')}</div>
          <div className="shield-toggle">
            <Checkbox name="bouclier" />
          </div>
        </div>
      </div>
    </StaticPanel>
  );
}
