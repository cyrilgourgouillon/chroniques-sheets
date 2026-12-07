import { DEFAULT_THEME } from '@/shared/sheet/defaults';

export { DEFAULT_THEME } from '@/shared/sheet/defaults';

export const THEMES = [
  { value: 'fighter', label: 'Guerrier', labelKey: 'fighter' as const },
  { value: 'rogue', label: 'Roublard', labelKey: 'rogue' as const },
  { value: 'wizard', label: 'Magicien', labelKey: 'wizard' as const },
  { value: 'druid', label: 'Druide', labelKey: 'druid' as const },
  { value: 'paladin', label: 'Paladin', labelKey: 'paladin' as const },
  { value: 'necromancer', label: 'Nécromancien', labelKey: 'necromancer' as const },
  { value: 'barbarian', label: 'Barbare', labelKey: 'barbarian' as const },
  { value: 'assassin', label: 'Assassin', labelKey: 'assassin' as const },
  { value: 'bard', label: 'Barde', labelKey: 'bard' as const },
  { value: 'monk', label: 'Moine', labelKey: 'monk' as const },
  { value: 'warlock', label: 'Occultiste', labelKey: 'warlock' as const },
  { value: 'ranger', label: 'Rôdeur', labelKey: 'ranger' as const },
] as const;

export type Theme = (typeof THEMES)[number]['value'];
