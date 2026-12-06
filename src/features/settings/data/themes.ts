import { DEFAULT_THEME } from '@/shared/sheet/defaults';

export { DEFAULT_THEME } from '@/shared/sheet/defaults';

export const THEMES = [
  { value: 'fighter', label: 'Guerrier' },
  { value: 'rogue', label: 'Roublard' },
  { value: 'wizard', label: 'Magicien' },
  { value: 'druid', label: 'Druide' },
  { value: 'paladin', label: 'Paladin' },
  { value: 'necromancer', label: 'Nécromancien' },
  { value: 'barbarian', label: 'Barbare' },
  { value: 'assassin', label: 'Assassin' },
  { value: 'bard', label: 'Barde' },
  { value: 'monk', label: 'Moine' },
  { value: 'warlock', label: 'Occultiste' },
  { value: 'ranger', label: 'Rôdeur' },
] as const;

export type Theme = (typeof THEMES)[number]['value'];
