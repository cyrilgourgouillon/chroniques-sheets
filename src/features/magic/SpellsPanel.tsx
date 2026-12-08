import { useEffect, useState } from 'react';
import AddRowButton from '@/shared/ui/fields/AddRowButton';
import { CombatIncludeToggle } from '@/features/combat';
import Checkbox from '@/shared/ui/fields/Checkbox';
import CharacteristicSelect from '@/shared/ui/fields/CharacteristicSelect';
import Panel from '@/shared/ui/common/SheetPanel';
import { AideddSearchButton } from '@/features/search';
import ListItem from '@/shared/ui/lists/ListItem';
import SelectField from '@/shared/ui/fields/SelectField';
import TextField from '@/shared/ui/fields/TextField';
import TextAreaField from '@/shared/ui/fields/TextAreaField';
import FoldButton from '@/shared/ui/fields/FoldButton';
import ListFoldControls from '@/shared/ui/lists/ListFoldControls';
import ListOrderItem from '@/shared/ui/lists/ListOrderItem';
import { SPELLS } from '@/shared/sheet/sheetLists';
import { useListPanel } from '@/shared/hooks/useListPanel';
import { useSheet, useSheetFlag } from '@/shared/sheet/SheetContext';
import { isCantrip, spellSlotRows } from '@/features/magic/model';
import { range } from '@/shared/utils/range';
import { t } from '@/shared/i18n';
import {
  DEFAULT_SPELLCASTING_ABILITY,
  derivedSpellAttackBonus,
  derivedSpellSaveDC,
  derivedSpellcastingModifier,
  formatModifier,
} from '@/features/character/model';
import { SpellRollFields } from './SpellRolls';
import SpellSlotSpend from './SpellSlotSpend';

const SPELL_META_FIELDS = [
  {
    labelKey: 'spellcastingModifier',
    name: 'modificateur_incantation',
    hint: (data) => formatModifier(derivedSpellcastingModifier(data)),
  },
  {
    labelKey: 'spellSaveDc',
    name: 'dd_sauvegarde',
    hint: (data) => String(derivedSpellSaveDC(data)),
  },
  {
    labelKey: 'spellAttackBonus',
    name: 'bonus_attaque_sort',
    hint: (data) => formatModifier(derivedSpellAttackBonus(data)),
  },
] as const;
const SPELL_FLAGS = [
  { field: 'concentration', labelKey: 'concentration' },
  { field: 'rituel', labelKey: 'ritual' },
  { field: 'materiel', labelKey: 'material' },
] as const;

export default function SpellsPanel({ sectionRevealRequest }) {
  const {
    rowCount, addRow, isOrdering, displayRows, controls, rowProps,
  } = useListPanel(SPELLS);
  const { data } = useSheet();
  const slots = spellSlotRows(data);
  const [nameFilter, setNameFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');
  const [ritualOnly, setRitualOnly] = useState(false);
  const [concentrationOnly, setConcentrationOnly] = useState(false);
  const [combatOnly, setCombatOnly] = useState(false);
  useEffect(() => {
    if (sectionRevealRequest.id === 0 || sectionRevealRequest.section !== 'sorts') return;
    setNameFilter('');
    setLevelFilter('all');
    setRitualOnly(false);
    setConcentrationOnly(false);
    setCombatOnly(false);
  }, [sectionRevealRequest]);

  const visibleSpells = range(rowCount).filter((index) => {
    const name = String(data[SPELLS.field(index, 'nom')] || '');
    const level = String(data[SPELLS.field(index, 'niveau')] ?? '');
    return (!nameFilter || name.toLocaleLowerCase().includes(nameFilter.trim().toLocaleLowerCase()))
      && (levelFilter === 'all' || (levelFilter === 'cantrip' ? isCantrip(data, index) : !isCantrip(data, index) && level === levelFilter))
      && (!ritualOnly || data[SPELLS.field(index, 'rituel')] === 'true')
      && (!concentrationOnly || data[SPELLS.field(index, 'concentration')] === 'true')
      && (!combatOnly || (data[SPELLS.field(index, 'combat')] ?? (name ? 'true' : 'false')) === 'true');
  });

  return (
    <Panel id="sorts" title={t('cantripsPreparedSpells')}>
      <div className="spell-meta-grid">
        <div>
          <div className="meta-label">{t('spellcastingStat')}</div>
          <CharacteristicSelect
            name="caracteristique_incantation"
            fallback={DEFAULT_SPELLCASTING_ABILITY}
            className="ef center"
            aria-label={t('spellcastingAbility')}
          />
        </div>
        {SPELL_META_FIELDS.map(({ labelKey, name, hint }) => (
          <div className="spell-derived-field" key={name}>
            <label htmlFor={name}>{t(labelKey)}</label>
            <TextField
              id={name}
              name={name}
              className="ef center derived"
              placeholder={hint(data)}
            />
          </div>
        ))}
      </div>
      <p className="combat-include-help">{t('includeSpellHint')}</p>
      {!isOrdering && (
        <div className="spell-filter-row" role="group" aria-label={t('spellFilters')}>
          <label className="spell-filter-search">
            <span>{t('search')}</span>
            <input className="ef" type="search" value={nameFilter} onChange={(event) => setNameFilter(event.target.value)} placeholder={t('spellName')} />
          </label>
          <label className="spell-filter-level">
            <span>{t('levelLabel')}</span>
            <select className="ef" value={levelFilter} onChange={(event) => setLevelFilter(event.target.value)}>
              <option value="all">{t('all')}</option>
              <option value="cantrip">{t('cantrips')}</option>
              {range(9).map((level) => <option value={String(level + 1)} key={level}>{level + 1}</option>)}
            </select>
          </label>
          <label>
            <input type="checkbox" checked={ritualOnly} onChange={(event) => setRitualOnly(event.target.checked)} />
            {' '}
            {t('ritual')}
          </label>
          <label>
            <input type="checkbox" checked={concentrationOnly} onChange={(event) => setConcentrationOnly(event.target.checked)} />
            {' '}
            {t('concentration')}
          </label>
          <label>
            <input type="checkbox" checked={combatOnly} onChange={(event) => setCombatOnly(event.target.checked)} />
            {' '}
            {t('combat')}
          </label>
          <span className="spell-filter-count">
            {visibleSpells.length}
            {' '}
            /
            {' '}
            {rowCount}
          </span>
        </div>
      )}
      <ListFoldControls {...controls} orderingDisabled={visibleSpells.length !== rowCount} />
      <ul className={`capacite-list spell-list${data.compact_spells === 'true' ? ' compact-list' : ''}`}>
        {displayRows(visibleSpells).map((index, position) => (
          <SpellRow key={index} {...rowProps(index, position)} slots={slots} />
        ))}
      </ul>
      {!isOrdering && visibleSpells.length === 0 && <p className="filter-empty">{t('noMatchingSpells')}</p>}
      {!isOrdering && <AddRowButton label={t('addSpell')} onClick={addRow} />}
    </Panel>
  );
}

function SpellRow({
  index,
  position,
  rowCount,
  isOrdering,
  moveRow,
  removable,
  isRowEmpty,
  removeRow,
  slots,
}) {
  const { data, update } = useSheet();
  const [folded, setFolded] = useSheetFlag(SPELLS.field(index, 'replie'));
  if (isOrdering) {
    return (
      <ListOrderItem
        title={data[SPELLS.field(index, 'nom')]}
        position={position}
        rowCount={rowCount}
        onMove={moveRow}
      />
    );
  }

  return (
    <ListItem
      className={
        folded ? 'folded' : undefined
      }
      contentClassName="capacite-content spell-content"
      bottomRight={(
        <CombatIncludeToggle
          name={SPELLS.field(index, 'combat')}
          defaultField={SPELLS.field(index, 'nom')}
          ariaLabel={t('includeSpell', { row: index + 1 })}
        />
      )}
      remove={
        removable
          ? {
            label: t('deleteSpell', { row: index + 1 }),
            requiresConfirmation: !isRowEmpty(index),
            onClick: () => removeRow(index),
          }
          : undefined
      }
    >
      <div className="spell-title-line">
        <TextField
          name={SPELLS.field(index, 'nom')}
          className="ef spell-name"
          placeholder={t('spellName')}
          aria-label={t('spellRowName', { row: index + 1 })}
        />
        <TextField
          name={SPELLS.field(index, 'niveau')}
          className="ef center spell-level"
          placeholder={t('lvl')}
          aria-label={t('spellRowLevel', { row: index + 1 })}
        />
        <AideddSearchButton fieldName={SPELLS.field(index, 'nom')} />
        <FoldButton
          folded={folded}
          onToggle={() => setFolded(!folded)}
          label={t(folded ? 'expandSpell' : 'collapseSpell', { row: index + 1 })}
        />
      </div>

      {!folded && (
        <>
          <div className="spell-facts">
            <div>
              <label htmlFor={`spell-time-${index + 1}`}>{t('castingTime')}</label>
              <TextField id={`spell-time-${index + 1}`} name={SPELLS.field(index, 'temps')} className="ef" />
            </div>
            <div>
              <label htmlFor={`spell-range-${index + 1}`}>{t('range')}</label>
              <TextField id={`spell-range-${index + 1}`} name={SPELLS.field(index, 'portee')} className="ef" />
            </div>
          </div>

          <div className="capacite-options spell-flags">
            <label className="spell-cantrip">
              <input
                type="checkbox"
                checked={isCantrip(data, index)}
                onChange={(event) => update(SPELLS.field(index, 'cantrip'), String(event.target.checked))}
              />
              {t('cantrip')}
            </label>
            {SPELL_FLAGS.map(({ field, labelKey }) => (
              <label key={field}>
                <Checkbox name={SPELLS.field(index, field)} />
                {' '}
                {t(labelKey)}
              </label>
            ))}
          </div>

          <SpellRollFields row={index} />
          <SpellSlotSpend row={index} slots={slots} />

          <div className="spell-notes-field">
            <label htmlFor={`spell-notes-${index + 1}`}>{t('notesAndDescription')}</label>
            <TextAreaField
              id={`spell-notes-${index + 1}`}
              name={SPELLS.field(index, 'notes')}
              className="ef spell-notes-input"
              placeholder={t('descriptionEffectsDetails')}
              aria-label={t('spellNotes', { row: index + 1 })}
            />
          </div>
        </>
      )}
    </ListItem>
  );
}
