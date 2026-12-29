interface ThemeEntry {
  value: string;
  /** It is made for dark tiles: the choice of the player does not change them. */
  hasOwnTiles?: boolean;
}

/** The themes that every application offers: the classes, a few moods and the best known code editors. Their colours are in `themes.css`. */
export const CLASSIC_THEMES = [
  { value: 'fighter' },
  { value: 'rogue' },
  { value: 'wizard' },
  { value: 'druid' },
  { value: 'paladin' },
  { value: 'necromancer' },
  { value: 'barbarian' },
  { value: 'assassin' },
  { value: 'bard' },
  { value: 'monk' },
  { value: 'warlock' },
  { value: 'ranger' },
  { value: 'cleric' },
  { value: 'sorcerer' },
  { value: 'artificer' },
  { value: 'vigil', hasOwnTiles: true },
  { value: 'feywild' },
  { value: 'hells' },
  { value: 'storm' },
  { value: 'darkula', hasOwnTiles: true },
  { value: 'monokai', hasOwnTiles: true },
  { value: 'solarized' },
  { value: 'commit' },
  { value: 'synthwave', hasOwnTiles: true },
] as const satisfies readonly ThemeEntry[];

export type ClassicTheme = (typeof CLASSIC_THEMES)[number]['value'];
export const DEFAULT_THEME: ClassicTheme = 'fighter';

export const themeNames = {
  fighter: { fr: 'Guerrier', en: 'Fighter' },
  rogue: { fr: 'Roublard', en: 'Rogue' },
  wizard: { fr: 'Magicien', en: 'Wizard' },
  druid: { fr: 'Druide', en: 'Druid' },
  paladin: { fr: 'Paladin', en: 'Paladin' },
  necromancer: { fr: 'Nécromancien', en: 'Necromancer' },
  barbarian: { fr: 'Barbare', en: 'Barbarian' },
  assassin: { fr: 'Assassin', en: 'Assassin' },
  bard: { fr: 'Barde', en: 'Bard' },
  monk: { fr: 'Moine', en: 'Monk' },
  warlock: { fr: 'Occultiste', en: 'Warlock' },
  ranger: { fr: 'Rôdeur', en: 'Ranger' },
  cleric: { fr: 'Clerc', en: 'Cleric' },
  sorcerer: { fr: 'Ensorceleur', en: 'Sorcerer' },
  artificer: { fr: 'Artificier', en: 'Artificer' },
  vigil: { fr: 'Veillée', en: 'Night watch' },
  feywild: { fr: 'Féerie', en: 'Feywild' },
  hells: { fr: 'Enfers', en: 'Hells' },
  storm: { fr: 'Orage', en: 'Storm' },
  darkula: { fr: 'Darkula', en: 'Darkula' },
  monokai: { fr: 'Monokai', en: 'Monokai' },
  solarized: { fr: 'Solarized', en: 'Solarized' },
  commit: { fr: 'Commit', en: 'Commit' },
  synthwave: { fr: 'Synthwave', en: 'Synthwave' },
} as const satisfies Record<ClassicTheme, { fr: string; en: string }>;
