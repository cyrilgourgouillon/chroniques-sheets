import AddRowButton from '@/shared/ui/fields/AddRowButton';
import Panel from '@/shared/ui/common/SheetPanel';
import { AideddSearchButton } from '@/features/search';
import ListItem from '@/shared/ui/lists/ListItem';
import TextAreaField from '@/shared/ui/fields/TextAreaField';
import TextField from '@/shared/ui/fields/TextField';
import Checkbox from '@/shared/ui/fields/Checkbox';
import CharacteristicSelect from '@/shared/ui/fields/CharacteristicSelect';
import { WeaponRollButton, WeaponDamageRollButton } from '@/features/dice';
import FoldButton from '@/shared/ui/fields/FoldButton';
import ListFoldControls from '@/shared/ui/lists/ListFoldControls';
import ListOrderItem from '@/shared/ui/lists/ListOrderItem';
import { WEAPONS } from '@/shared/sheet/sheetLists';
import { useSheet, useSheetFlag } from '@/shared/sheet/SheetContext';
import { useListPanel } from '@/shared/hooks/useListPanel';
import {
  legacyWeaponDamage,
  weaponDamageRoll,
  weaponAttackBonus,
  weaponDetails,
} from '@/features/combat/model';
import { formatModifier } from '@/features/character/model';
import { t } from '@/shared/i18n';
import CombatIncludeToggle from './CombatIncludeToggle';

export default function WeaponsPanel() {
  const { data } = useSheet();
  const panel = useListPanel(WEAPONS);
  const {
    rowCount, isRowEmpty, addRow, isOrdering, displayRows, controls, rowProps,
  } = panel;

  return (
    <Panel id="armes" title={t('Armes')}>
      <p className="combat-include-help">{t('Cochez "Résumé combat" pour ajouter une arme au résumé de combat.')}</p>
      <ListFoldControls {...controls} />
      <ul className={`capacite-list weapon-list${data.compact_weapons === 'true' ? ' compact-list' : ''}`}>
        {displayRows().map((index, position) => (
          <WeaponRow
            key={index}
            {...rowProps(index, position)}
          />
        ))}
      </ul>
      {!isOrdering && <AddRowButton label={t('Ajouter une arme')} onClick={addRow} />}
    </Panel>
  );
}

function WeaponRow({
  index,
  position,
  rowCount,
  isOrdering,
  moveRow,
  removable,
  isRowEmpty,
  removeRow,
}) {
  const { data, apply } = useSheet();
  const [folded, setFolded] = useSheetFlag(WEAPONS.field(index, 'replie'));
  const weapon = weaponDetails(data, index);
  const damageRoll = weaponDamageRoll(data, index);
  if (isOrdering) {
    return (
      <ListOrderItem
        title={weapon.name}
        position={position}
        rowCount={rowCount}
        onMove={moveRow}
      />
    );
  }

  const updateDamage = (field, value) => {
    const next = {
      damageDice: field === 'degats_de' ? value : weapon.damageDice,
      damageType: field === 'type_degats' ? value : weapon.damageType,
    };
    apply((current) => ({
      ...current,
      [WEAPONS.field(index, field)]: value,
      [WEAPONS.field(index, 'degats')]: legacyWeaponDamage(next.damageDice, next.damageType),
    }), `weapon-damage-${index}`);
  };
  return (
    <ListItem
      className={
        folded ? 'folded' : undefined
      }
      contentClassName="capacite-content weapon-content"
      bottomRight={(
        <CombatIncludeToggle
          name={WEAPONS.field(index, 'combat')}
          defaultField={WEAPONS.field(index, 'nom')}
          ariaLabel={t(`Inclure arme ${index + 1} dans le résumé de combat`)}
        />
      )}
      remove={
        removable
          ? {
            label: `Supprimer l'arme ${index + 1}`,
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
          placeholder={t("Nom de l'arme")}
          aria-label={t(`Nom de l’arme ${index + 1}`)}
        />
        <AideddSearchButton fieldName={WEAPONS.field(index, 'nom')} />
        <FoldButton
          folded={folded}
          onToggle={() => setFolded(!folded)}
          label={folded ? `D\u00e9plier l'arme ${index + 1}` : `Replier l'arme ${index + 1}`}
        />
      </div>

      {!folded && (
        <div className="weapon-facts">
          <div className="weapon-damage-fields">
            <div>
              <label htmlFor={`weapon-dice-${index + 1}`}>{t('Dé')}</label>
              <TextField
                id={`weapon-dice-${index + 1}`}
                name={WEAPONS.field(index, 'degats_de')}
                className="ef"
                value={weapon.damageDice}
                placeholder={t('2d8')}
                aria-label={t(`Dé de dégâts de l'arme ${index + 1}`)}
                onChange={(event) => updateDamage('degats_de', event.target.value)}
              />
            </div>
            <div>
              <label htmlFor={`weapon-type-${index + 1}`}>{t('Type')}</label>
              <TextField
                id={`weapon-type-${index + 1}`}
                name={WEAPONS.field(index, 'type_degats')}
                className="ef"
                value={weapon.damageType}
                placeholder={t('Type')}
                aria-label={t(`Type de dégâts de l'arme ${index + 1}`)}
                onChange={(event) => updateDamage('type_degats', event.target.value)}
              />
            </div>
            <div>
              <label htmlFor={`weapon-ability-${index + 1}`}>{t('Carac.')}</label>
              <CharacteristicSelect
                id={`weapon-ability-${index + 1}`}
                name={WEAPONS.field(index, 'caracteristique')}
                className="ef"
                includeNone
                aria-label={t(`Caractéristique d'attaque de l'arme ${index + 1}`)}
              />
            </div>
          </div>
          <div className="weapon-control-fields">
            <div>
              <label htmlFor={`weapon-bonus-${index + 1}`}>{t('Bonus att.')}</label>
              <TextField
                id={`weapon-bonus-${index + 1}`}
                name={WEAPONS.field(index, 'bonus')}
                className="ef"
                inputMode="numeric"
                placeholder={t('0')}
                aria-label={t(`Bonus d'attaque de l'arme ${index + 1}`)}
              />
            </div>
            <div>
              <label htmlFor={`weapon-damage-bonus-${index + 1}`}>{t('Bonus dég.')}</label>
              <TextField
                id={`weapon-damage-bonus-${index + 1}`}
                name={WEAPONS.field(index, 'bonus_degats')}
                className="ef"
                inputMode="numeric"
                placeholder={t('0')}
                aria-label={t(`Bonus de dégâts de l'arme ${index + 1}`)}
              />
            </div>
            <div className="weapon-proficiency-field">
              <div>
                <label htmlFor={`weapon-proficient-${index + 1}`}>{t('Maîtrise')}</label>
                <Checkbox
                  id={`weapon-proficient-${index + 1}`}
                  name={WEAPONS.field(index, 'maitrise')}
                  aria-label={t(`Maîtrisé : ${weapon.name || `arme ${index + 1}`}`)}
                />
              </div>
            </div>
          </div>
          <div className="weapon-total-fields">
            <div className="weapon-total weapon-attack-total">
              <div className="weapon-total-heading">
                <span>{t('Total attaque')}</span>
                <WeaponRollButton row={index} bonus={weaponAttackBonus(data, index)} />
              </div>
              <strong>{`1d20${formatModifier(weaponAttackBonus(data, index))}`}</strong>
            </div>
            <div className="weapon-total weapon-damage-total">
              <div className="weapon-total-heading">
                <span>{t('Total dégâts')}</span>
                <WeaponDamageRollButton row={index} />
              </div>
              <strong>{damageRoll ? damageRoll.expression : '—'}</strong>
            </div>
          </div>
        </div>
      )}
      {!folded && (
        <div className="weapon-notes-row">
          <label htmlFor={`weapon-notes-${index + 1}`}>{t('Notes et propriétés')}</label>
          <TextAreaField
            id={`weapon-notes-${index + 1}`}
            name={WEAPONS.field(index, 'notes')}
            className="ef weapon-notes-input"
            placeholder={t('Portée, propriétés, détails...')}
            aria-label={t(`Notes et propriétés de l'arme ${index + 1}`)}
          />
        </div>
      )}
    </ListItem>
  );
}
