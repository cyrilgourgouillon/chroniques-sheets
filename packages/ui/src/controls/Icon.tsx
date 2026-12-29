/** What every application shows in the same way. On a 24-pixel grid, each stroke on its own. */
export const ICON_PATHS = {
  star: ['m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8Z'],
  search: ['M17.6 10.8a6.8 6.8 0 1 1-13.6 0 6.8 6.8 0 0 1 13.6 0Z', 'm16 16 5 5'],
  undo: ['M8.5 5 4 9.5 8.5 14', 'M4 9.5h10.5a5 5 0 0 1 0 10H11'],
  redo: ['M15.5 5 20 9.5 15.5 14', 'M20 9.5H9.5a5 5 0 0 0 0 10H13'],
  grip: ['M9 6h.01', 'M15 6h.01', 'M9 12h.01', 'M15 12h.01', 'M9 18h.01', 'M15 18h.01'],
  eye: ['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z', 'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'],
  hide: ['m4 4 16 16', 'M9.5 5.9A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.7 3.4', 'M6.2 7.6A16.6 16.6 0 0 0 2.5 12S6 18.5 12 18.5a9.4 9.4 0 0 0 4.2-1'],
  file: ['M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z'],
  history: ['M3.5 12a8.5 8.5 0 1 0 2.8-6.3L3.5 8', 'M3.5 3.5V8H8', 'M12 7.5V12l3 2'],
  settings: ['M4 7h9', 'M17 7h3', 'M4 17h3', 'M11 17h9', 'M17 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z', 'M11 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z'],
  link: ['M10 14a4 4 0 0 0 5.7 0l3.1-3.1a4 4 0 0 0-5.7-5.7L12 6.3', 'M14 10a4 4 0 0 0-5.7 0l-3.1 3.1a4 4 0 0 0 5.7 5.7l1.1-1.1'],
  info: ['M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0Z', 'M12 11v5', 'M12 8h.01'],
  menu: ['M4 7h16', 'M4 12h16', 'M4 17h16'],
  close: ['m6 6 12 12', 'M18 6 6 18'],
  add: ['M12 5v14', 'M5 12h14'],
  order: ['M8 19V5', 'm4 9 4-4 4 4', 'M16 5v14', 'm20 15-4 4-4-4'],
  back: ['m14.5 5-7 7 7 7'],
  palette: ['M12 3.5a8.5 8.5 0 0 0 0 17c1.3 0 2-.8 2-1.8 0-1.2-.9-1.6-.9-2.6 0-.9.7-1.6 1.7-1.6h2.2a3.5 3.5 0 0 0 3.5-3.6C20.5 6.7 16.7 3.5 12 3.5Z', 'M7.5 12.5h.01', 'M9 8.5h.01', 'M13 7h.01', 'M16.7 9.5h.01'],
  screen: ['M3.5 5h17v11.5h-17Z', 'M12 16.5V20', 'M8.5 20h7'],
  panels: ['M4 4.5h7v8H4Z', 'M4 16h7v3.5H4Z', 'M14.5 4.5H20V8h-5.5Z', 'M14.5 11.5H20v8h-5.5Z'],
  expand: ['M4 9V4h5', 'M15 4h5v5', 'M20 15v5h-5', 'M9 20H4v-5'],
} as const;

export type CommonIconName = keyof typeof ICON_PATHS;

/** A line icon, drawn with the current text colour. An application adds its own strokes to the common ones. */
export function LineIcon({ paths }: { paths: readonly string[] }) {
  return (
    <svg className="line-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {paths.map((path) => <path key={path} d={path} />)}
    </svg>
  );
}

export function Icon({ name }: { name: CommonIconName }) {
  return <LineIcon paths={ICON_PATHS[name]} />;
}
