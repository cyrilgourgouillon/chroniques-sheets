export const KEYBOARD_SHORTCUTS = [
  { key: 'Ctrl / ⌘ + K', actionKey: 'openSearchShortcut', command: 'search' },
  { key: 'Ctrl / ⌘ + >', actionKey: 'openCommandsShortcut', command: 'search-command' },
  { key: '/', actionKey: 'openSearchShortcut', command: 'search' },
  { key: 'N', actionKey: 'toggleSections', command: 'sections' },
  { key: 'C', actionKey: 'toggleAbilities', command: 'quick-reference' },
  { key: 'A', actionKey: 'toggleAppearance', command: 'appearance' },
  { key: 'D', actionKey: 'toggleDice', command: 'dice' },
  { key: '?', actionKey: 'toggleShortcuts', command: 'shortcuts' },
  { key: 'Échap', actionKey: 'closeTool', command: 'close' },
] as const;
