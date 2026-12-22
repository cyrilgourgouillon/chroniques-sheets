import { DEFAULT_THEME } from '@/shared/sheet/defaults';

export { DEFAULT_THEME } from '@/shared/sheet/defaults';

export const THEMES = [
  { value: 'fighter', labelKey: 'fighter' as const },
  { value: 'rogue', labelKey: 'rogue' as const },
  { value: 'wizard', labelKey: 'wizard' as const },
  { value: 'druid', labelKey: 'druid' as const },
  { value: 'paladin', labelKey: 'paladin' as const },
  { value: 'necromancer', labelKey: 'necromancer' as const },
  { value: 'barbarian', labelKey: 'barbarian' as const },
  { value: 'assassin', labelKey: 'assassin' as const },
  { value: 'bard', labelKey: 'bard' as const },
  { value: 'monk', labelKey: 'monk' as const },
  { value: 'warlock', labelKey: 'warlock' as const },
  { value: 'ranger', labelKey: 'ranger' as const },
] as const;

export type Theme = (typeof THEMES)[number]['value'];
