import { weaponDamageRoll, weaponDetails } from '@/features/combat/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import { t } from '@/shared/i18n';
import { useDice } from '../context/DiceContext';
import RollButton, { RollModeButton } from './RollButton';

const DAMAGE_MODES = [
  { value: 'normal', labelKey: 'normalRoll' },
  { value: 'critical', labelKey: 'criticalDamageMode' },
] as const;

export function WeaponDamageRollButton({ row, children }: { row: number; children?: React.ReactNode }) {
  const { data } = useSheet();
  const { rollExpression } = useDice();
  const weapon = weaponDetails(data, row);
  const damageRoll = weaponDamageRoll(data, row);
  const label = damageRoll
    ? t('rollWeaponDamage', { name: weapon.name })
    : t('invalidWeaponDamage', { name: weapon.name });

  const rollWeapon = (critical: boolean) => {
    if (!damageRoll) return;
    const rollLabel = t(critical ? 'weaponCriticalDamageRoll' : 'weaponDamageRoll', { name: weapon.name });
    rollExpression(damageRoll.expression, rollLabel, { doubleDice: critical });
  };

  return (
    <RollModeButton
      label={t('weaponDamageRoll', { name: weapon.name })}
      buttonLabel={label}
      className={children ? 'roll-text-button' : 'roll-button weapon-roll-button'}
      modes={DAMAGE_MODES}
      disabled={!damageRoll}
      onRoll={(mode) => rollWeapon(mode === 'critical')}
    >
      {children}
    </RollModeButton>
  );
}

export default function WeaponRollButton({ row, bonus, children }: {
  row: number; bonus: number; children?: React.ReactNode;
}) {
  const { data } = useSheet();
  const { name } = weaponDetails(data, row);
  return <RollButton label={t('weaponAttack', { name })} bonus={bonus}>{children}</RollButton>;
}
