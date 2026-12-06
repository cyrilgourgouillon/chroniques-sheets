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
import { useListRows } from '@/shared/hooks/useListRows';
import { useListFolding } from '@/shared/hooks/useListFolding';
import { useSheet, useSheetFlag } from '@/shared/sheet/SheetContext';
import { isCantrip } from '@/features/magic/model';
import { range } from '@/shared/utils/range';
import {
  DEFAULT_SPELLCASTING_ABILITY,
  derivedSpellAttackBonus,
  derivedSpellSaveDC,
  derivedSpellcastingModifier,
  formatModifier,
} from '@/features/character/model';

const SPELL_META_FIELDS = [
  {
    label: "Modificateur d'incantation",
    name: 'modificateur_incantation',
    hint: (data) => formatModifier(derivedSpellcastingModifier(data)),
  },
  {
    label: 'DD de sauvegarde',
    name: 'dd_sauvegarde',
    hint: (data) => String(derivedSpellSaveDC(data)),
  },
  {
    label: "Bonus d'attaque des sorts",
    name: 'bonus_attaque_sort',
    hint: (data) => formatModifier(derivedSpellAttackBonus(data)),
  },
];
const SPELL_FLAGS = [
  { field: 'concentration', letter: 'Concentration' },
  { field: 'rituel', letter: 'Rituel' },
  { field: 'materiel', letter: 'Mat\u00e9riel' },
];

export default function SpellsPanel({ sectionRevealRequest }) {
  const {
    rowCount,
    removable,
    isRowEmpty,
    addRow,
    removeRow,
    isOrdering,
    order,
    startOrdering,
    cancelOrdering,
    saveOrdering,
    moveRow,
  } = useListRows(SPELLS);
  const { foldedCount, foldAll, unfoldAll } = useListFolding(SPELLS, rowCount);
  const { data, update } = useSheet();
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
    <Panel id="sorts" title="Sorts Mineurs & Sorts Préparés">
      <div className="spell-meta-grid">
        <div>
          <div className="meta-label">Caractéristique d&apos;incantation</div>
          <CharacteristicSelect
            name="caracteristique_incantation"
            fallback={DEFAULT_SPELLCASTING_ABILITY}
            className="ef center"
            aria-label="Caractéristique d’incantation"
          />
        </div>
        {SPELL_META_FIELDS.map(({ label, name, hint }) => (
          <div className="spell-derived-field" key={name}>
            <label htmlFor={name}>{label}</label>
            <TextField
              id={name}
              name={name}
              className="ef center derived"
              placeholder={hint(data)}
            />
          </div>
        ))}
      </div>
      <p className="combat-include-help">Cochez &quot;Résumé combat&quot; pour ajouter un sort au résumé de combat.</p>
      {!isOrdering && (
        <div className="spell-filter-row" role="group" aria-label="Filtres de sorts">
          <label className="spell-filter-search">
            <span>Rechercher</span>
            <input className="ef" type="search" value={nameFilter} onChange={(event) => setNameFilter(event.target.value)} placeholder="Nom du sort" />
          </label>
          <label className="spell-filter-level">
            <span>Niveau</span>
            <select className="ef" value={levelFilter} onChange={(event) => setLevelFilter(event.target.value)}>
              <option value="all">Tous</option>
              <option value="cantrip">Cantrips / sorts mineurs</option>
              {range(9).map((level) => <option value={String(level + 1)} key={level}>{level + 1}</option>)}
            </select>
          </label>
          <label>
            <input type="checkbox" checked={ritualOnly} onChange={(event) => setRitualOnly(event.target.checked)} />
            {' '}
            Rituel
          </label>
          <label>
            <input type="checkbox" checked={concentrationOnly} onChange={(event) => setConcentrationOnly(event.target.checked)} />
            {' '}
            Concentration
          </label>
          <label>
            <input type="checkbox" checked={combatOnly} onChange={(event) => setCombatOnly(event.target.checked)} />
            {' '}
            Combat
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
      <ListFoldControls
        foldedCount={foldedCount}
        rowCount={rowCount}
        foldAll={foldAll}
        unfoldAll={unfoldAll}
        isOrdering={isOrdering}
        orderingDisabled={visibleSpells.length !== rowCount}
        onStartOrdering={startOrdering}
        onSaveOrdering={saveOrdering}
        onCancelOrdering={cancelOrdering}
      />
      <ul className={`capacite-list spell-list${data.compact_spells === 'true' ? ' compact-list' : ''}`}>
        {(isOrdering ? order : visibleSpells).map((index, position) => (
          <SpellRow
            key={index}
            index={index}
            position={position}
            rowCount={rowCount}
            isOrdering={isOrdering}
            moveRow={moveRow}
            removable={removable}
            isRowEmpty={isRowEmpty}
            removeRow={removeRow}
          />
        ))}
      </ul>
      {!isOrdering && visibleSpells.length === 0 && <p className="filter-empty">Aucun sort ne correspond à ces filtres.</p>}
      {!isOrdering && <AddRowButton label="Ajouter un sort" onClick={addRow} />}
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
          ariaLabel={`Inclure sort ${index + 1} dans le résumé de combat`}
        />
      )}
      remove={
        removable
          ? {
            label: `Supprimer le sort ${index + 1}`,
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
          placeholder="Nom du sort"
          aria-label={`Nom du sort ${index + 1}`}
        />
        <TextField
          name={SPELLS.field(index, 'niveau')}
          className="ef center spell-level"
          placeholder="Niv."
          aria-label={`Niveau du sort ${index + 1}`}
        />
        <AideddSearchButton fieldName={SPELLS.field(index, 'nom')} />
        <FoldButton
          folded={folded}
          onToggle={() => setFolded(!folded)}
          label={folded ? `D\u00e9plier le sort ${index + 1}` : `Replier le sort ${index + 1}`}
        />
      </div>

      {!folded && (
        <>
          <div className="spell-facts">
            <div>
              <label htmlFor={`spell-time-${index + 1}`}>Temps d’incantation</label>
              <TextField id={`spell-time-${index + 1}`} name={SPELLS.field(index, 'temps')} className="ef" />
            </div>
            <div>
              <label htmlFor={`spell-range-${index + 1}`}>Portée</label>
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
              Cantrip / sort mineur
            </label>
            {SPELL_FLAGS.map(({ field, letter }) => (
              <label key={field}>
                <Checkbox name={SPELLS.field(index, field)} />
                {' '}
                {letter}
              </label>
            ))}
          </div>

          <div className="spell-notes-field">
            <label htmlFor={`spell-notes-${index + 1}`}>Notes et description</label>
            <TextAreaField
              id={`spell-notes-${index + 1}`}
              name={SPELLS.field(index, 'notes')}
              className="ef spell-notes-input"
              placeholder="Description, effets, détails…"
              aria-label={`Notes et description du sort ${index + 1}`}
            />
          </div>
        </>
      )}
    </ListItem>
  );
}
