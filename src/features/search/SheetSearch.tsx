import {
  useCallback, useEffect, useId, useMemo, useRef, useState,
} from 'react';
import type { KeyboardEvent, MouseEvent, ReactNode } from 'react';
import Modal from '@/shared/ui/common/Modal';
import { INVENTORY, QUESTS } from '@/shared/sheet/sheetLists';
import { orderedTiles } from '@/shared/sheet/tileLayout';
import { foldField, sectionAnchor } from '@/shared/sheet/sections';
import { useTileLayout } from '@/shared/hooks/useTileLayout';
import { withRowRemoved } from '@/shared/sheet/model';
import { savingThrowBonus, skillBonus } from '@/features/character/model';
import {
  buildSearchIndex,
  coinChange,
  COMMAND_LETTERS,
  commandSuggestions,
  isActiveCommand,
  parseCommand,
  quickActionKey,
  resolveCommand,
  scopedSearch,
  searchSheet,
  sectionLabel,
  withoutIcon,
} from '@/features/search/model';
import type {
  CommandLetter, CommandResolution, QuickAction, SearchEntry, SearchGroup,
} from '@/features/search/model';
import type { NotifyStatus } from '@/shared/types/status';
import { useSheet } from '@/shared/sheet/SheetContext';
import { useDice } from '@/features/dice';
import { t, useLanguage, type TranslationKey } from '@/shared/i18n';
import SearchHelp from './SearchHelp';
import { HighlightedQuery, QuickActionExample } from './SearchSyntax';
import { usePendingTarget } from './usePendingTarget';

type SheetPatch = (current: Record<string, unknown>) => Record<string, unknown>;

const NO_ENTRIES: SearchEntry[] = [];
const NO_ACTIONS: QuickAction[] = [];
const NO_SECTIONS: ReadonlySet<string> = new Set();
const NO_RESOLUTION: CommandResolution = { action: null };
const NO_RESULTS: { groups: SearchGroup[]; options: SearchEntry[] } = { groups: [], options: [] };

const COMMAND_LABELS: Record<CommandLetter, TranslationKey> = {
  t: 'startRollCommand',
  a: 'addAnItem',
  r: 'startRemoveCommand',
  g: 'goToASection',
  o: 'openCommandHelp',
};

const SEARCH_SHORTCUTS: readonly CommandLetter[] = ['t', 'g', 'a'];

const EMPTY_COMMAND_MESSAGES: Record<CommandLetter, TranslationKey> = {
  t: 'rollCommandHint',
  a: 'noItemsToAdd',
  r: 'noItemsToRemove',
  g: 'noSectionsFound',
  o: 'noToolsFound',
};

const COMMAND_HINTS: Partial<Record<CommandLetter, TranslationKey>> = {
  t: 'chooseRoll',
  g: 'chooseSection',
  o: 'chooseTool',
  r: 'chooseRemoval',
};

function searchContextHint(command: CommandLetter | null, isQuickCommand: boolean, query: string) {
  if (isQuickCommand) {
    const hint = command && COMMAND_HINTS[command];
    return hint ? t(hint) : '';
  }
  const { section: scope } = scopedSearch(query);
  if (scope) return t('searchLimitedTo', { section: sectionLabel(scope) || t('thisSection') });
  return '';
}

/** Older versions kept a search history; it is removed once per page load. */
const SEARCH_HISTORY_KEY = 'fiche-perso-search-history';
let legacyHistoryCleared = false;
function clearLegacySearchHistory() {
  if (legacyHistoryCleared) return;
  legacyHistoryCleared = true;
  try {
    localStorage.removeItem(SEARCH_HISTORY_KEY);
  } catch (error) {
    console.error('Unable to remove saved search history.', error);
  }
}

/** Keeps focus in the combobox input when an option or toggle is clicked. */
const keepInputFocus = (event: MouseEvent) => event.preventDefault();

type SheetSearchProps = {
  // Quoted: with the Babel parser a bare `open` key trips no-restricted-globals.
  'open': boolean;
  onToggle: () => void;
  notify: NotifyStatus;
  onOpenTool: (tool: string) => void;
  onOpenRest: (rest: string) => void;
  onRevealSection: (section: string) => void;
  onJumpToSection: (section: string) => void;
  searchRequest: { id: number; query: string };
};

export default function SheetSearch({
  open, onToggle, notify, onOpenTool, onOpenRest, onRevealSection, onJumpToSection, searchRequest,
}: SheetSearchProps) {
  const { data, apply } = useSheet();
  const layout = useTileLayout();
  const language = useLanguage();
  const { roll, rollExpression } = useDice();
  const [query, setQuery] = useState('');
  const [searchHelpOpen, setSearchHelpOpen] = useState(false);
  const [expandedResults, setExpandedResults] = useState<Record<string, boolean>>({});
  const [activeResultIndex, setActiveResultIndex] = useState(0);
  const setPendingTarget = usePendingTarget(apply, notify);
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const optionId = (index: number) => `${baseId}-option-${index}`;
  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef(new Map<number, HTMLElement>());

  // Everything below is only computed while the panel is open: the component stays mounted.
  const visibleSections = useMemo(() => {
    if (!open) return NO_SECTIONS;
    return new Set<string>(orderedTiles(layout));
  }, [open, layout]);
  // These helpers translate through i18n’s current language, so a locale change invalidates their cached output.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const entries = useMemo(() => (open ? buildSearchIndex(data) : NO_ENTRIES), [open, data, language]);
  const parsed = useMemo(() => parseCommand(query), [query]);
  const isQuickCommand = Boolean(parsed);
  const activeCommand = isActiveCommand(parsed) ? parsed.command : null;
  let commandPrefixes: readonly CommandLetter[] = [];
  if (parsed?.wellFormed && !activeCommand) {
    if (!parsed.rawCommand) commandPrefixes = COMMAND_LETTERS;
    else if (parsed.command) commandPrefixes = [parsed.command];
  }
  const resolution = useMemo(
    () => (open ? resolveCommand(parsed, data, visibleSections) : NO_RESOLUTION),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, parsed, data, visibleSections, language],
  );
  const quickSuggestions = useMemo(
    () => (open ? commandSuggestions(parsed, data, visibleSections, resolution) : NO_ACTIONS),
    [open, parsed, data, visibleSections, resolution],
  );
  const search = useMemo(
    () => (open && !isQuickCommand ? searchSheet(entries, query, visibleSections) : NO_RESULTS),
    [open, isQuickCommand, entries, query, visibleSections],
  );
  // Keyboard order is display order: suggestions as listed, results flattened group by group.
  const optionCount = isQuickCommand ? commandPrefixes.length || quickSuggestions.length : search.options.length;
  const activeIndex = activeResultIndex < optionCount ? activeResultIndex : 0;

  useEffect(clearLegacySearchHistory, []);

  useEffect(() => {
    if (open) return;
    setQuery('');
    setSearchHelpOpen(false);
    setExpandedResults({});
    setActiveResultIndex(0);
  }, [open]);

  useEffect(() => {
    if (searchRequest.id === 0) return;
    setQuery(searchRequest.query);
    setSearchHelpOpen(false);
    setExpandedResults({});
    setActiveResultIndex(0);
  }, [searchRequest]);

  useEffect(() => {
    optionRefs.current.get(activeIndex)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, query]);

  const changeQuery = (nextQuery: string) => {
    setQuery(nextQuery);
    setSearchHelpOpen(false);
    setExpandedResults({});
    setActiveResultIndex(0);
  };

  const changeQueryAndFocus = (nextQuery: string) => {
    changeQuery(nextQuery);
    inputRef.current?.focus({ preventScroll: true });
  };

  const toggleHelp = useCallback(() => setSearchHelpOpen((current) => !current), []);

  const toggleExpanded = (key: string) => setExpandedResults((current) => ({ ...current, [key]: !current[key] }));

  const optionRef = (index: number) => (element: HTMLElement | null) => {
    if (element) optionRefs.current.set(index, element);
    else optionRefs.current.delete(index);
  };

  /** Clears the section's filters and unfolds it, applying `patch` in the same update. */
  const revealSection = (section: string, patch?: SheetPatch) => {
    onRevealSection(section);
    apply((current) => ({ ...(patch ? patch(current) : current), [foldField(section)]: 'false' }));
  };

  const finish = (closePanel = true) => {
    setQuery('');
    setExpandedResults({});
    setActiveResultIndex(0);
    if (closePanel) onToggle();
  };

  const openSearchResult = (entry: SearchEntry) => {
    if (entry.kind === 'section') {
      onRevealSection(entry.section);
      onJumpToSection(entry.section);
      finish(false);
      return;
    }
    revealSection(entry.section, entry.section === 'quetes' && entry.row !== undefined
      ? (current) => ({ ...current, [QUESTS.field(entry.row, 'replie')]: 'false' })
      : undefined);
    setPendingTarget({
      selector: entry.targetSelector || `[data-field="${entry.field}"]`,
      focusTarget: Boolean(entry.field),
    });
    finish();
  };

  const runQuickAction = (action: QuickAction) => {
    switch (action.type) {
      case 'expression':
        rollExpression(action.value);
        break;
      case 'skill':
        roll(t(action.skill.labelKey), skillBonus(data, action.skill));
        break;
      case 'save':
        roll(t('abilitySaveRoll', { ability: withoutIcon(t(action.ability.labelKey)) }), savingThrowBonus(data, action.ability.key));
        break;
      case 'add':
        revealSection(action.section);
        setPendingTarget({
          selector: `#${sectionAnchor(action.section)}`,
          action: 'add',
          listKey: action.listKey,
          prefillValue: action.prefillValue,
          prefillQuantity: action.prefillQuantity,
        });
        break;
      case 'inventory-add': {
        const nextQuantity = action.quantity + action.amount;
        if (!Number.isSafeInteger(nextQuantity)) {
          notify(t('quantityTooHigh', { name: action.itemName }), 'warning');
          return;
        }
        revealSection('equipement', (current) => ({
          ...current,
          [INVENTORY.field(action.row, 'quantite')]: String(nextQuantity),
        }));
        notify(t('itemsAdded', { amount: action.amount, name: action.itemName }), 'success');
        setPendingTarget({ selector: `#${sectionAnchor('equipement')}` });
        break;
      }
      case 'coin': {
        const change = coinChange(data, action);
        if (!change) {
          notify(t('insufficientFunds', { coin: t(action.coin).toLowerCase() }), 'warning');
          return;
        }
        if (!change.changed) {
          notify(t('noCoins', { coin: t(action.coin).toLowerCase() }), 'warning');
          return;
        }
        apply((current) => ({ ...current, [action.coin]: change.value }));
        notify(t(action.direction === 'remove' ? 'coinsRemoved' : 'coinsAdded', { amount: change.changed, coin: t(action.coin).toLowerCase() }), 'success');
        setPendingTarget({ selector: `#${sectionAnchor('pieces')}`, focusTarget: true });
        break;
      }
      case 'inventory': {
        if (action.amount > action.quantity) {
          notify(t('insufficientStock', { name: action.itemName, quantity: action.quantity }), 'warning');
          return;
        }
        const nextQuantity = action.quantity - action.amount;
        revealSection('equipement', (current) => (nextQuantity === 0
          ? withRowRemoved(current, INVENTORY, action.row)
          : { ...current, [INVENTORY.field(action.row, 'quantite')]: String(nextQuantity) }));
        notify(t('itemsRemoved', { amount: action.amount, name: action.itemName }), 'success');
        setPendingTarget({ selector: `#${sectionAnchor('equipement')}` });
        break;
      }
      case 'goto':
        onRevealSection(action.section);
        onJumpToSection(action.section);
        finish(false);
        return;
      case 'rest':
        onOpenRest(action.rest);
        break;
      default:
        onOpenTool(action.tool);
    }
    // Opening a tool swaps the active panel, which closes this one already.
    finish(action.type !== 'tool');
  };

  const activateOption = () => {
    const prefix = commandPrefixes[activeIndex];
    if (prefix) {
      changeQueryAndFocus(`>${prefix}:`);
      return;
    }
    if (isQuickCommand) {
      const action = quickSuggestions[activeIndex] || resolution.action;
      if (action) runQuickAction(action);
      return;
    }
    const entry = search.options[activeIndex];
    if (entry) openSearchResult(entry);
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && optionCount) {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActiveResultIndex((activeIndex + step + optionCount) % optionCount);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      activateOption();
    } else if ((event.key === 'ArrowRight' || event.key === 'ArrowLeft') && !isQuickCommand) {
      // With the caret at the end, → shows the active result's details and ← hides them.
      const entry = search.options[activeIndex];
      const input = event.currentTarget;
      const caretAtEnd = input.selectionStart === input.value.length && input.selectionEnd === input.value.length;
      const expand = event.key === 'ArrowRight';
      if (entry?.preview && caretAtEnd && expand !== Boolean(expandedResults[entry.key])) {
        event.preventDefault();
        toggleExpanded(entry.key);
      }
    }
  };

  const hint = query.trim() ? searchContextHint(activeCommand, isQuickCommand, query) : '';
  const showResults = isQuickCommand ? Boolean(activeCommand) || Boolean(commandPrefixes.length) : Boolean(query.trim());
  const hasOptions = optionCount > 0;
  const resultLabel = isQuickCommand ? t('quickActions') : t('searchResults');
  let emptyMessage = '';
  if (resolution.error) emptyMessage = resolution.error;
  else if (activeCommand && !quickSuggestions.length) emptyMessage = t(EMPTY_COMMAND_MESSAGES[activeCommand]);
  else if (!isQuickCommand && !search.options.length) emptyMessage = t('noSearchResults');

  const renderCommandPrefix = (command: CommandLetter, index: number) => (
    <button
      type="button"
      role="option"
      id={optionId(index)}
      ref={optionRef(index)}
      tabIndex={-1}
      aria-selected={activeIndex === index}
      className="search-command-prefix"
      key={command}
      onMouseDown={keepInputFocus}
      onClick={() => changeQueryAndFocus(`>${command}:`)}
    >
      <strong>{t(COMMAND_LABELS[command])}</strong>
      <code className="search-token-command">{`>${command}:`}</code>
    </button>
  );

  const renderQuickAction = (action: QuickAction, index: number) => (
    <button
      type="button"
      role="option"
      id={optionId(index)}
      ref={optionRef(index)}
      tabIndex={-1}
      aria-selected={activeIndex === index}
      className={activeIndex === index ? 'search-option-active' : undefined}
      key={quickActionKey(action)}
      onMouseDown={keepInputFocus}
      onClick={() => runQuickAction(action)}
    >
      <strong>{action.title}</strong>
      <span>
        {action.detail}
        {` · ${t('example')} `}
        <QuickActionExample action={action} entries={entries} />
      </span>
    </button>
  );

  const renderSearchResult = (entry: SearchEntry, index: number) => {
    const expanded = Boolean(entry.preview && expandedResults[entry.key]);
    const previewId = `${optionId(index)}-details`;
    return (
      <div className="search-result-item" role="presentation" key={entry.key}>
        <button
          type="button"
          role="option"
          id={optionId(index)}
          ref={optionRef(index)}
          tabIndex={-1}
          aria-selected={activeIndex === index}
          aria-describedby={expanded ? previewId : undefined}
          className={activeIndex === index ? 'search-option-active' : undefined}
          onMouseDown={keepInputFocus}
          onClick={() => openSearchResult(entry)}
        >
          <strong>{entry.title}</strong>
          {entry.detail && !entry.hideDetail && <span>{entry.detail}</span>}
          {entry.badges.length > 0 && (
            <span className="search-result-values" aria-label={entry.badges.map(({ label, value }) => `${label} ${value}`).join(', ')}>
              {entry.badges.map(({ label, value, tone }) => (
                <span className={`search-result-value search-result-value-${tone}`} key={`${label}-${value}`}>
                  <small>{label}</small>
                  <b>{value}</b>
                </span>
              ))}
            </span>
          )}
          <span className="search-result-open-label">{t('goToField')}</span>
          {entry.matchContext && <span className="search-match-context">{entry.matchContext}</span>}
        </button>
        {/* Mouse shortcut only: the keyboard uses → / ← on the input, and the details are the option's description. */}
        {entry.preview && (
          <button
            type="button"
            className="search-result-details-toggle"
            tabIndex={-1}
            aria-hidden="true"
            onMouseDown={keepInputFocus}
            onClick={() => toggleExpanded(entry.key)}
          >
            {t(expanded ? 'hideDetails' : 'showDetails')}
          </button>
        )}
        {expanded && <p className="search-result-preview" id={previewId} aria-hidden="true">{entry.preview}</p>}
      </div>
    );
  };

  const renderGroup = (section: string, label: string, children: ReactNode) => {
    const headingId = `${baseId}-group-${section}`;
    return (
      <div className="sheet-search-result-group" data-section={section} role="group" aria-labelledby={headingId} key={section}>
        <h3 id={headingId} aria-hidden="true">{label}</h3>
        {children}
      </div>
    );
  };

  return (
    <div className="sheet-search-widget">
      <button
        type="button"
        className="sheet-tools-launcher sheet-search-launcher"
        data-tooltip={t('searchTooltip')}
        aria-expanded={open}
        aria-controls="sheet-search-panel"
        aria-label={t('searchAndQuickCommands')}
        onClick={onToggle}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 5 5" />
        </svg>
        <span>{t('search')}</span>
      </button>
      <Modal
        id="sheet-search-panel"
        isOpen={open}
        onClose={onToggle}
        title={t('searchTheSheet')}
        headerActions={<kbd>{t('esc')}</kbd>}
        initialFocus="#sheet-search-input"
        closeLabel={t('closeSearch')}
        className="app-modal--search"
      >
        {open && (
          <div className="global-search-panel">
            <div className="search-input-block">
              <div className="sheet-search">
                <div className="search-field">
                  <input
                    id="sheet-search-input"
                    ref={inputRef}
                    className="ef"
                    type="search"
                    placeholder={t('searchPlaceholder')}
                    role="combobox"
                    aria-label={t('searchAndQuickCommands')}
                    aria-autocomplete="list"
                    aria-expanded={hasOptions}
                    aria-controls={hasOptions ? listboxId : undefined}
                    aria-activedescendant={hasOptions ? optionId(activeIndex) : undefined}
                    value={query}
                    onChange={(event) => changeQuery(event.target.value)}
                    onKeyDown={onInputKeyDown}
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
              </div>
              {activeCommand && (
                <div className="search-query-preview" aria-hidden="true">
                  <span className="search-query-preview-label">{t('syntax')}</span>
                  <span className="search-query-preview-value">
                    <HighlightedQuery query={query} hasMatches={quickSuggestions.length > 0} entries={entries} />
                  </span>
                </div>
              )}
            </div>
            {!query.trim() && (
              <div className="search-shortcuts" role="group" aria-label={t('quickActions')}>
                <button type="button" className="search-command-menu-trigger" onClick={() => changeQueryAndFocus('>')}>
                  <kbd aria-hidden="true">&gt;</kbd>
                  {' '}
                  {t('searchCommandShortcut')}
                </button>
                {SEARCH_SHORTCUTS.map((command) => (
                  <button type="button" key={command} onClick={() => changeQueryAndFocus(`>${command}:`)}>
                    {t(COMMAND_LABELS[command])}
                  </button>
                ))}
              </div>
            )}
            {isQuickCommand && !showResults && (
              <p className="search-context-hint search-command-error" role="status" aria-live="polite">
                <span className="search-command-error-icon" aria-hidden="true">!</span>
                <span>
                  <strong>{t('unknownCommand')}</strong>
                  <small>{t('commandSyntaxHint')}</small>
                </span>
              </p>
            )}
            {showResults && (
              <div className="sheet-search-results">
                {hasOptions && (
                  <div role="listbox" id={listboxId} aria-label={resultLabel}>
                    {isQuickCommand
                      ? renderGroup('quick-actions', resultLabel, commandPrefixes.length
                        ? commandPrefixes.map(renderCommandPrefix)
                        : quickSuggestions.map(renderQuickAction))
                      : search.groups.map((group) => renderGroup(
                        group.section,
                        group.label,
                        group.entries.map((entry) => renderSearchResult(entry, search.options.indexOf(entry))),
                      ))}
                  </div>
                )}
                {emptyMessage && <p className="search-empty-state" role="status">{emptyMessage}</p>}
              </div>
            )}
            {hint && <p className="search-context-hint" aria-live="polite">{hint}</p>}
            {hasOptions && (
              <div className="search-keyboard-hints">
                <span>
                  <kbd>↑ ↓</kbd>
                  {' '}
                  {t('browseSearchOptions')}
                </span>
                <span>
                  <kbd>↵</kbd>
                  {' '}
                  {t(isQuickCommand ? 'chooseSearchOption' : 'openSearchResult')}
                </span>
                {!isQuickCommand && search.options.some((entry) => entry.preview) && (
                  <span>
                    <kbd>→</kbd>
                    {' '}
                    {t('showDetails')}
                  </span>
                )}
              </div>
            )}
            <SearchHelp expanded={searchHelpOpen} onToggle={toggleHelp} entries={entries} />
          </div>
        )}
      </Modal>
    </div>
  );
}
