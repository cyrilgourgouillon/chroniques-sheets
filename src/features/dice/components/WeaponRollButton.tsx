import { weaponDamageRoll, weaponDetails } from '@/features/combat/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import { t } from '@/shared/i18n';
import DieIcon from './DieIcon';
import { useDice } from '../context/DiceContext';
import RollButton from './RollButton';

export function WeaponDamageRollButton({ row, children }: { row: number; children?: React.ReactNode }) {
  const { data } = useSheet();
  const { rollExpression } = useDice();
  const weapon = weaponDetails(data, row);
  const damageRoll = weaponDamageRoll(data, row);
  const label = damageRoll
    ? t('rollWeaponDamage', { name: weapon.name })
    : t('invalidWeaponDamage', { name: weapon.name });

  const rollWeapon = () => {
    if (damageRoll) rollExpression(damageRoll.expression, t('weaponDamageRoll', { name: weapon.name }));
  };

  return (
    <button
      type="button"
      className={children ? 'roll-text-button' : 'roll-button weapon-roll-button'}
      title={label}
      aria-label={label}
      disabled={!damageRoll}
      onClick={rollWeapon}
    >
      {children ?? <DieIcon />}
    </button>
  );
}

export default function WeaponRollButton({ row, bonus, children }: {
  row: number; bonus: number; children?: React.ReactNode;
}) {
  const { data } = useSheet();
  const { name } = weaponDetails(data, row);
  return <RollButton label={t('weaponAttack', { name })} bonus={bonus}>{children}</RollButton>;
}
