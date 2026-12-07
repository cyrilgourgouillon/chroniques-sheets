import { weaponDamageRoll, weaponDetails } from '@/features/combat/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import { t } from '@/shared/i18n';
import DieIcon from './DieIcon';
import { useDice } from '../context/DiceContext';
import RollButton from './RollButton';

export function WeaponDamageRollButton({ row }) {
  const { data } = useSheet();
  const { rollExpression } = useDice();
  const weapon = weaponDetails(data, row);
  const damageRoll = weaponDamageRoll(data, row);
  const label = damageRoll
    ? `Lancer les dégâts de ${weapon.name}`
    : `Saisir un dé de dégâts valide pour ${weapon.name}`;

  const rollWeapon = () => {
    if (damageRoll) rollExpression(damageRoll.expression, `${weapon.name} · dégâts`);
  };

  return (
    <button
      type="button"
      className="roll-button weapon-roll-button"
      title={label}
      aria-label={label}
      disabled={!damageRoll}
      onClick={rollWeapon}
    >
      <DieIcon />
    </button>
  );
}

export default function WeaponRollButton({ row, bonus }) {
  const { data } = useSheet();
  const { name } = weaponDetails(data, row);
  return <RollButton label={t('weaponAttack', { name })} bonus={bonus} />;
}
