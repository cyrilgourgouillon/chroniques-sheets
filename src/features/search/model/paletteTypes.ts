import type { RollRequest } from '@/features/dice/model';
import type { IconName } from '@/shared/ui/common/Icon';
import type { EditTarget } from '@/shared/sheet/editing';
import type { RowListKey } from '@/shared/sheet/rowLists';
import type { SheetData } from '@/shared/sheet/types';

/** What only the shell of the app can do. The palette names it, the shell obeys. */
export type ShellCommand = 'open-tool' | 'undo' | 'export' | 'character' | 'guide';

export type PaletteEffect =
  | { type: 'roll'; request: RollRequest; /** Runs with the total once the dice have landed. */ afterRoll?: (data: SheetData, total: number) => SheetData; /** What the history calls this change. */ actionKey?: string; /** The total changes the sheet: it is not to be completed afterwards. */ isFinal?: boolean }
  | { type: 'change'; change: (data: SheetData) => SheetData; message: string }
  /** Goes to a part of the page. */
  | { type: 'reveal'; selector: string }
  /** Opens the panel that changes something. */
  | { type: 'edit'; target: EditTarget }
  | { type: 'add'; list: RowListKey; title: string; quantity?: number }
  | { type: 'link'; href: string }
  | { type: 'preference'; language?: 'fr' | 'en' }
  | { type: 'complete'; query: string }
  | { type: 'shell'; command: ShellCommand; value?: string };

export interface PaletteAction {
  id: string;
  label: string;
  /** The bonus, the dice, or what is left. */
  value?: string;
  effect: PaletteEffect;
  disabled?: boolean;
}

export interface PaletteEntry {
  key: string;
  icon: IconName;
  title: string;
  detail?: string;
  /** What kind of thing it is, in one word. */
  kind: string;
  /** More words that lead here, besides the title and the labels of the actions. */
  words?: string;
  /** Long text searched last, such as the description of a spell. */
  text?: string;
  /** Breaks ties: the lower, the higher in the list. */
  rank: number;
  /** Enter runs the first one. */
  actions: PaletteAction[];
  shortcut?: readonly string[];
}
