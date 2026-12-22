import type { TranslationKey } from '@/shared/i18n';

/** What a key does. The shell carries out the first two groups, each view and the palette their own. */
export type ShortcutCommand =
  | 'palette' | 'toggle-combat' | 'dice' | 'settings' | 'history' | 'undo' | 'shortcuts' | 'close'
  | 'sections' | 'quick-reference' | 'appearance' | 'layout';

interface Shortcut {
  keys: readonly string[];
  /** Another way to do the same. */
  or?: readonly string[];
  actionKey: TranslationKey;
  command?: ShortcutCommand;
}

interface ShortcutGroup {
  id: 'everywhere' | 'sheet' | 'combat' | 'palette';
  titleKey: TranslationKey;
  shortcuts: readonly Shortcut[];
}

export const SHORTCUT_GROUPS: readonly ShortcutGroup[] = [
  {
    id: 'everywhere',
    titleKey: 'shortcutsEverywhere',
    shortcuts: [
      {
        keys: ['Ctrl', 'K'], or: ['/'], actionKey: 'openPaletteShortcut', command: 'palette',
      },
      { keys: ['R'], actionKey: 'toggleCombatShortcut', command: 'toggle-combat' },
      { keys: ['D'], actionKey: 'toggleDice', command: 'dice' },
      { keys: ['Ctrl', 'Z'], actionKey: 'undoShortcut', command: 'undo' },
      { keys: ['H'], actionKey: 'historyShortcut', command: 'history' },
      { keys: ['P'], actionKey: 'settingsShortcut', command: 'settings' },
      { keys: ['?'], actionKey: 'toggleShortcuts', command: 'shortcuts' },
      { keys: ['Échap'], actionKey: 'closeTool', command: 'close' },
    ],
  },
  {
    id: 'sheet',
    titleKey: 'shortcutsOnSheet',
    shortcuts: [
      { keys: ['N'], actionKey: 'focusSections', command: 'sections' },
      { keys: ['C'], actionKey: 'toggleAbilities', command: 'quick-reference' },
      { keys: ['A'], actionKey: 'toggleAppearance', command: 'appearance' },
      { keys: ['B'], actionKey: 'layoutShortcut', command: 'layout' },
    ],
  },
  {
    id: 'combat',
    titleKey: 'shortcutsInCombat',
    shortcuts: [
      { keys: ['1–9'], actionKey: 'attackShortcut' },
      { keys: ['⇧', '1–9'], actionKey: 'attackAndDamageShortcut' },
      { keys: ['V'], actionKey: 'advantageShortcut' },
      { keys: ['X'], actionKey: 'disadvantageShortcut' },
    ],
  },
  {
    id: 'palette',
    titleKey: 'shortcutsInPalette',
    shortcuts: [
      { keys: ['↑', '↓'], actionKey: 'browseShortcut' },
      { keys: ['→', '←'], actionKey: 'otherActionsShortcut' },
      { keys: ['↵'], actionKey: 'runShortcut' },
      { keys: ['⇧', '↵'], actionKey: 'runAndStayShortcut' },
    ],
  },
];

/** The command of a letter, a slash or a question mark pressed on its own. */
export function commandOfKey(key: string, combatView: boolean): ShortcutCommand | undefined {
  return SHORTCUT_GROUPS
    .filter(({ id }) => id === 'everywhere' || (id === 'sheet' && !combatView))
    .flatMap(({ shortcuts }) => shortcuts)
    .find(({ keys, or }) => [keys, or].some((combination) => combination?.length === 1 && combination[0].toLowerCase() === key.toLowerCase()))
    ?.command;
}
