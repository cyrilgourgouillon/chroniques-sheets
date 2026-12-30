import type {
  D20Color, DiceSetId, RANDOM_DICE, RollRequest,
} from '@/features/dice/model';
import type { IconName } from '@/shared/ui/common/Icon';
import type { EditTarget } from '@/shared/sheet/editing';
import type { RowListKey } from '@/shared/sheet/rowLists';
import type { Preferences } from '@/shared/preferences';
import type { SheetData } from '@/shared/sheet/types';

/** What only the shell of the app can do. The palette names it, the shell obeys. */
export type ShellCommand = 'open-tool' | 'undo' | 'redo' | 'export' | 'export-all' | 'import' | 'import-all' | 'paste' | 'new-character' | 'roster' | 'json' | 'character' | 'guide' | 'portraits';

export type PaletteEffect =
  | { type: 'roll'; request: RollRequest; /** Runs with the total once the dice have landed. */ afterRoll?: (data: SheetData, total: number) => SheetData; /** What the history calls this change. */ actionKey?: string; /** The total changes the sheet: it is not to be completed afterwards. */ isFinal?: boolean }
  | { type: 'change'; change: (data: SheetData) => SheetData; message: string }
  /** Goes to a part of the page. */
  | { type: 'reveal'; selector: string }
  /** Opens the panel that changes something. */
  | { type: 'edit'; target: EditTarget }
  | { type: 'add'; list: RowListKey; title: string; quantity?: number }
  | { type: 'link'; href: string }
  | { type: 'language'; language: 'fr' | 'en' }
  | { type: 'preference'; changes: Partial<Preferences>; message: string }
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

export type PaletteLook = { kind: 'theme'; value: string } | { kind: 'dice'; value: DiceSetId | typeof RANDOM_DICE }
  /** `whole` is the set that takes it entirely, when there is one. */
  | { kind: 'color'; value: D20Color; whole: DiceSetId | null };

export interface PaletteEntry {
  key: string;
  icon: IconName;
  /** Something to wear, shown as it is in place of the icon. */
  look?: PaletteLook;
  /** The one that is worn already. */
  isWorn?: boolean;
  title: string;
  detail?: string;
  /** What kind of thing it is, in one word. */
  kind: string;
  /** Asked for by one of these, and nothing more, it comes first: `ca`, `xp`. Without accents. */
  aliases?: readonly string[];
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
