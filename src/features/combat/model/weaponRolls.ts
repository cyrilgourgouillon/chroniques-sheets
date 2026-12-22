import { t } from '@/shared/i18n';
import type { SheetData } from '@/shared/sheet/types';
import {
  checkRequest, expressionRequest, type RollMode, type RollRequest,
} from '../../dice/model/index';
import { weaponAttackBonus, weaponDamageRoll, weaponDetails } from './weaponMath';

/** Everything a weapon can throw, ready to be rolled from any part of the app. */
export function weaponRolls(data: SheetData, row: number) {
  const { name } = weaponDetails(data, row);
  const bonus = weaponAttackBonus(data, row);
  const expression = weaponDamageRoll(data, row)?.expression;
  const normal = expression ? expressionRequest(expression, { name: t('weaponDamageRoll', { name }) }) : null;
  const critical = expression ? expressionRequest(expression, { name: t('weaponCriticalDamageRoll', { name }), critical: true }) : null;
  const damage = expression && normal && critical ? { normal, critical, expression } : null;
  const label = t('weaponAttack', { name });
  return {
    name,
    bonus,
    damage,
    /** The attack alone. Its result then offers the matching damage. */
    attack: (mode: RollMode): RollRequest => ({
      ...checkRequest(label, bonus, mode), weapon: row, damage: damage ? { normal: damage.normal, critical: damage.critical, withAttack: false } : undefined,
    }),
    /** The attack and its damage in one throw. */
    attackAndDamage: (mode: RollMode): RollRequest | null => (damage ? {
      ...checkRequest(label, bonus, mode), weapon: row, name, damage: { normal: damage.normal, critical: damage.critical, withAttack: true },
    } : null),
  };
}
