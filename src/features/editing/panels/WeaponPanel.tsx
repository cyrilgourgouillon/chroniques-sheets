import { abilityModifier, proficiencyBonus } from '@/features/character/model';
import {
  ammunitionField, ammunitionOf, legacyWeaponDamage, possibleAmmunition, weaponAttackBonus, weaponDamageFields, weaponDamageRoll, weaponDetails,
} from '@/features/combat/model';
import { biggestDie, DieShape, parseDiceExpression } from '@/features/dice';
import { t } from '@/shared/i18n';
import { ABILITIES } from '@/shared/sheet/abilities';
import { useSheet, useSheetField } from '@/shared/sheet/SheetContext';
import { WEAPONS } from '@/shared/sheet/sheetLists';
import { formatModifier } from '@/shared/utils/formatModifier';
import {
  Choice, Fold, Folds, Line, PickOrType, Stepper, Switch, Write, type Option,
} from '../fields';
import RollsEditor from '../RollsEditor';
import { firstWords, rollsSummary } from '../summaries';
import { abilityOptions } from './abilityOptions';
import KeepAtHand from './KeepAtHand';

const WEAPON_DICE: Option[] = ([['1d4', 4], ['1d6', 6], ['1d8', 8], ['1d10', 10], ['1d12', 12], ['2d6', 6]] as const)
  .map(([value, sides]) => ({
    value, label: value, sides, mark: <DieShape sides={sides} />,
  }));

export default function WeaponPanel({ row, isNew }: { row: number; isNew: boolean }) {
  const { data, apply, update } = useSheet();
  const at = (column: string) => WEAPONS.field(row, column);
  const { damageDice, damageType } = weaponDamageFields(data, row);
  // Two fields hold the damage, and the combined one of older files stays up to date.
  const writeDamage = (dice: string, type: string) => apply((sheet) => ({
    ...sheet, [at('degats_de')]: dice, [at('type_degats')]: type, [at('degats')]: legacyWeaponDamage(dice, type),
  }), at('degats'));
  const [ability, setAbility] = useSheetField(at('caracteristique'));
  const [attackBonus, setAttackBonus] = useSheetField(at('bonus'));
  const [damageBonus, setDamageBonus] = useSheetField(at('bonus_degats'));
  const { proficient } = weaponDetails(data, row);
  const chosen = ABILITIES.find(({ key }) => key === ability);
  const fromAbility = chosen ? [`${formatModifier(abilityModifier(data[chosen.key]))} ${t(chosen.labelKey)}`] : [];
  const fromBonus = (bonus: string) => (Number(bonus) ? [t('bonusPart', { value: formatModifier(Number(bonus)) })] : []);
  const mastery = formatModifier(proficiencyBonus(data));
  const damage = weaponDamageRoll(data, row)?.expression;
  const parsed = damage ? parseDiceExpression(damage) : null;
  const sides = parsed ? biggestDie(parsed) : 6;
  const damageTypes = (['slashing', 'piercing', 'bludgeoning'] as const).map((key) => ({ value: t(key).toLowerCase(), label: t(key) }));
  const ammunition = ammunitionOf(data, row);
  // One that has left the bag is still the choice of the player.
  const ammunitionChoices = [...new Set([...(ammunition ? [ammunition.name] : []), ...possibleAmmunition(data).map(({ title }) => title)])];
  const hasBonus = Number(attackBonus) || Number(damageBonus);
  return (
    <>
      <div className="outcome" aria-live="polite">
        <div data-sides={20}>
          <DieShape sides={20} />
          <b>{formatModifier(weaponAttackBonus(data, row))}</b>
          <span>{t('attack')}</span>
          <small>{[...fromAbility, ...(proficient ? [t('proficiencyPart', { value: mastery })] : []), ...fromBonus(attackBonus)].join(', ') || t('noBonus')}</small>
        </div>
        <div data-sides={sides}>
          <DieShape sides={sides} />
          <b>{damage ? damage.replaceAll('-', '−') : t('toChoose')}</b>
          <span>{t('damage')}</span>
          <small>{[...(damageDice ? [damageDice] : []), ...fromAbility, ...fromBonus(damageBonus)].join(', ')}</small>
        </div>
      </div>
      <Folds>
        <Fold title={t('damage')} summary={[damageDice, damageType].filter(Boolean).join(' ') || t('toChoose')} start={isNew}>
          <PickOrType label={t('damageDice')} value={damageDice} options={WEAPON_DICE} placeholder="1d8+1d6" onPick={(dice) => writeDamage(dice, damageType)} />
          <PickOrType label={t('damageType')} value={damageType} options={damageTypes} placeholder={t('damageTypeHint')} onPick={(type) => writeDamage(damageDice, type)} />
        </Fold>
        <Fold title={t('ability')} summary={chosen ? t(chosen.labelKey) : t('noAbility')}>
          <Choice label={t('ability')} value={ability} options={[...abilityOptions(data), { value: '', label: t('noAbility') }]} onPick={setAbility} />
        </Fold>
        <Switch label={t('proficientWeapon')} hint={t('proficientWeaponHint', { value: mastery })} checked={proficient} onChange={(checked) => update(at('maitrise'), String(checked))} />
        <Fold title={t('magicBonus')} summary={hasBonus ? t('magicBonusSummary', { attack: formatModifier(Number(attackBonus) || 0), damage: formatModifier(Number(damageBonus) || 0) }) : t('noneYet')}>
          <Line label={t('toAttack')}><Stepper label={t('attackBonus')} value={attackBonus} min={-9} onChange={setAttackBonus} /></Line>
          <Line label={t('toDamage')}><Stepper label={t('damageBonus')} value={damageBonus} min={-9} onChange={setDamageBonus} /></Line>
        </Fold>
        <Fold title={t('ammunition')} summary={ammunition ? t('ammunitionLeft', { name: ammunition.name, count: ammunition.left }) : t('noneYetFeminine')}>
          <Choice
            label={t('ammunition')}
            value={ammunition?.name ?? ''}
            options={[{ value: '', label: t('none') }, ...ammunitionChoices.map((value) => ({ value, label: value }))]}
            onPick={(value) => update(ammunitionField(row), value)}
          />
          <p className="aside">{t(ammunitionChoices.length ? 'ammunitionHint' : 'ammunitionBagEmpty')}</p>
        </Fold>
        <Fold title={t('otherRolls')} summary={rollsSummary(data, at('jets'))}><RollsEditor field={at('jets')} suggestion={t('weaponRollHint')} /></Fold>
        <Fold title={t('propertiesAndNotes')} summary={firstWords(data[at('notes')])}><Write label={t('propertiesAndNotes')} field={at('notes')} placeholder={t('weaponNotesHint')} /></Fold>
        <KeepAtHand field={at('combat')} />
      </Folds>
    </>
  );
}
