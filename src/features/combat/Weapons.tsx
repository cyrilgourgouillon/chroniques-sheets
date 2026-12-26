import {
  afterAttack, ammunitionOf, weaponDetails, weaponRolls,
} from '@/features/combat/model';
import {
  ActionFace, biggestDie, readyRollExpressions, RollAct, RollModeButton, ROLL_MODES, useDice, useNextRoll, type RollRequest,
} from '@/features/dice';
import { usePageKeys } from '@/shared/hooks/usePageKeys';
import { t } from '@/shared/i18n';
import { ABILITIES } from '@/shared/sheet/abilities';
import { useEditing } from '@/shared/sheet/editing';
import { fieldText } from '@/shared/sheet/fieldText';
import { filledRows, type NamedRow } from '@/shared/sheet/rowLists';
import { useSheet } from '@/shared/sheet/SheetContext';
import { WEAPONS } from '@/shared/sheet/sheetLists';
import Block from '@/shared/ui/blocks/Block';
import { Away, Card } from '@/shared/ui/blocks/Card';
import { formatModifier } from '@/shared/utils/formatModifier';

const DAMAGE_MODES = [
  { value: 'normal', labelKey: 'normalRoll' },
  { value: 'critical', labelKey: 'criticalDamageMode' },
] as const;

/** An attack, and what it costs, an arrow or an action: counted once the dice have landed, so that a throw given up costs nothing. */
function useAttack() {
  const { data, apply } = useSheet();
  const { roll } = useDice();
  return (request: RollRequest) => {
    const spend = afterAttack(data, request);
    roll(request, spend && { onReveal: () => apply(spend) });
  };
}

function WeaponCard({ row, title }: NamedRow) {
  const { data } = useSheet();
  const { roll } = useDice();
  const throwAttack = useAttack();
  const ammunition = ammunitionOf(data, row);
  const name = title || t('untitled');
  const {
    bonus, damage, attack, attackAndDamage,
  } = weaponRolls(data, row);
  const details = weaponDetails(data, row);
  const ability = ABILITIES.find(({ key }) => key === details.ability);
  const mastery = fieldText(data[WEAPONS.field(row, 'botte')]).trim();
  const properties = fieldText(data[WEAPONS.field(row, 'proprietes')]).split(',').map((item) => item.trim());
  const tags = new Set([
    details.damageType, mastery, ...properties,
    ammunition ? t('ammunitionLeft', { name: ammunition.name, count: ammunition.left }) : undefined,
  ]);
  const awayField = WEAPONS.field(row, 'combat');
  return (
    <Card
      list="armes"
      row={row}
      title={title}
      tags={[...tags]}
      body={fieldText(data[WEAPONS.field(row, 'notes')])}
      away={{ field: awayField, value: data[awayField] === 'false' }}
      facts={[
        [t('ability'), ability ? t(ability.labelKey) : t('noAbility')],
        [t('proficiencyLabel'), t(details.proficient ? 'yes' : 'no')],
      ]}
    >
      <div className="acts">
        <RollModeButton
          label={t('weaponAttack', { name })}
          buttonLabel={t('rollNamed', { label: t('weaponAttack', { name }), value: formatModifier(bonus) })}
          className="act"
          sides={20}
          modes={ROLL_MODES}
          onRoll={(mode) => throwAttack(attack(mode))}
        >
          <ActionFace sides={20} value={formatModifier(bonus)} label={t('attack')} />
        </RollModeButton>
        {damage && (
          <>
            <RollModeButton
              label={t('weaponDamageRoll', { name })}
              buttonLabel={t('rollNamed', { label: t('weaponDamageRoll', { name }), value: damage.expression })}
              className="act"
              sides={biggestDie(damage.normal.expression)}
              modes={DAMAGE_MODES}
              onRoll={(mode) => roll(damage[mode])}
            >
              <ActionFace sides={biggestDie(damage.normal.expression)} value={damage.expression} label={t('damage')} />
            </RollModeButton>
            <RollModeButton
              label={t('weaponAttackAndDamage', { name })}
              buttonLabel={t('rollWeaponAttackAndDamage', { name })}
              className="act-both"
              modes={ROLL_MODES}
              onRoll={(mode) => {
                const request = attackAndDamage(mode);
                if (request) throwAttack(request);
              }}
            >
              {t('rollBoth')}
            </RollModeButton>
          </>
        )}
        {readyRollExpressions(data, WEAPONS.field(row, 'jets')).map((item, index) => <RollAct key={index} roll={item} owner={name} />)}
      </div>
    </Card>
  );
}

/** The weapons and what they roll. The digits of the keyboard attack with the first nine. */
export default function Weapons() {
  const { data } = useSheet();
  const throwAttack = useAttack();
  const { edit, add } = useEditing();
  const next = useNextRoll();
  const rows = filledRows(data, 'armes');
  const isAway = ({ row }: NamedRow) => data[WEAPONS.field(row, 'combat')] === 'false';
  const handy = rows.filter((weapon) => !isAway(weapon));
  const away = rows.filter(isAway);

  usePageKeys(({ code, shiftKey }) => {
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(code);
    const weapon = digit && handy[Number(digit[1]) - 1];
    if (!weapon) return;
    const { attack, attackAndDamage } = weaponRolls(data, weapon.row);
    throwAttack((shiftKey && attackAndDamage(next.mode)) || attack(next.mode));
    next.setMode('normal');
  });

  return (
    <Block
      title={t('attacks')}
      id="armes"
      chapter="combat"
      addLabel={t('addWeapon')}
      onAdd={() => add('armes')}
      onOrder={rows.length > 1 ? () => edit({ kind: 'order', list: 'armes' }) : undefined}
    >
      {handy.length > 0 && <ul className="cards">{handy.map((weapon) => <WeaponCard key={weapon.row} {...weapon} />)}</ul>}
      <Away label={t('putAwayList')} names={away.map(({ title }) => title || t('untitled'))}>
        {away.map((weapon) => <WeaponCard key={weapon.row} {...weapon} />)}
      </Away>
      {!rows.length && <p className="empty">{t('emptyWeapons')}</p>}
    </Block>
  );
}
