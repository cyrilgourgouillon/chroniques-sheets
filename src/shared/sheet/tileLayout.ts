export const TILE_CATALOG = [
  {
    id: 'header', label: 'Identité & vitalité', labelKey: 'identityVitality' as const, width: 'wide',
  },
  {
    id: 'combat', label: 'Combat', labelKey: 'combat' as const, width: 'single',
  },
  {
    id: 'caracteristiques', label: 'Caractéristiques & compétences', labelKey: 'abilitiesPanelName' as const, width: 'wide',
  },
  {
    id: 'armes', label: 'Armes', labelKey: 'weapons' as const, width: 'single',
  },
  {
    id: 'capacites', label: 'Capacités de classe', labelKey: 'classFeaturesHeading' as const, width: 'single',
  },
  {
    id: 'emplacements_sorts', label: 'Emplacements de sorts', labelKey: 'spellSlots' as const, width: 'single',
  },
  {
    id: 'sorts', label: 'Sorts', labelKey: 'spellsPanelName' as const, width: 'single',
  },
  {
    id: 'pieces', label: 'Pièces', labelKey: 'coins' as const, width: 'single',
  },
  {
    id: 'equipement', label: 'Équipement', labelKey: 'equipmentPanelName' as const, width: 'single',
  },
  {
    id: 'maitrises', label: 'Entraînements & maîtrises', labelKey: 'proficienciesPanelName' as const, width: 'single',
  },
  {
    id: 'notes', label: 'Notes', labelKey: 'notes' as const, width: 'wide',
  },
  {
    id: 'quetes', label: 'Journal de quêtes', labelKey: 'questPanelName' as const, width: 'wide',
  },
] as const;

export type TileId = (typeof TILE_CATALOG)[number]['id'];
export type TileGroup = 'top' | 'left' | 'right' | 'bottom';
export type TileLayout = Record<TileGroup, TileId[]>;

export const DEFAULT_TILE_LAYOUT: TileLayout = {
  top: ['header', 'caracteristiques'],
  left: ['combat', 'armes', 'capacites', 'pieces'],
  right: ['emplacements_sorts', 'sorts', 'equipement', 'maitrises'],
  bottom: ['notes', 'quetes'],
};

export const TILE_BY_ID = Object.fromEntries(TILE_CATALOG.map((tile) => [tile.id, tile])) as Record<
  TileId,
  (typeof TILE_CATALOG)[number]
>;
const ALWAYS_WIDE_TILE_IDS = new Set(['header', 'caracteristiques']);
const isTileId = (id: unknown): id is TileId => typeof id === 'string' && id in TILE_BY_ID;

/**
 * Read the current configuration, or migrate older saves that only had a flat
 * order and optional side/width overrides. Missing blocks in a new configuration
 * stay hidden; legacy saves get the previous complete set of blocks.
 */
export function normalizeTileLayout(
  layout: unknown,
  legacyOrder?: unknown,
  legacySides?: Record<string, unknown> | null,
  legacyWidths?: Record<string, unknown> | null,
): TileLayout {
  const source = layout && typeof layout === 'object' && !Array.isArray(layout)
    ? layout as Record<string, unknown>
    : null;

  if (!source) {
    const oldOrder = Array.isArray(legacyOrder) ? legacyOrder : [];
    const uniqueOrder: TileId[] = [...new Set<TileId>([
      'header',
      ...oldOrder.filter((id): id is TileId => isTileId(id) && id !== 'header'),
      ...TILE_CATALOG.map(({ id }) => id).filter((id) => !oldOrder.includes(id)),
    ])];
    const migrated: Record<'wide' | 'left' | 'right', TileId[]> = { wide: [], left: [], right: [] };
    uniqueOrder.forEach((id) => {
      const tile = TILE_BY_ID[id];
      const isWide = ALWAYS_WIDE_TILE_IDS.has(id)
        || legacyWidths?.[id] === true
        || (legacyWidths?.[id] !== false && tile.width === 'wide');
      if (isWide) {
        migrated.wide.push(id);
      } else {
        let side: 'left' | 'right';
        if (legacySides?.[id] === 'left' || legacySides?.[id] === 'right') {
          side = legacySides[id];
        } else {
          side = DEFAULT_TILE_LAYOUT.left.includes(id) ? 'left' : 'right';
        }
        migrated[side].push(id);
      }
    });
    return {
      top: migrated.wide.slice(0, 2),
      left: migrated.left,
      right: migrated.right,
      bottom: migrated.wide.slice(2),
    };
  }

  const explicitPlacements = Array.isArray(source.top) || Array.isArray(source.bottom);
  const groups: Array<TileGroup | 'wide'> = explicitPlacements
    ? ['top', 'left', 'right', 'bottom']
    : ['wide', 'left', 'right'];
  const normalized: TileLayout = {
    top: [], left: [], right: [], bottom: [],
  };
  const seen = new Set();
  groups.forEach((group) => {
    if (!Array.isArray(source[group])) return;
    source[group].forEach((id) => {
      if (!isTileId(id)) return;
      const tile = TILE_BY_ID[id];
      if (!tile || seen.has(id)) return;
      if (id === 'header' && group !== 'wide' && group !== 'top' && group !== 'bottom') return;
      seen.add(id);
      if (ALWAYS_WIDE_TILE_IDS.has(id) && group !== 'wide' && group !== 'top' && group !== 'bottom') {
        if (explicitPlacements || normalized.top.length < 2) normalized.top.push(id);
        else normalized.bottom.push(id);
      } else if (group === 'wide') {
        if (normalized.top.length < 2) normalized.top.push(id);
        else normalized.bottom.push(id);
      } else {
        normalized[group].push(id);
      }
    });
  });
  normalized.top = ['header', ...normalized.top.filter((id) => id !== 'header')];
  normalized.bottom = normalized.bottom.filter((id) => id !== 'header');
  return normalized;
}

export function orderedTiles(layout: TileLayout) {
  return [...layout.top, ...layout.left, ...layout.right, ...layout.bottom];
}

export function hiddenTiles(layout: TileLayout) {
  const visible = new Set(orderedTiles(layout));
  return TILE_CATALOG.filter(({ id }) => !visible.has(id));
}
