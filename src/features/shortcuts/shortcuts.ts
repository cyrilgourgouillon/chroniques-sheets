import type { TranslationKey } from '@/shared/i18n';

/** What a key does. The shell carries these out, the page and the palette their own. */
export type ShortcutCommand = 'palette' | 'dice' | 'settings' | 'history' | 'undo' | 'redo' | 'shortcuts' | 'close' | 'portrait' | 'layout' | 'inspiration' | 'states' | 'turn' | 'session' | 'companions';

interface Shortcut {
  keys: readonly string[];
  /** Another way to do the same. */
  or?: readonly string[];
  actionKey: TranslationKey;
  command?: ShortcutCommand;
}

interface ShortcutGroup {
  id: 'rolls' | 'tools' | 'palette';
  titleKey: TranslationKey;
  shortcuts: readonly Shortcut[];
}

export const SHORTCUT_GROUPS: readonly ShortcutGroup[] = [
  {
    id: 'rolls',
    titleKey: 'shortcutsForRolls',
    shortcuts: [
      { keys: ['1–9'], actionKey: 'attackShortcut' },
      { keys: ['⇧', '1–9'], actionKey: 'attackAndDamageShortcut' },
      { keys: ['V'], actionKey: 'advantageShortcut' },
      { keys: ['X'], actionKey: 'disadvantageShortcut' },
      { keys: ['D'], actionKey: 'toggleDice', command: 'dice' },
      { keys: ['T'], actionKey: 'turnShortcut', command: 'turn' },
    ],
  },
  {
    id: 'tools',
    titleKey: 'shortcutsForTools',
    shortcuts: [
      {
        keys: ['Ctrl', 'K'], or: ['/'], actionKey: 'openPaletteShortcut', command: 'palette',
      },
      { keys: ['Ctrl', 'Z'], actionKey: 'undoShortcut', command: 'undo' },
      { keys: ['Ctrl', 'Y'], actionKey: 'redoShortcut', command: 'redo' },
      { keys: ['I'], actionKey: 'inspirationShortcut', command: 'inspiration' },
      { keys: ['E'], actionKey: 'editStates', command: 'states' },
      { keys: ['H'], actionKey: 'historyShortcut', command: 'history' },
      { keys: ['S'], actionKey: 'sessionSummary', command: 'session' },
      { keys: ['A'], actionKey: 'toggleAppearance', command: 'portrait' },
      { keys: ['C'], actionKey: 'openCompanions', command: 'companions' },
      { keys: ['B'], actionKey: 'layoutShortcut', command: 'layout' },
      { keys: ['P'], actionKey: 'settingsShortcut', command: 'settings' },
      { keys: ['?'], actionKey: 'toggleShortcuts', command: 'shortcuts' },
      { keys: ['Échap'], actionKey: 'closeTool', command: 'close' },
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

/** Those that still work once the single keys are turned off: with Ctrl, Escape, and all that moves in the search. */
export const GROUPS_WITHOUT_SINGLE_KEYS: readonly ShortcutGroup[] = SHORTCUT_GROUPS
  .map((group) => (group.id === 'palette' ? group : {
    ...group,
    shortcuts: group.shortcuts.filter(({ keys }) => ['Ctrl', 'Échap'].includes(keys[0])).map((shortcut) => ({ ...shortcut, or: undefined })),
  }))
  .filter(({ shortcuts }) => shortcuts.length > 0);

/** The command of a letter, a slash or a question mark pressed on its own. */
export function commandOfKey(key: string): ShortcutCommand | undefined {
  return SHORTCUT_GROUPS
    .flatMap(({ shortcuts }) => shortcuts)
    .find(({ keys, or }) => [keys, or].some((combination) => combination?.length === 1 && combination[0].toLowerCase() === key.toLowerCase()))
    ?.command;
}
