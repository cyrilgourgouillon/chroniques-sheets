import type { Preferences } from './preferences';

/**
 * Until 5.2 the preferences were fields of the sheet, stored as text. Older files and
 * sheets still carry them: they seed the preferences of the browser once, then are ignored.
 * Those that came later have never been in a sheet.
 */
export const SHEET_FIELD_OF_PREFERENCE: Readonly<Record<Exclude<keyof Preferences, 'criticalEffects' | 'darkTiles'>, string>> = {
  reduceMotion: 'reduce_motion',
  dismissDiceOnClick: 'dismiss_dice_on_click',
  manualDiceThrow: 'manual_dice_throw',
  diceThrowPower: 'dice_throw_power',
  diceSpinPower: 'dice_spin_power',
  diceSize: 'dice_size',
};

export const isFormerSheetField = (field: string) => Object.values(SHEET_FIELD_OF_PREFERENCE).includes(field);
