/**
 * Quick commands typed in the search box: `>t:` roll, `>a:` add, `>r:` remove,
 * `>g:` go to a section, `>o:` open a tool. Parsing and resolution only — the
 * component runs the resulting actions.
 */
import { t } from '@/shared/i18n';
import { ABILITIES, SKILLS } from '@/shared/sheet/abilities';
import { SECTIONS } from '../../../shared/sheet/sections';
import {
  formatModifier, savingThrowBonus, skillBonus,
} from '../../character/model/characterMath';
import { MAX_DICE_PER_ROLL, readDiceExpression } from '../../dice/model/index';
import {
  fuzzyScore, matchingEntries, normalized, SECTION_FILTERS,
} from './search';
import {
  findInventoryItem, inventoryItems, safeText, sectionLabel, withoutIcon,
} from './searchIndex';
import type { SheetValues } from './searchIndex';
import {
  ADD_TARGETS, LIST_TARGETS, type AddListKey, type ListTarget,
} from './listTargets';

const MAX_SUGGESTIONS = 8;

export const COMMAND_LETTERS = ['t', 'a', 'r', 'g', 'o'] as const;
export type CommandLetter = (typeof COMMAND_LETTERS)[number];

export const COINS = ['pc', 'pa', 'pe', 'po', 'pp'] as const;
export type Coin = (typeof COINS)[number];

type Skill = (typeof SKILLS)[number];
type Ability = (typeof ABILITIES)[number];

/* ----------------------------------------------------------------- actions */

type ActionBase = { title: string; detail: string; searchText?: string };

export type ExpressionAction = ActionBase & { type: 'expression'; value: string };
export type SkillAction = ActionBase & { type: 'skill'; skill: Skill };
export type SaveAction = ActionBase & { type: 'save'; ability: Ability };
export type AddAction = ActionBase & {
  type: 'add';
  listKey: AddListKey;
  section: string;
  names: readonly string[];
  prefillValue?: string;
  prefillQuantity?: number;
};
export type InventoryAddAction = ActionBase & {
  type: 'inventory-add'; row: number; itemName: string; amount: number; quantity: number;
};
export type CoinAction = ActionBase & {
  type: 'coin'; direction: 'add' | 'remove'; names: string[]; amount: number; coin: Coin;
};
export type InventoryRemoveAction = ActionBase & {
  type: 'inventory'; row: number; itemName: string; amount: number; quantity: number;
};
export type GotoAction = ActionBase & { type: 'goto'; section: string };
export type ToolAction = ActionBase & { type: 'tool'; tool: string; names: string[] };
export type RestAction = ActionBase & { type: 'rest'; rest: 'court' | 'long'; names: string[] };

export type QuickAction =
  | ExpressionAction
  | SkillAction
  | SaveAction
  | AddAction
  | InventoryAddAction
  | CoinAction
  | InventoryRemoveAction
  | GotoAction
  | RestAction
  | ToolAction;

/** The inventory target: its names also prefix `>r:` removals. */
export const EQUIPMENT_TARGET = LIST_TARGETS.inventaire;

const ENGLISH_COIN_CODES = {
  cp: 'pc', sp: 'pa', ep: 'pe', gp: 'po',
} as const;

const COIN_NAMES = ['piece', 'pieces', 'monnaie', 'gold', 'coin', 'coins'];
const COIN_SECTION = 'pieces';
const EQUIPMENT_SECTION = 'equipement';

/** Stand-in "target" for coins so one prefix matcher covers every `>a:` keyword. */
export const COIN_TARGET = { section: COIN_SECTION, names: COIN_NAMES } as const;

const TOOL_ACTIONS = [
  {
    type: 'tool', tool: 'sections', names: ['section', 'sections', 'navigation'], titleKey: 'openNavigation', detailKey: 'browseSections', keywordKey: 'sectionKeyword',
  },
  {
    type: 'tool', tool: 'dice', names: ['des', 'de', 'dice', 'lancer'], titleKey: 'openDice', detailKey: 'showDiceTray', keywordKey: 'dice',
  },
  {
    type: 'tool', tool: 'quick-reference', names: ['reference', 'rappel', 'aide rapide'], titleKey: 'openReference', detailKey: 'showQuickReference', keywordKey: 'reference',
  },
  {
    type: 'tool', tool: 'appearance', names: ['apparence', 'portrait'], titleKey: 'openAppearance', detailKey: 'editCharacterPortrait', keywordKey: 'appearanceKeyword',
  },
  {
    type: 'tool', tool: 'settings', names: ['parametre', 'parametres', 'reglages'], titleKey: 'openSettings', detailKey: 'configureSheet', keywordKey: 'settingsKeyword',
  },
  {
    type: 'tool', tool: 'shortcuts', names: ['raccourci', 'raccourcis', 'clavier'], titleKey: 'openKeyboardShortcuts', detailKey: 'showKeyboardCommands', keywordKey: 'shortcutsKeyword',
  },
] as const;

const REST_ACTIONS = [
  {
    type: 'rest',
    rest: 'court',
    names: ['repos court', 'repos courts'],
    titleKey: 'shortRest',
    detailKey: 'recoverShortRest',
    keywordKey: 'shortRestExample',
  },
  {
    type: 'rest',
    rest: 'long',
    names: ['repos long', 'repos longs'],
    titleKey: 'longRest',
    detailKey: 'recoverLongRest',
    keywordKey: 'longRestExample',
  },
] as const;

const coinAction = (direction: 'add' | 'remove', amount = 1, coin: Coin = 'po'): CoinAction => ({
  type: 'coin',
  direction,
  names: COIN_NAMES,
  amount,
  coin,
  title: t(direction === 'add' ? 'addCoins' : 'removeCoins'),
  detail: t(direction === 'add' ? 'addCoinsToPurse' : 'removeCoinsFromPurse'),
});

const addAction = (target: ListTarget, extra: Partial<AddAction> = {}): AddAction => ({
  type: 'add',
  listKey: target.key,
  section: target.section,
  names: target.names,
  title: t(target.titleKey),
  detail: t('newSectionEntry', { section: t(target.sectionKey) }),
  ...extra,
});

/** The section an action writes to or opens, when it has one. */
export function actionSection(action: QuickAction): string | null {
  switch (action.type) {
    case 'add':
    case 'goto':
      return action.section;
    case 'inventory-add':
    case 'inventory':
      return EQUIPMENT_SECTION;
    case 'coin':
      return COIN_SECTION;
    default:
      return null;
  }
}

/** A key unique among the suggestions of one command. */
export function quickActionKey(action: QuickAction): string {
  switch (action.type) {
    case 'expression': return `expression-${action.value}`;
    case 'skill': return `skill-${action.skill.key}`;
    case 'save': return `save-${action.ability.key}`;
    case 'add': return `add-${action.listKey}-${action.prefillValue ?? ''}`;
    case 'inventory-add': return `inventory-add-${action.row}`;
    case 'coin': return `coin-${action.direction}-${action.coin}`;
    case 'inventory': return `inventory-${action.row}`;
    case 'goto': return `goto-${action.section}`;
    case 'rest': return `rest-${action.rest}`;
    default: return `tool-${action.tool}`;
  }
}

export const hiddenSectionMessage = (section: string) => t('hiddenSearchSection', { section: sectionLabel(section) || section });

/* ------------------------------------------------------------------ parsing */

export type ParsedCommand = {
  /** Everything typed after `>`. */
  text: string;
  /** False when `text` does not even have the `letter:argument` shape. */
  wellFormed: boolean;
  rawCommand: string;
  /** The command letter, when `rawCommand` is one. */
  command: CommandLetter | null;
  hasSeparator: boolean;
  /** Whitespace typed between `:` and the argument. */
  spacing: string;
  argument: string;
  shorthand?: true;
};

/** Accepts explicit command prefixes and section names after the command marker. */
export function parseCommand(query: string): ParsedCommand | null {
  const marker = /^\s*>\s*([\s\S]*)$/u.exec(query);
  if (!marker) return null;
  const [, text] = marker;
  const value = text.trim().toLowerCase();
  if (value && !text.includes(':') && !(COMMAND_LETTERS as readonly string[]).includes(value)) {
    return {
      text, wellFormed: true, rawCommand: '', command: 'g', hasSeparator: false, spacing: '', argument: text, shorthand: true,
    };
  }
  const parts = /^([^:\s]*)(?::(\s*)([\s\S]*))?$/u.exec(text);
  if (!parts) {
    return {
      text, wellFormed: false, rawCommand: '', command: null, hasSeparator: false, spacing: '', argument: '',
    };
  }
  const [, rawCommand, spacing, argument] = parts;
  const letter = rawCommand.toLowerCase();
  return {
    text,
    wellFormed: true,
    rawCommand,
    command: (COMMAND_LETTERS as readonly string[]).includes(letter) ? letter as CommandLetter : null,
    hasSeparator: spacing !== undefined,
    spacing: spacing ?? '',
    argument: argument ?? '',
  };
}

/** A complete command prefix or a section name after the marker. */
export const isActiveCommand = (parsed: ParsedCommand | null) => Boolean(parsed?.command && (parsed.hasSeparator || parsed.shorthand));

/** How many characters of `value` normalize to `normalizedPrefix` (combining marks included). */
function rawLengthForNormalizedPrefix(value: string, normalizedPrefix: string) {
  for (let length = 1; length <= value.length; length += 1) {
    const next = value.slice(length, length + 1);
    if (normalized(value.slice(0, length)) === normalizedPrefix && !/^\p{M}/u.test(next)) return length;
  }
  return 0;
}

type NamedCandidate<T> = { keyword: string; target: T };

const byLongestKeyword = <T>(candidates: NamedCandidate<T>[]) => [...candidates]
  .sort((left, right) => right.keyword.length - left.keyword.length);

export type PrefixMatch<T> = {
  target: T;
  /** The keyword as typed. */
  label: string;
  /** Whatever follows the keyword, leading spaces included. */
  remainder: string;
};

/** The longest keyword the argument starts with (accent- and case-insensitive). */
function matchPrefix<T>(raw: string, candidates: NamedCandidate<T>[]): PrefixMatch<T> | null {
  const text = raw.trimStart();
  const value = normalized(text.trimEnd());
  const match = candidates.find(({ keyword }) => value === keyword || value.startsWith(`${keyword} `));
  if (!match) return null;
  const length = rawLengthForNormalizedPrefix(text, match.keyword) || match.keyword.length;
  return { target: match.target, label: text.slice(0, length), remainder: text.slice(length) };
}

type AddKeywordTarget = ListTarget | typeof COIN_TARGET;

const ADD_KEYWORDS = byLongestKeyword<AddKeywordTarget>([...ADD_TARGETS, COIN_TARGET]
  .flatMap((target) => target.names.map((keyword) => ({ keyword, target }))));
const COIN_KEYWORDS = byLongestKeyword(COIN_NAMES.map((keyword) => ({ keyword, target: COIN_TARGET })));
const EQUIPMENT_KEYWORDS = byLongestKeyword(EQUIPMENT_TARGET.names.map((keyword) => ({ keyword, target: EQUIPMENT_TARGET })));

/** `>a:` keyword (`sort`, `objet magique`, `pièces`…) and what follows it. */
export const matchAddKeyword = (raw: string) => matchPrefix(raw, ADD_KEYWORDS);

/** Drops a leading inventory keyword (`équipement potion` → `potion`). */
const withoutEquipmentKeyword = (raw: string) => {
  const match = matchPrefix(raw, EQUIPMENT_KEYWORDS);
  return (match ? match.remainder : raw).trim();
};

export const isPositiveAmount = (amount: number) => Number.isSafeInteger(amount) && amount >= 1;

/** `potion 3` → `{ name: 'potion', amount: 3 }`; no trailing number means one. */
export function splitTrailingAmount(value: string) {
  const match = /^(.*?)\s+(\d+)$/u.exec(value.trim());
  return match ? { name: match[1].trim(), amount: Number(match[2]) } : { name: value.trim(), amount: 1 };
}

/* --------------------------------------------------------------- resolution */

export type CommandResolution = {
  action: QuickAction | null;
  /** Why the command cannot run, shown instead of the suggestions. */
  error?: string;
};

const NONE: CommandResolution = { action: null };

function resolveCoin(raw: string, direction: 'add' | 'remove'): CoinAction | null {
  const match = matchPrefix(raw, COIN_KEYWORDS);
  if (!match) return null;
  const amountMatch = /^(\d+)?\s*(pc|pa|pe|po|pp|cp|sp|ep|gp)?$/i.exec(match.remainder.trim());
  if (!amountMatch) return null;
  const amount = Number(amountMatch[1] || '1');
  if (!isPositiveAmount(amount)) return null;
  const code = (amountMatch[2] || 'po').toLowerCase();
  return coinAction(direction, amount, ENGLISH_COIN_CODES[code] ?? code as Coin);
}

function resolveDice(raw: string): CommandResolution | null {
  const expression = raw.trim();
  const result = readDiceExpression(expression);
  if ('expression' in result) {
    return {
      action: {
        type: 'expression', value: expression, title: t('rollNamed', { name: expression }), detail: t('diceExpression'),
      },
    };
  }
  if (result.error === 'other') return null;
  return {
    action: null,
    error: result.error === 'limit'
      ? t('diceLimit', { count: MAX_DICE_PER_ROLL })
      : t('invalidDiceExpression'),
  };
}

const skillAction = (data: SheetValues, skill: Skill): SkillAction => ({
  type: 'skill', skill, title: t('rollNamed', { name: t(skill.labelKey) }), detail: t('skillWithDetail', { detail: formatModifier(skillBonus(data, skill)) }),
});

const saveAction = (data: SheetValues, ability: Ability): SaveAction => ({
  type: 'save',
  ability,
  title: t('savingThrowWithAbility', { ability: withoutIcon(t(ability.labelKey)) }),
  detail: t('saveWithDetail', { detail: formatModifier(savingThrowBonus(data, ability.key)) }),
});

function resolveRoll(raw: string, data: SheetValues): CommandResolution {
  const dice = resolveDice(raw);
  if (dice) return dice;
  const value = normalized(raw.trim());
  const skill = SKILLS.find(({ key, label, labelKey }) => normalized(key) === value || normalized(label) === value
    || normalized(t(labelKey)) === value
    || (value === 'acrobatie' && key === 'acrobaties'));
  if (skill) return { action: skillAction(data, skill) };
  const ability = ABILITIES.find(({ key, label, labelKey }) => normalized(key) === value
    || normalized(withoutIcon(label)) === value || normalized(withoutIcon(t(labelKey))) === value);
  return ability ? { action: saveAction(data, ability) } : NONE;
}

const amountLabel = (amount: number, name: string) => `${amount > 1 ? `${amount} × ` : ''}${name}`;

function resolveAdd(raw: string, data: SheetValues): CommandResolution {
  const keyword = matchAddKeyword(raw);
  if (!keyword) return NONE;
  if (keyword.target === COIN_TARGET) {
    const coin = resolveCoin(raw, 'add');
    return coin ? { action: coin } : NONE;
  }

  const target = keyword.target as ListTarget;
  const remainder = keyword.remainder.trim();
  if (target !== EQUIPMENT_TARGET || !remainder) return { action: addAction(target, { prefillValue: remainder }) };

  // `>a:équipement potion 3`: top up an existing row, or create one with that quantity.
  const items = inventoryItems(data);
  const exact = findInventoryItem(items, remainder);
  const { name, amount } = exact ? { name: exact.itemName, amount: 1 } : splitTrailingAmount(remainder);
  if (!name || !isPositiveAmount(amount)) return { action: null, error: t('invalidQuantity') };

  const item = exact || findInventoryItem(items, name);
  if (item) {
    return {
      action: {
        type: 'inventory-add',
        row: item.row,
        itemName: item.itemName,
        amount,
        quantity: item.quantity,
        title: t('addNamed', { name: amountLabel(amount, item.itemName) }),
        detail: t('stockQuantity', { quantity: item.quantity }),
      },
    };
  }
  return {
    action: addAction(target, {
      names: [target.names[0]],
      prefillValue: name,
      prefillQuantity: amount,
      title: t('addNamed', { name: amountLabel(amount, name) }),
      detail: t('newInventoryItem'),
    }),
  };
}

const inventoryRemoveAction = (row: number, itemName: string, quantity: number, amount: number): InventoryRemoveAction => ({
  type: 'inventory',
  row,
  itemName,
  amount,
  quantity,
  title: t('removeNamed', { name: amountLabel(amount, itemName) }),
  detail: t('stockQuantity', { quantity }),
});

function resolveRemove(raw: string, data: SheetValues): CommandResolution {
  const coin = resolveCoin(raw, 'remove');
  if (coin) return { action: coin };

  const value = withoutEquipmentKeyword(raw);
  if (!value) return NONE;
  const items = inventoryItems(data).filter(({ quantity }) => quantity > 0);
  const exact = findInventoryItem(items, value);
  if (exact) return { action: inventoryRemoveAction(exact.row, exact.itemName, exact.quantity, 1) };

  const { name, amount } = splitTrailingAmount(value);
  if (!name || !isPositiveAmount(amount)) return { action: null, error: t('invalidQuantity') };
  const item = findInventoryItem(items, name);
  return item ? { action: inventoryRemoveAction(item.row, item.itemName, item.quantity, amount) } : NONE;
}

const sectionAliases = (id: string) => SECTION_FILTERS.filter((filter) => filter.section === id).map(({ alias }) => alias);

function resolveGoto(raw: string): CommandResolution {
  const value = normalized(raw.trim());
  const section = SECTIONS.find(({ id, label, labelKey }) => normalized(id) === value || normalized(label) === value
    || normalized(t(labelKey)) === value
    || sectionAliases(id).includes(value));
  return section
    ? {
      action: {
        type: 'goto', section: section.id, title: t('goToNamedSection', { section: t(section.labelKey) }), detail: t('openThisSection'),
      },
    }
    : NONE;
}

/**
 * The action an exact command names, or why it cannot run. Actions landing in
 * a hidden block are refused with an explanation rather than run into nothing.
 */
export function resolveCommand(
  parsed: ParsedCommand | null,
  data: SheetValues,
  visibleSections: ReadonlySet<string>,
): CommandResolution {
  if (!isActiveCommand(parsed) || !parsed.argument.trim()) return NONE;
  const raw = parsed.argument;
  let resolution = NONE;
  if (parsed.command === 't') resolution = resolveRoll(raw, data);
  if (parsed.command === 'a') resolution = resolveAdd(raw, data);
  if (parsed.command === 'r') resolution = resolveRemove(raw, data);
  if (parsed.command === 'g') resolution = resolveGoto(raw);

  const section = resolution.action && actionSection(resolution.action);
  if (section && !visibleSections.has(section)) return { action: null, error: hiddenSectionMessage(section) };
  return resolution;
}

/** Fuzzy-matched choices for the typed command, the exact action first when there is one. */
export function commandSuggestions(
  parsed: ParsedCommand | null,
  data: SheetValues,
  visibleSections: ReadonlySet<string>,
  resolution: CommandResolution = resolveCommand(parsed, data, visibleSections),
): QuickAction[] {
  if (!isActiveCommand(parsed) || resolution.error) return [];
  const value = normalized(parsed.argument.trim());
  const pick = (options: QuickAction[], term = value) => (term ? matchingEntries(options, term, MAX_SUGGESTIONS) : options.slice(0, MAX_SUGGESTIONS));
  const visible = (action: QuickAction) => {
    const section = actionSection(action);
    return !section || visibleSections.has(section);
  };

  if (parsed.command === 't') {
    if (resolution.action?.type === 'expression') return [resolution.action];
    const options: QuickAction[] = [
      ...SKILLS.map((skill) => skillAction(data, skill)),
      ...ABILITIES.map((ability) => saveAction(data, ability)),
    ];
    const searchKey = (action: QuickAction) => {
      if (action.type === 'skill') return `${action.skill.key} ${action.skill.label}`;
      if (action.type === 'save') return `${action.ability.key} ${withoutIcon(action.ability.label)}`;
      return '';
    };
    return pick(options.map((option) => ({ ...option, searchText: normalized(`${option.title} ${searchKey(option)}`) })));
  }

  if (resolution.action) return [resolution.action];

  if (parsed.command === 'a') {
    return pick([
      ...ADD_TARGETS.map((target) => addAction(target, { searchText: `${t(target.titleKey)} ${target.names.join(' ')}` })),
      { ...coinAction('add'), searchText: `${t('addCoins')} ${COIN_NAMES.join(' ')}` },
    ].filter(visible));
  }

  if (parsed.command === 'r') {
    const query = withoutEquipmentKeyword(parsed.argument);
    const { name, amount } = splitTrailingAmount(query);
    const options: QuickAction[] = [
      { ...coinAction('remove'), searchText: `${t('removeCoins')} ${COIN_NAMES.join(' ')}` },
      ...inventoryItems(data)
        .filter(({ quantity }) => quantity > 0)
        .map(({ row, itemName, quantity }) => ({ ...inventoryRemoveAction(row, itemName, quantity, amount), searchText: itemName })),
    ];
    return pick(options.filter(visible), name);
  }

  if (parsed.command === 'g') {
    const matches = pick(SECTIONS
      .filter(({ id }) => visibleSections.has(id))
      .map(({ id, label, labelKey }): GotoAction => ({
        type: 'goto', section: id, title: t('goToNamedSection', { section: t(labelKey) }), detail: t('openThisSection'), searchText: `${id} ${label} ${t(labelKey)} ${sectionAliases(id).join(' ')}`,
      })));
    const exact = resolution.action;
    if (exact?.type !== 'goto') return matches;
    return [exact, ...matches.filter((action: GotoAction) => action.section !== exact.section)].slice(0, MAX_SUGGESTIONS);
  }

  return pick([...REST_ACTIONS, ...TOOL_ACTIONS]
    .map(({
      titleKey, detailKey, keywordKey, names, ...action
    }) => ({
      ...action,
      title: t(titleKey),
      detail: t(detailKey),
      names: [t(keywordKey), ...names],
      searchText: `${t(titleKey)} ${t(keywordKey)} ${names.join(' ')}`,
    })));
}

/* ------------------------------------------------------------------ effects */

/**
 * The new purse value after a coin action, computed up front so the updater
 * stays pure and the notification reports what really changed. `null` when
 * the total would overflow.
 */
export function coinChange(data: SheetValues, action: CoinAction): { value: string; changed: number } | null {
  const stored = Number.parseInt(safeText(data[action.coin]), 10);
  const current = Number.isSafeInteger(stored) && stored >= 0 ? stored : 0;
  if (action.direction === 'remove') {
    const changed = Math.min(action.amount, current);
    return { value: String(current - changed), changed };
  }
  const next = current + action.amount;
  return Number.isSafeInteger(next) ? { value: String(next), changed: action.amount } : null;
}

/* ---------------------------------------------------------- syntax colouring */

/** The `>a:`/`>r:` keyword the syntax preview colours, when the argument has one. */
export function syntaxKeyword(command: string, argument: string) {
  if (command !== 'a' && command !== 'r') return null;
  const keyword = matchAddKeyword(argument);
  if (!keyword) return null;
  if (command === 'a' && keyword.target === COIN_TARGET && !resolveCoin(argument, 'add')) return null;
  return keyword;
}

/**
 * How much of the text after a keyword names something already on the sheet
 * (or a valid coin amount), so the preview can tell it from free text.
 */
export function recognizedValueLength(
  keyword: PrefixMatch<AddKeywordTarget>,
  entries: ReadonlyArray<{ section: string; title: string }>,
) {
  const rawValue = keyword.remainder.trim();
  const value = normalized(rawValue);
  if (!value) return 0;
  if (keyword.target === COIN_TARGET) {
    return resolveCoin(`${keyword.label}${keyword.remainder}`, 'remove') ? rawValue.length : 0;
  }

  return entries
    .filter((entry) => entry.section === keyword.target.section)
    .reduce((longest, entry) => {
      const title = normalized(entry.title);
      if (title.startsWith(value)) return Math.max(longest, rawValue.length);
      if (value.startsWith(title)) return Math.max(longest, rawLengthForNormalizedPrefix(rawValue, title));
      return Number.isFinite(fuzzyScore(value, title)) ? Math.max(longest, rawValue.length) : longest;
    }, 0);
}
