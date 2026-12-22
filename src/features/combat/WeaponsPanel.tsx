import type { ListRowProps } from '@/shared/hooks/useListPanel';
import AddRowButton from '@/shared/ui/fields/AddRowButton';
import Panel from '@/shared/ui/common/SheetPanel';
import { AideddSearchButton } from '@/features/search';
import ListItem from '@/shared/ui/lists/ListItem';
import TextAreaField from '@/shared/ui/fields/TextAreaField';
import TextField from '@/shared/ui/fields/TextField';
import Checkbox from '@/shared/ui/fields/Checkbox';
import CharacteristicSelect from '@/shared/ui/fields/CharacteristicSelect';
import { DieIcon, RollExpressionFields } from '@/features/dice';
import FoldButton from '@/shared/ui/fields/FoldButton';
import ListFoldControls from '@/shared/ui/lists/ListFoldControls';
import SortableList from '@/shared/ui/lists/SortableList';
import { range } from '@/shared/utils/range';
import { WEAPONS } from '@/shared/sheet/sheetLists';
import { useSheet, useSheetFlag } from '@/shared/sheet/SheetContext';
import { useListPanel } from '@/shared/hooks/useListPanel';
import {
  legacyWeaponDamage,
  weaponDamageFields,
  weaponDamageRoll,
  weaponAttackBonus,
  weaponDetails,
} from '@/features/combat/model';
import { formatModifier } from '@/features/character/model';
import { t } from '@/shared/i18n';
import CombatIncludeToggle from './CombatIncludeToggle';
import { WeaponAttackAndDamageButton, WeaponDamageRollButton, WeaponRollButton } from './WeaponRollButtons';

export default function WeaponsPanel() {
  const { data } = useSheet();
  const panel = useListPanel(WEAPONS);
  const {
    rowCount, addRow, controls, rowProps,
  } = panel;

  return (
    <Panel id="armes" title={t('weapons')}>
      <p className="combat-include-help">{t('includeWeaponHint')}</p>
      <ListFoldControls {...controls} />
      <SortableList
        list={WEAPONS}
        rows={range(rowCount)}
        titleOf={(row) => weaponDetails(data, row).name}
        className={`capacite-list weapon-list${data.compact_weapons === 'true' ? ' compact-list' : ''}`}
      >
        {(index) => <WeaponRow key={index} {...rowProps(index)} />}
      </SortableList>
      <AddRowButton label={t('addWeapon')} onClick={addRow} />
    </Panel>
  );
}

function WeaponRow({
  index,
  removable,
  isRowEmpty,
  removeRow,
}: ListRowProps) {
  const { data, apply } = useSheet();
  const [folded, setFolded] = useSheetFlag(WEAPONS.field(index, 'replie'));
  const weapon = weaponDetails(data, index);
  const { damageDice, damageType } = weaponDamageFields(data, index);
  const damageRoll = weaponDamageRoll(data, index);

  const updateDamage = (field: 'degats_de' | 'type_degats', value: string) => {
    apply((current) => {
      const previous = weaponDamageFields(current, index);
      const nextDice = field === 'degats_de' ? value : previous.damageDice;
      const nextType = field === 'type_degats' ? value : previous.damageType;
      return {
        ...current,
        [WEAPONS.field(index, 'degats_de')]: nextDice,
        [WEAPONS.field(index, 'type_degats')]: nextType,
        [WEAPONS.field(index, 'degats')]: legacyWeaponDamage(nextDice, nextType),
      };
    }, `weapon-damage-${index}`);
  };
  return (
    <ListItem
      row={index}
      className={
        folded ? 'folded' : undefined
      }
      contentClassName="capacite-content weapon-content"
      bottomRight={(
        <CombatIncludeToggle
          name={WEAPONS.field(index, 'combat')}
          defaultField={WEAPONS.field(index, 'nom')}
          ariaLabel={t('includeWeapon', { row: index + 1 })}
        />
      )}
      remove={
        removable
          ? {
            label: t('deleteWeapon', { row: index + 1 }),
            requiresConfirmation: !isRowEmpty(index),
            onClick: () => removeRow(index),
          }
          : undefined
      }
    >
      <div className="weapon-title-line">
        <TextField
          name={WEAPONS.field(index, 'nom')}
          className="ef spell-name"
          placeholder={t('weaponName')}
          aria-label={t('weaponRowName', { row: index + 1 })}
        />
        <AideddSearchButton fieldName={WEAPONS.field(index, 'nom')} />
        <FoldButton
          folded={folded}
          onToggle={() => setFolded(!folded)}
          label={t(folded ? 'expandWeapon' : 'collapseWeapon', { row: index + 1 })}
        />
      </div>

      {!folded && (
        <div className="weapon-facts">
          <div className="weapon-damage-fields">
            <div>
              <label htmlFor={`weapon-dice-${index + 1}`}>{t('die')}</label>
              <TextField
                id={`weapon-dice-${index + 1}`}
                name={WEAPONS.field(index, 'degats_de')}
                className="ef"
                value={damageDice}
                placeholder="2d8"
                aria-label={t('weaponDamageDie', { row: index + 1 })}
                onChange={(event) => updateDamage('degats_de', event.target.value)}
              />
            </div>
            <div>
              <label htmlFor={`weapon-type-${index + 1}`}>{t('type')}</label>
              <TextField
                id={`weapon-type-${index + 1}`}
                name={WEAPONS.field(index, 'type_degats')}
                className="ef"
                value={damageType}
                placeholder={t('type')}
                aria-label={t('weaponDamageType', { row: index + 1 })}
                onChange={(event) => updateDamage('type_degats', event.target.value)}
              />
            </div>
            <div>
              <label htmlFor={`weapon-ability-${index + 1}`}>{t('score')}</label>
              <CharacteristicSelect
                id={`weapon-ability-${index + 1}`}
                name={WEAPONS.field(index, 'caracteristique')}
                className="ef"
                includeNone
                aria-label={t('weaponAttackAbility', { row: index + 1 })}
              />
            </div>
          </div>
          <div className="weapon-control-fields">
            <div>
              <label htmlFor={`weapon-bonus-${index + 1}`}>{t('atkBonus')}</label>
              <TextField
                id={`weapon-bonus-${index + 1}`}
                name={WEAPONS.field(index, 'bonus')}
                className="ef"
                inputMode="numeric"
                placeholder="0"
                aria-label={t('weaponAttackBonus', { row: index + 1 })}
              />
            </div>
            <div>
              <label htmlFor={`weapon-damage-bonus-${index + 1}`}>{t('dmgBonus')}</label>
              <TextField
                id={`weapon-damage-bonus-${index + 1}`}
                name={WEAPONS.field(index, 'bonus_degats')}
                className="ef"
                inputMode="numeric"
                placeholder="0"
                aria-label={t('weaponDamageBonus', { row: index + 1 })}
              />
            </div>
            <div className="weapon-proficiency-field">
              <div>
                <label htmlFor={`weapon-proficient-${index + 1}`}>{t('proficiencyLabel')}</label>
                <Checkbox
                  id={`weapon-proficient-${index + 1}`}
                  name={WEAPONS.field(index, 'maitrise')}
                  aria-label={t('weaponProficiency', { name: weapon.name || t('weaponNumber', { row: index + 1 }) })}
                />
              </div>
            </div>
          </div>
          <div className="weapon-total-fields">
            <WeaponRollButton row={index} className="weapon-total weapon-attack-total">
              <span className="weapon-total-heading">
                {t('attackTotal')}
                <DieIcon />
              </span>
              <strong>{`1d20${formatModifier(weaponAttackBonus(data, index))}`}</strong>
            </WeaponRollButton>
            <WeaponDamageRollButton row={index} className="weapon-total weapon-damage-total">
              <span className="weapon-total-heading">
                {t('damageTotal')}
                <DieIcon />
              </span>
              <strong>{damageRoll ? damageRoll.expression : '—'}</strong>
            </WeaponDamageRollButton>
            <WeaponAttackAndDamageButton row={index} className="sheet-button weapon-attack-and-damage">
              {t('attackAndDamage')}
            </WeaponAttackAndDamageButton>
          </div>
        </div>
      )}
      {!folded && (
        <div className="weapon-notes-row">
          <label htmlFor={`weapon-notes-${index + 1}`}>{t('notesAndProperties')}</label>
          <TextAreaField
            id={`weapon-notes-${index + 1}`}
            name={WEAPONS.field(index, 'notes')}
            className="ef weapon-notes-input"
            placeholder={t('weaponDetailsPlaceholder')}
            aria-label={t('weaponNotes', { row: index + 1 })}
          />
        </div>
      )}
      {!folded && (
        <RollExpressionFields
          field={WEAPONS.field(index, 'jets')}
          name={weapon.name}
        />
      )}
    </ListItem>
  );
}
