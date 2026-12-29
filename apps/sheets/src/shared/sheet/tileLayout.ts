export const TILE_CATALOG = [
  { id: 'header', width: 'wide' },
  { id: 'combat', width: 'single' },
  { id: 'caracteristiques', width: 'wide' },
  { id: 'armes', width: 'single' },
  { id: 'capacites', width: 'single' },
  { id: 'emplacements_sorts', width: 'single' },
  { id: 'sorts', width: 'single' },
  { id: 'pieces', width: 'single' },
  { id: 'equipement', width: 'single' },
  { id: 'maitrises', width: 'single' },
  { id: 'notes', width: 'wide' },
  { id: 'quetes', width: 'wide' },
] as const;

export type TileId = (typeof TILE_CATALOG)[number]['id'];
/** The parts of a page as the format describes them. The current page only has two columns: see `features/layout`. */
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
/** Before 6.0 the identity was always the first block. Its story now has a place of its own in the columns. */
const isPlacedStory = (id: TileId, group: string) => id === 'header' && (group === 'left' || group === 'right');
const isTileId = (id: unknown): id is TileId => typeof id === 'string' && id in TILE_BY_ID;

const isObject = (value: unknown): value is Record<string, unknown> => (
  value !== null && typeof value === 'object' && !Array.isArray(value)
);
const asRecord = (value: unknown): Record<string, unknown> => (isObject(value) ? value : {});

/**
 * Read the current configuration, or migrate older saves that only had a flat
 * order and optional side/width overrides. Missing blocks in a new configuration
 * stay hidden; legacy saves get the previous complete set of blocks.
 */
export function normalizeTileLayout(
  layout: unknown,
  legacyOrder?: unknown,
  sides?: unknown,
  widths?: unknown,
): TileLayout {
  const legacySides = asRecord(sides);
  const legacyWidths = asRecord(widths);
  const source = isObject(layout) ? layout : null;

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
        || legacyWidths[id] === true
        || (legacyWidths[id] !== false && tile.width === 'wide');
      if (isWide) {
        migrated.wide.push(id);
      } else {
        let side: 'left' | 'right';
        if (legacySides[id] === 'left' || legacySides[id] === 'right') {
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
      seen.add(id);
      if (ALWAYS_WIDE_TILE_IDS.has(id) && !isPlacedStory(id, group) && group !== 'wide' && group !== 'top' && group !== 'bottom') {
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
  if (normalized.left.includes('header') || normalized.right.includes('header')) return normalized;
  normalized.top = ['header', ...normalized.top.filter((id) => id !== 'header')];
  normalized.bottom = normalized.bottom.filter((id) => id !== 'header');
  return normalized;
}

export function orderedTiles(layout: TileLayout) {
  return [...layout.top, ...layout.left, ...layout.right, ...layout.bottom];
}
