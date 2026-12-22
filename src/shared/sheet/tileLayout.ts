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
/** From the top of the page to its end. The columns stand side by side between two full-width parts. */
export const TILE_GROUPS = ['top', 'left', 'right', 'bottom'] as const;
export type TileGroup = typeof TILE_GROUPS[number];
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

const isWide = (group: TileGroup) => group === 'top' || group === 'bottom';

/** The identity stays at the top, and the skills need the whole width. */
export const canPlaceTile = (id: TileId, group: TileGroup) => id !== 'header' && (isWide(group) || !ALWAYS_WIDE_TILE_IDS.has(id));

export const tileGroupOf = (layout: TileLayout, id: TileId) => TILE_GROUPS.find((group) => layout[group].includes(id)) ?? null;

export const hideTile = (layout: TileLayout, id: TileId): TileLayout => (id === 'header' ? layout : {
  top: layout.top.filter((tile) => tile !== id),
  left: layout.left.filter((tile) => tile !== id),
  right: layout.right.filter((tile) => tile !== id),
  bottom: layout.bottom.filter((tile) => tile !== id),
});

/** Puts a block at a place counted among the others, from wherever it was, hidden included. */
export function placeTile(layout: TileLayout, id: TileId, group: TileGroup, index: number): TileLayout {
  if (!canPlaceTile(id, group)) return layout;
  const next = hideTile(layout, id);
  const position = Math.max(group === 'top' ? 1 : 0, Math.min(index, next[group].length));
  next[group].splice(position, 0, id);
  return TILE_GROUPS.every((name) => next[name].join() === layout[name].join()) ? layout : next;
}

/** Shows a block again, at the end of the part it belongs to by default. */
export function showTile(layout: TileLayout, id: TileId): TileLayout {
  const group = tileGroupOf(DEFAULT_TILE_LAYOUT, id) ?? 'bottom';
  return placeTile(layout, id, group, layout[group].length);
}

export type TileDirection = 'up' | 'down' | 'left' | 'right';

/** One step with an arrow key. Past the end of a part, the block goes on into the next one. */
export function nudgeTile(layout: TileLayout, id: TileId, direction: TileDirection): TileLayout {
  const group = tileGroupOf(layout, id);
  if (!group) return layout;
  const index = layout[group].indexOf(id);
  if (direction === 'left' || direction === 'right') {
    if (group === direction) return layout;
    return placeTile(layout, id, direction, isWide(group) && group === 'bottom' ? layout[direction].length : Math.min(index, layout[direction].length));
  }
  const step = direction === 'up' ? -1 : 1;
  const first = group === 'top' ? 1 : 0;
  const inside = index + step;
  if (inside >= first && inside < layout[group].length) return placeTile(layout, id, group, inside);
  const path: TileGroup[] = ['top', group === 'right' || !layout.left.length ? 'right' : 'left', 'bottom'];
  const next = path.slice(direction === 'up' ? 0 : path.indexOf(group) + 1, direction === 'up' ? path.indexOf(group) : undefined);
  const target = (direction === 'up' ? next.reverse() : next).find((name) => canPlaceTile(id, name));
  return target ? placeTile(layout, id, target, direction === 'up' ? layout[target].length : 0) : layout;
}
