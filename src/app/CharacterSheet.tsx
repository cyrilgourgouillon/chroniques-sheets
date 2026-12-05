import { useMemo } from 'react';
import { useSheet } from '@/shared/sheet/SheetContext';
import { normalizeTileLayout } from '@/shared/sheet/tileLayout';
import {
  AbilitiesPanel, HeaderPanel, ProficienciesPanel, SheetFooter,
} from '@/features/character';
import { ClassFeaturesPanel, NotesPanel, QuestsPanel } from '@/features/campaign';
import { CombatPanel, WeaponsPanel } from '@/features/combat';
import { EquipmentPanel, MoneyPanel } from '@/features/inventory';
import { SpellSlotsPanel, SpellsPanel } from '@/features/magic';

const TILE_COMPONENTS = {
  header: HeaderPanel,
  combat: CombatPanel,
  caracteristiques: AbilitiesPanel,
  armes: WeaponsPanel,
  capacites: ClassFeaturesPanel,
  emplacements_sorts: SpellSlotsPanel,
  sorts: SpellsPanel,
  pieces: MoneyPanel,
  equipement: EquipmentPanel,
  maitrises: ProficienciesPanel,
  quetes: QuestsPanel,
  notes: NotesPanel,
};

export default function CharacterSheet({ onOpenAppearance, restRequest, sectionRevealRequest }) {
  const { data } = useSheet();
  const layout = useMemo(
    () => normalizeTileLayout(data.tile_layout, data.tile_order, data.tile_sides, data.tile_widths),
    [data.tile_layout, data.tile_order, data.tile_sides, data.tile_widths],
  );
  const renderWideTile = (id) => {
    const Tile = TILE_COMPONENTS[id];
    return (
      <div key={id} className="tile-frame tile-frame-wide">
        <Tile {...{ ...(id === 'header' ? { onOpenAppearance, restRequest } : {}), ...(id === 'sorts' || id === 'quetes' ? { sectionRevealRequest } : {}) }} />
      </div>
    );
  };

  return (
    <div className="sheet sheet-custom-order">
      {layout.top.map(renderWideTile)}
      {(layout.left.length > 0 || layout.right.length > 0) && (
        <div className="tile-columns">
          {['left', 'right'].map((side) => (
            <div key={side} className="tile-column" data-side={side}>
              {layout[side].map((id) => {
                const Tile = TILE_COMPONENTS[id];
                const props = ['sorts', 'quetes'].includes(id) ? { sectionRevealRequest } : {};
                return <div key={id} className="tile-frame"><Tile {...props} /></div>;
              })}
            </div>
          ))}
        </div>
      )}
      {layout.bottom.map(renderWideTile)}
      <div className="ornament">&#10022; &#9876; &#10022;</div>
      <SheetFooter />
    </div>
  );
}
