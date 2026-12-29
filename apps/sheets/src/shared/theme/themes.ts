import { CLASSIC_THEMES } from '@chroniques/ui';
import type { TranslationKey } from '@/shared/i18n';

interface ThemeEntry {
  value: string;
  labelKey: TranslationKey;
  /** The dice set it is found with. Until then, nothing says that it exists. */
  comesWith?: string;
  /** It is made for pale tiles, or for dark ones: the choice of the player does not change them. */
  hasOwnTiles?: boolean;
}

/** Those of every application, four lines of six. Then those that come with dice: one more line. Their colours are in `packages/ui/src/themes.css`. */
export const THEMES = [
  ...CLASSIC_THEMES.map((theme) => ({ ...theme, labelKey: theme.value })),
  {
    value: 'copybook', labelKey: 'copybook', comesWith: 'paper', hasOwnTiles: true,
  },
  {
    value: 'terminal', labelKey: 'terminal', comesWith: 'code', hasOwnTiles: true,
  },
  {
    value: 'obsidian', labelKey: 'obsidianDice', comesWith: 'obsidian', hasOwnTiles: true,
  },
  {
    value: 'night', labelKey: 'nightDice', comesWith: 'night', hasOwnTiles: true,
  },
  {
    value: 'kintsugi', labelKey: 'kintsugiDice', comesWith: 'kintsugi', hasOwnTiles: true,
  },
  {
    value: 'eclipse', labelKey: 'eclipseDice', comesWith: 'eclipse', hasOwnTiles: true,
  },
] as const satisfies readonly ThemeEntry[];

export type Theme = (typeof THEMES)[number]['value'];

const ENTRIES: readonly (ThemeEntry & { value: Theme })[] = THEMES;

/** Those one can choose. The sheet may already wear one that this browser has not found: it keeps it. */
export const openThemes = (found: readonly string[], current?: string) => ENTRIES.filter(({ value, comesWith }) => !comesWith || value === current || found.includes(comesWith));

/** The theme that is found along with these dice. */
export const themeFoundWith = (set: string) => ENTRIES.find(({ comesWith }) => comesWith === set);

/** Whether it is one of those that are found. */
export const isFoundTheme = (theme: string) => ENTRIES.some((entry) => entry.value === theme && entry.comesWith);

export const keepsItsTiles = (theme: string) => ENTRIES.some((entry) => entry.value === theme && entry.hasOwnTiles);
