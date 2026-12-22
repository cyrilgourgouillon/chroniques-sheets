import type { ReactNode } from 'react';
import { RollModeButton, ROLL_MODES, useDice } from '@/features/dice';
import { weaponRolls } from '@/features/combat/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import { t } from '@/shared/i18n';

const DAMAGE_MODES = [
  { value: 'normal', labelKey: 'normalRoll' },
  { value: 'critical', labelKey: 'criticalDamageMode' },
] as const;

interface WeaponButtonProps {
  row: number;
  className?: string;
  children: ReactNode;
}

function useWeaponRolls(row: number) {
  const { data } = useSheet();
  const { roll } = useDice();
  return { ...weaponRolls(data, row), roll };
}

export function WeaponRollButton({ row, className, children }: WeaponButtonProps) {
  const { name, roll, attack } = useWeaponRolls(row);
  return (
    <RollModeButton label={t('weaponAttack', { name })} className={className} modes={ROLL_MODES} onRoll={(mode) => roll(attack(mode))}>
      {children}
    </RollModeButton>
  );
}

export function WeaponAttackAndDamageButton({ row, className, children }: WeaponButtonProps) {
  const {
    name, roll, damage, attackAndDamage,
  } = useWeaponRolls(row);
  return (
    <RollModeButton
      label={t('weaponAttackAndDamage', { name })}
      buttonLabel={t(damage ? 'rollWeaponAttackAndDamage' : 'invalidWeaponDamage', { name })}
      className={className}
      modes={ROLL_MODES}
      disabled={!damage}
      onRoll={(mode) => {
        const request = attackAndDamage(mode);
        if (request) roll(request);
      }}
    >
      {children}
    </RollModeButton>
  );
}

export function WeaponDamageRollButton({ row, className = 'roll-text-button', children }: WeaponButtonProps) {
  const { name, roll, damage } = useWeaponRolls(row);
  return (
    <RollModeButton
      label={t('weaponDamageRoll', { name })}
      buttonLabel={t(damage ? 'rollWeaponDamage' : 'invalidWeaponDamage', { name })}
      className={className}
      modes={DAMAGE_MODES}
      disabled={!damage}
      onRoll={(mode) => { if (damage) roll(damage[mode]); }}
    >
      {children}
    </RollModeButton>
  );
}
