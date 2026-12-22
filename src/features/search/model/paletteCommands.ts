import {
  getLanguage, inBothLanguages, t, type TranslationKey,
} from '@/shared/i18n';
import type { SheetData } from '@/shared/sheet/types';
import type { IconName } from '@/shared/ui/common/Icon';
import type { PaletteEffect, PaletteEntry, ShellCommand } from './paletteTypes';

export interface PaletteContext {
  data: SheetData;
  /** The blocks shown on the sheet. */
  visible: ReadonlySet<string>;
  combatView: boolean;
  /** What undoing would take back, when there is something. */
  lastChange: string | null;
  characters: { id: string; label: string; detail: string }[];
  themes: readonly { value: string; labelKey: TranslationKey }[];
}

interface CommandOptions {
  titleKey: TranslationKey;
  /** Other ways to ask for it, in either language. */
  words?: string;
  detail?: string;
  shortcut?: readonly string[];
  effect: PaletteEffect;
  rank?: number;
}

const command = (id: string, icon: IconName, {
  titleKey, words = '', detail, shortcut, effect, rank = 11,
}: CommandOptions): PaletteEntry => ({
  key: `command-${id}`,
  icon,
  kind: t('paletteCommand'),
  title: t(titleKey),
  detail,
  words: `${inBothLanguages(titleKey)} ${words}`,
  shortcut,
  rank,
  actions: [{ id: 'run', label: t('paletteRun'), effect }],
});

const shell = (name: ShellCommand, value?: string): PaletteEffect => ({ type: 'shell', command: name, value });

export function commandEntries({
  data, combatView, lastChange, characters, themes,
}: PaletteContext): PaletteEntry[] {
  const inspired = data.inspiration === 'true';
  const nextLanguage = getLanguage() === 'fr' ? 'en' : 'fr';
  return [
    command('combat', combatView ? 'sheet' : 'combat', {
      titleKey: combatView ? 'paletteOpenSheet' : 'paletteOpenCombat', words: 'resume fiche combat summary sheet', shortcut: ['R'], effect: shell('toggle-combat'), rank: 7,
    }),
    ...(lastChange ? [command('undo', 'undo', {
      titleKey: 'paletteUndo', words: 'defaire revenir ctrl z revert', detail: lastChange, shortcut: ['Ctrl', 'Z'], effect: shell('undo'), rank: 7,
    })] : []),
    command('rest-court', 'shortRest', {
      titleKey: 'shortRest', words: 'repos rest dormir', effect: shell('rest', 'court'), rank: 7,
    }),
    command('rest-long', 'longRest', {
      titleKey: 'longRest', words: 'repos rest dormir nuit', effect: shell('rest', 'long'), rank: 7,
    }),
    command('inspiration', 'star', {
      titleKey: inspired ? 'paletteSpendInspiration' : 'paletteGainInspiration',
      words: 'inspiration',
      effect: { type: 'change', change: (current) => ({ ...current, inspiration: inspired ? 'false' : 'true' }), message: t(inspired ? 'paletteInspirationSpent' : 'paletteInspirationGained') },
    }),
    command('dice', 'die', {
      titleKey: 'openDice', words: 'lancer jet plateau roll tray', shortcut: ['D'], effect: shell('open-tool', 'dice'),
    }),
    command('reference', 'caracteristiques', {
      titleKey: 'openReference', words: 'aide rappel competences caracteristiques skills', shortcut: ['C'], effect: shell('open-tool', 'quick-reference'),
    }),
    command('appearance', 'character', {
      titleKey: 'openAppearance', words: 'portrait avatar', shortcut: ['A'], effect: shell('open-tool', 'appearance'),
    }),
    command('layout', 'emplacements_sorts', {
      titleKey: 'paletteLayout', words: 'disposition ordre colonnes masquer afficher blocs layout panels move hide', shortcut: ['B'], effect: shell('open-tool', 'layout'),
    }),
    command('settings', 'settings', {
      titleKey: 'openSettings', words: 'reglages options preferences', shortcut: ['P'], effect: shell('open-tool', 'settings'),
    }),
    command('history', 'history', {
      titleKey: 'paletteHistory', words: 'historique modifications changes', shortcut: ['H'], effect: shell('open-tool', 'history'),
    }),
    command('shortcuts', 'info', {
      titleKey: 'openKeyboardShortcuts', words: 'aide clavier syntaxe help keyboard', shortcut: ['?'], effect: shell('open-tool', 'shortcuts'),
    }),
    ...(combatView ? [] : [
      command('fold', 'notes', { titleKey: 'paletteFoldAll', words: 'replier reduire collapse', effect: shell('fold-all') }),
      command('unfold', 'notes', { titleKey: 'paletteUnfoldAll', words: 'deplier ouvrir expand', effect: shell('unfold-all') }),
    ]),
    command('export', 'file', { titleKey: 'paletteExport', words: 'sauvegarder telecharger json download backup save', effect: shell('export') }),
    command('language', 'tour', { titleKey: 'paletteLanguage', words: 'langue francais anglais english french language', effect: { type: 'preference', language: nextLanguage } }),
    ...characters.map(({ id, label, detail }): PaletteEntry => ({
      key: `character-${id}`,
      icon: 'character',
      kind: t('paletteCharacter'),
      title: label,
      detail,
      words: `${inBothLanguages('paletteCharacter')} changer ouvrir switch`,
      rank: 8,
      actions: [{ id: 'open', label: t('paletteOpen'), effect: shell('character', id) }],
    })),
    ...themes.filter(({ value }) => value !== (data.theme || 'fighter')).map(({ value, labelKey }): PaletteEntry => ({
      key: `theme-${value}`,
      icon: 'star',
      kind: t('paletteTheme'),
      title: t('paletteThemeNamed', { theme: t(labelKey) }),
      words: `${inBothLanguages(labelKey)} ${inBothLanguages('paletteTheme')} couleur color`,
      rank: 14,
      actions: [{ id: 'apply', label: t('paletteApply'), effect: { type: 'change', change: (current) => ({ ...current, theme: value }), message: t('paletteThemeNamed', { theme: t(labelKey) }) } }],
    })),
  ];
}
