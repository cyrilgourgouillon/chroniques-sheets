import type { TileId } from '@/shared/sheet/tileLayout';
import { SheetNav } from '@/features/navigation';
import { sectionAnchor } from '@/shared/sheet/sections';
import { useTileLayout } from '@/shared/hooks/useTileLayout';
import {
  AbilitiesPanel, HeaderPanel, ProficienciesPanel, SheetFooter,
} from '@/features/character';
import { ClassFeaturesPanel, NotesPanel, QuestsPanel } from '@/features/campaign';
import { CombatPanel, WeaponsPanel } from '@/features/combat';
import { EquipmentPanel, MoneyPanel } from '@/features/inventory';
import { SpellSlotsPanel, SpellsPanel } from '@/features/magic';

import { t } from '@/shared/i18n';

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
  notes: NotesPanel,
  quetes: QuestsPanel,
} satisfies Record<TileId, React.ComponentType<any>>;

/** Props a tile needs beyond the sheet context. */
type TileProps = {
  onOpenAppearance?: () => void;
  restRequest?: unknown;
  sectionRevealRequest?: unknown;
};

export default function CharacterSheet({
  onOpenAppearance, restRequest, sectionRevealRequest, onJumpToSection, mobileToolsOpen, onToggleMobileTools,
}: {
  onOpenAppearance: () => void;
  restRequest: unknown;
  sectionRevealRequest: unknown;
  onJumpToSection: (id: TileId) => void;
  mobileToolsOpen: boolean;
  onToggleMobileTools: (keyboardActivation: boolean) => void;
}) {
  const layout = useTileLayout();

  const renderTile = (id: TileId) => {
    const Tile = TILE_COMPONENTS[id] as React.ComponentType<TileProps>;
    const tileProps = {
      ...(id === 'header' ? { onOpenAppearance, restRequest } : {}),
      ...(id === 'sorts' || id === 'quetes' ? { sectionRevealRequest } : {}),
    };
    return <Tile key={id} {...tileProps} />;
  };

  return (
    <div className="sheet-workspace">
      <SheetNav
        layout={layout}
        onJump={onJumpToSection}
        mobileToolsOpen={mobileToolsOpen}
        onToggleMobileTools={onToggleMobileTools}
      />
      <div className="sheet sheet-custom-order">
        {layout.top.map((id) => (
          <div
            key={id}
            className="tile-frame tile-frame-wide"
            id={id === 'header' ? sectionAnchor(id) : undefined}
            tabIndex={id === 'header' ? -1 : undefined}
            role={id === 'header' ? 'region' : undefined}
            aria-label={id === 'header' ? t('identityVitality') : undefined}
          >
            {renderTile(id)}
          </div>
        ))}
        {(layout.left.length > 0 || layout.right.length > 0) && (
          <div className="tile-columns">
            {(['left', 'right'] as const).map((side) => (
              <div key={side} className="tile-column" data-side={side}>
                {layout[side].map((id) => <div key={id} className="tile-frame">{renderTile(id)}</div>)}
              </div>
            ))}
          </div>
        )}
        {layout.bottom.map((id) => <div key={id} className="tile-frame tile-frame-wide">{renderTile(id)}</div>)}
        <div className="ornament">✦ ⚔ ✦</div>
        <SheetFooter />
      </div>
    </div>
  );
}
