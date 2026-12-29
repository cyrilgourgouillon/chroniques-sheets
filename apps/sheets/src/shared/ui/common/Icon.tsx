import { SECTION_ICON_PATHS } from '@/shared/sheet/sectionIcons';
import { ICON_PATHS as COMMON_ICON_PATHS, LineIcon } from '@chroniques/ui/controls';

/** The common ones, those of the section navigation, and what only a sheet talks about. */
const ICON_PATHS = {
  ...SECTION_ICON_PATHS,
  ...COMMON_ICON_PATHS,
  die: ['m12 2.8 8 4.6v9.2l-8 4.6-8-4.6V7.4Z', 'm12 7.4 4.6 7.8H7.4Z', 'M12 2.8v4.6', 'm4 7.4 3.4 7.8', 'M20 7.4l-3.4 7.8', 'm4 16.6 3.4-1.4', 'm20 16.6-3.4-1.4', 'm12 21.2-4.6-6', 'm12 21.2 4.6-6'],
  heart: ['M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10C19.5 15.4 12 20 12 20Z'],
  character: ['M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z', 'M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2'],
  companions: ['M12.5 8.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z', 'M2.5 20v-1.5A4.5 4.5 0 0 1 7 14h4a4.5 4.5 0 0 1 4.5 4.5V20', 'M15.5 5.2a3.5 3.5 0 0 1 0 6.6', 'M18 14.2a4.5 4.5 0 0 1 3.5 4.3V20'],
  session: ['M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0Z', 'M7.5 5.5H4.5V7a3 3 0 0 0 3.1 3', 'M16.5 5.5h3V7a3 3 0 0 1-3.1 3', 'M12 14v3.5', 'M8.5 20.5c0-2 1.5-3 3.5-3s3.5 1 3.5 3Z'],
  notebook: ['M6.5 3.5h11a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5h-11Z', 'M6.5 3.5v17', 'M4 7.5h4', 'M4 12h4', 'M4 16.5h4', 'm13 8 1.1 2.4 2.4 1.1-2.4 1.1L13 15l-1.1-2.4-2.4-1.1 2.4-1.1Z'],
  combat: ['M4 4l11.5 11.5', 'M20 4 8.5 15.5', 'm13 18 5-5', 'm11 18-5-5', 'm16.5 16.5 3.5 3.5', 'M7.5 16.5 4 20'],
  sheet: ['M6 3.5h9l4 4V20.5H6Z', 'M15 3.5v4h4', 'M9 12h7', 'M9 16h7'],
  tour: ['M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0Z', 'm15.5 8.5-2 5-5 2 2-5Z'],
  shortRest: ['M5 10h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4Z', 'M16 11h1.5a2.5 2.5 0 0 1 0 5H16', 'M8.5 7c0-1.5 1-1.5 1-3', 'M12.5 7c0-1.5 1-1.5 1-3'],
  reroll: ['M20.5 12a8.5 8.5 0 1 1-2.8-6.3L20.5 8', 'M20.5 3.5V8H16'],
  throw: ['m15 5.5 5.6 3.2v6.6L15 18.5l-5.6-3.2V8.7Z', 'M9.4 8.7 15 12l5.6-3.3', 'M15 12v6.5', 'M3 9h3', 'M2 12.5h4', 'M3 16h3'],
  longRest: ['M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z'],
} as const;

export type IconName = keyof typeof ICON_PATHS;

export default function Icon({ name }: { name: IconName }) {
  return <LineIcon paths={ICON_PATHS[name]} />;
}
