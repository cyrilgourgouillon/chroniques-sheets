import { DEFAULT_THEME } from '@/shared/sheet/defaults';
import {
  D20_COLOR_FIELD, D20_COLORS, d20ColorOf, DICE_SET_FIELD, diceColorOf, diceSetNamed, diceSetOf, hasOneColor, hasRandomDice, keepsItsD20, openDiceSets, RANDOM_DICE, type D20Color, type DiceSetId,
} from '@/features/dice/model';
import { inBothLanguages, t, type TranslationKey } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';
import type { PaletteAction, PaletteEffect, PaletteEntry } from './paletteTypes';
import { normalized } from './search';

/** What the sheet and its dice can wear. These lists are long: they show whole when they are asked for by their own name. */
export type LookKind = 'theme' | 'dice' | 'color';

/** The first one is what the command types for the player. */
const NAMES: Record<LookKind, Record<'fr' | 'en', readonly string[]>> = {
  theme: { fr: ['thème', 'thèmes'], en: ['theme', 'themes'] },
  dice: { fr: ['jeu de dés', 'jeux de dés'], en: ['dice set', 'dice sets'] },
  color: { fr: ['couleur des dés', 'couleur du d20', 'couleur du dé'], en: ['dice colour', 'dice color', 'd20 colour', 'd20 color', 'colour of the dice', 'color of the dice', 'colour of the d20', 'color of the d20'] },
};

/** `thème`, `jeu de dés`: which list this text asks for. */
export function lookNamed(text: string): LookKind | null {
  const asked = normalized(text).trim();
  return (['theme', 'dice', 'color'] as const).find((kind) => [...NAMES[kind].fr, ...NAMES[kind].en].some((name) => normalized(name) === asked)) ?? null;
}

/** Types the name of the list, and leaves room for that of the one wanted. */
export const browseEffect = (kind: LookKind, language: 'fr' | 'en'): PaletteEffect => ({ type: 'complete', query: `${NAMES[kind][language][0]} ` });

const wearAction = (isWorn: boolean, field: string, value: string, message: string): PaletteAction => ({
  id: 'apply',
  label: t(isWorn ? 'paletteWorn' : 'paletteApply'),
  disabled: isWorn,
  effect: { type: 'change', change: (sheet) => ({ ...sheet, [field]: value }), message },
});

export function themeEntries(data: SheetData, themes: readonly { value: string; labelKey: TranslationKey }[]): PaletteEntry[] {
  const worn = fieldText(data.theme) || DEFAULT_THEME;
  return themes.map(({ value, labelKey }) => ({
    key: `theme-${value}`,
    icon: 'star',
    look: { kind: 'theme', value },
    isWorn: value === worn,
    kind: t('paletteTheme'),
    title: t(labelKey),
    words: `${inBothLanguages(labelKey)} ${inBothLanguages('paletteTheme')} couleur color`,
    rank: 14,
    actions: [wearAction(value === worn, 'theme', value, t('paletteThemeNamed', { theme: t(labelKey) }))],
  }));
}

/** The sets already found, or whichever comes. The others are never named here, and there is nothing to choose before the first one. */
export function diceSetEntries(data: SheetData, found: readonly DiceSetId[]): PaletteEntry[] {
  const worn = hasRandomDice(data) ? RANDOM_DICE : diceSetOf(data);
  const sets = openDiceSets(found, worn);
  if (sets.length < 2) return [];
  return [...sets, { id: RANDOM_DICE, nameKey: 'randomDice' } as const].map(({ id, nameKey }) => ({
    key: `dice-set-${id}`,
    icon: 'die',
    look: { kind: 'dice', value: id },
    isWorn: id === worn,
    kind: t('diceSet'),
    title: t(nameKey),
    words: `${inBothLanguages(nameKey)} ${id === RANDOM_DICE ? '' : diceSetNamed(id).alsoCalled ?? ''} ${inBothLanguages('diceSet')}`,
    rank: 14,
    actions: [wearAction(id === worn, DICE_SET_FIELD, id, t('diceSetNamed', { name: t(nameKey) }))],
  }));
}

/** What the d20 is dyed with, or all the dice of a set that has a single colour. Nothing for a sun, which keeps its own. */
export function diceColorEntries(data: SheetData): PaletteEntry[] {
  const set = hasRandomDice(data) ? null : diceSetOf(data);
  if (set && keepsItsD20(set)) return [];
  const whole = set && hasOneColor(set) ? set : null;
  const worn = set ? diceColorOf(data, set) : d20ColorOf(data);
  const kind = t(whole ? 'diceColor' : 'd20Color');
  const nameOf = (color: D20Color) => {
    if (color !== 'set') return t(color);
    return t(whole ? 'ownColor' : 'paletteLikeOthers');
  };
  return D20_COLORS.map((color) => ({
    key: `dice-color-${color}`,
    icon: 'die',
    look: { kind: 'color', value: color, whole },
    isWorn: color === worn,
    kind,
    title: nameOf(color),
    words: `${color === 'set' ? '' : inBothLanguages(color)} ${inBothLanguages('diceColor')} ${inBothLanguages('d20Color')}`,
    rank: 15,
    actions: [wearAction(color === worn, D20_COLOR_FIELD, color, t('paletteFact', { name: kind, value: nameOf(color) }))],
  }));
}
