import { ABILITIES } from '@/shared/sheet/abilities';
import { WEAPONS } from '../../../shared/sheet/sheetLists';
import { abilityModifier, isFlagged, proficiencyBonus } from '../../character/model/characterMath';
import { parseDiceExpression } from '../../dice/model/index';

const fieldText = (value: unknown) => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
};
const text = (value: unknown) => fieldText(value).trim();

const LEGACY_DAMAGE_EXPRESSION = /\b\d*\s*d\s*\d+\b(?:\s*(?:\+\s*(?:\d*\s*d\s*\d+|\d+)|-\s*\d+)\b)*/i;

export function parseLegacyWeaponDamage(value: unknown) {
  const legacy = text(value);
  const match = LEGACY_DAMAGE_EXPRESSION.exec(legacy);
  if (!match) return { dice: '', type: legacy };
  return {
    dice: match[0].replace(/\s+/g, ''),
    type: legacy.replace(match[0], '').trim(),
  };
}

export function weaponDamageFields(data: Record<string, unknown>, row: number) {
  const savedDice = data[WEAPONS.field(row, 'degats_de')];
  const savedType = data[WEAPONS.field(row, 'type_degats')];
  let legacy = { dice: '', type: '' };
  if (savedDice === undefined || savedType === undefined) {
    const combined = text(data[WEAPONS.field(row, 'degats')]);
    const dice = text(savedDice);
    const type = text(savedType);
    if (dice && (combined === dice || combined.startsWith(`${dice} `))) {
      legacy.type = combined.slice(dice.length).trim();
    } else if (type && (combined === type || combined.endsWith(` ${type}`))) {
      legacy.dice = parseLegacyWeaponDamage(combined.slice(0, -type.length)).dice;
    } else {
      legacy = parseLegacyWeaponDamage(combined);
    }
  }
  return {
    damageDice: savedDice === undefined ? legacy.dice : fieldText(savedDice),
    damageType: savedType === undefined ? legacy.type : fieldText(savedType),
  };
}

export function weaponDetails(data: Record<string, unknown>, row: number) {
  const { damageDice, damageType } = weaponDamageFields(data, row);
  return {
    name: text(data[WEAPONS.field(row, 'nom')]),
    bonus: text(data[WEAPONS.field(row, 'bonus')]),
    damageBonus: text(data[WEAPONS.field(row, 'bonus_degats')]),
    damageDice: damageDice.trim(),
    damageType: damageType.trim(),
    proficient: isFlagged(data, WEAPONS.field(row, 'maitrise')),
    ability: ABILITIES.some(({ key }) => key === data[WEAPONS.field(row, 'caracteristique')])
      ? text(data[WEAPONS.field(row, 'caracteristique')])
      : '',
    notes: text(data[WEAPONS.field(row, 'notes')]),
  };
}

export function weaponAttackBonus(data: Record<string, unknown>, row: number) {
  const details = weaponDetails(data, row);
  const manualBonus = Number(details.bonus);
  return (Number.isFinite(manualBonus) ? manualBonus : 0)
    + (details.ability ? abilityModifier(data[details.ability]) : 0)
    + (details.proficient ? proficiencyBonus(data) : 0);
}

export function weaponDamageBonus(data: Record<string, unknown>, row: number) {
  const { ability, damageBonus } = weaponDetails(data, row);
  const manualBonus = Number(damageBonus);
  return (Number.isFinite(manualBonus) ? manualBonus : 0)
    + (ability ? abilityModifier(data[ability]) : 0);
}

export function weaponDamageRoll(data: Record<string, unknown>, row: number) {
  const { damageDice } = weaponDetails(data, row);
  const parsed = parseDiceExpression(damageDice);
  if (!parsed) return null;

  const modifier = parsed.modifier + weaponDamageBonus(data, row);
  const dice = parsed.groups.map(({ count, sides }) => `${count}d${sides}`).join('+');
  const expression = `${dice}${modifier === 0 ? '' : `${modifier > 0 ? '+' : ''}${modifier}`}`;
  return { expression, modifier };
}

export function legacyWeaponDamage(dice: unknown, type: unknown) {
  return [text(dice), text(type)].filter(Boolean).join(' ');
}
