import { SECTION_ICON_PATHS } from '@/shared/sheet/sectionIcons';

/** Line icons on a 24-pixel grid, drawn with the current text colour like those of the section navigation. */
const ICON_PATHS = {
  ...SECTION_ICON_PATHS,
  die: ['m12 2.8 8 4.6v9.2l-8 4.6-8-4.6V7.4Z', 'm12 7.4 4.6 7.8H7.4Z', 'M12 2.8v4.6', 'm4 7.4 3.4 7.8', 'M20 7.4l-3.4 7.8', 'm4 16.6 3.4-1.4', 'm20 16.6-3.4-1.4', 'm12 21.2-4.6-6', 'm12 21.2 4.6-6'],
  heart: ['M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10C19.5 15.4 12 20 12 20Z'],
  star: ['m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8Z'],
  search: ['M17.6 10.8a6.8 6.8 0 1 1-13.6 0 6.8 6.8 0 0 1 13.6 0Z', 'm16 16 5 5'],
  undo: ['M8.5 5 4 9.5 8.5 14', 'M4 9.5h10.5a5 5 0 0 1 0 10H11'],
  grip: ['M9 6h.01', 'M15 6h.01', 'M9 12h.01', 'M15 12h.01', 'M9 18h.01', 'M15 18h.01'],
  eye: ['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z', 'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'],
  hide: ['m4 4 16 16', 'M9.5 5.9A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.7 3.4', 'M6.2 7.6A16.6 16.6 0 0 0 2.5 12S6 18.5 12 18.5a9.4 9.4 0 0 0 4.2-1'],
  character: ['M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z', 'M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2'],
  file: ['M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z'],
  history: ['M3.5 12a8.5 8.5 0 1 0 2.8-6.3L3.5 8', 'M3.5 3.5V8H8', 'M12 7.5V12l3 2'],
  settings: ['M4 7h9', 'M17 7h3', 'M4 17h3', 'M11 17h9', 'M17 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z', 'M11 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z'],
  combat: ['M4 4l11.5 11.5', 'M20 4 8.5 15.5', 'm13 18 5-5', 'm11 18-5-5', 'm16.5 16.5 3.5 3.5', 'M7.5 16.5 4 20'],
  sheet: ['M6 3.5h9l4 4V20.5H6Z', 'M15 3.5v4h4', 'M9 12h7', 'M9 16h7'],
  link: ['M10 14a4 4 0 0 0 5.7 0l3.1-3.1a4 4 0 0 0-5.7-5.7L12 6.3', 'M14 10a4 4 0 0 0-5.7 0l-3.1 3.1a4 4 0 0 0 5.7 5.7l1.1-1.1'],
  tour: ['M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0Z', 'm15.5 8.5-2 5-5 2 2-5Z'],
  shortRest: ['M5 10h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4Z', 'M16 11h1.5a2.5 2.5 0 0 1 0 5H16', 'M8.5 7c0-1.5 1-1.5 1-3', 'M12.5 7c0-1.5 1-1.5 1-3'],
  info: ['M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0Z', 'M12 11v5', 'M12 8h.01'],
  reroll: ['M20.5 12a8.5 8.5 0 1 1-2.8-6.3L20.5 8', 'M20.5 3.5V8H16'],
  menu: ['M4 7h16', 'M4 12h16', 'M4 17h16'],
  close: ['m6 6 12 12', 'M18 6 6 18'],
  back: ['m14.5 5-7 7 7 7'],
  longRest: ['M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z'],
} as const;

export type IconName = keyof typeof ICON_PATHS;

export default function Icon({ name }: { name: IconName }) {
  return (
    <svg className="line-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {ICON_PATHS[name].map((path) => <path key={path} d={path} />)}
    </svg>
  );
}
