import type { TileId } from './tileLayout';

/** One line icon for each block of the sheet, on a 24-pixel grid. */
export const SECTION_ICON_PATHS: Record<TileId, string[]> = {
  header: ['M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z', 'M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2'],
  combat: ['M5 19 19 5', 'm7 5 2 2', 'm5 7 2 2', 'm17 15 2 2', 'm15 17 2 2', 'M5 5l4 4'],
  caracteristiques: ['M12 3 20 7v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7l8-4Z', 'm8 12 2.5 2.5L16 9'],
  armes: ['M5 19 19 5', 'm14 5 5 5', 'm5 14 5 5', 'M4 20l4-1'],
  capacites: ['m12 3 2.4 5.2L20 10l-5.6 1.8L12 17l-2.4-5.2L4 10l5.6-1.8L12 3Z', 'M19 15v4', 'M17 17h4'],
  emplacements_sorts: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'],
  sorts: ['M5 4h5a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H5z', 'M19 4h-3a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h3z'],
  pieces: ['M12 3v18', 'M17 7.5c0-1.4-1.8-2.5-4.5-2.5S8 6.1 8 7.5s1.8 2.5 4.5 2.5S17 11.1 17 12.5 15.2 15 12.5 15 8 13.9 8 12.5', 'M5 19h14'],
  equipement: ['M5 8h14l1 12H4L5 8Z', 'M9 8V6a3 3 0 0 1 6 0v2', 'M9 12v1', 'M15 12v1'],
  maitrises: ['M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z', 'm9 12 2 2 4-4'],
  quetes: ['M5 21V4', 'M5 5c5-3 9 3 14 0v10c-5 3-9-3-14 0'],
  notes: ['M6 4h12v16H6z', 'M9 8h6', 'M9 12h6', 'M9 16h4'],
};
