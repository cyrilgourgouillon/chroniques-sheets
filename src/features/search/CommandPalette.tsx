import {
  useEffect, useId, useMemo, useRef, useState, type KeyboardEvent,
} from 'react';
import { useTileLayout } from '@/shared/hooks/useTileLayout';
import { t, useLanguage } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { orderedTiles } from '@/shared/sheet/tileLayout';
import type { NotifyStatus } from '@/shared/types/status';
import Icon from '@/shared/ui/common/Icon';
import Modal from '@/shared/ui/common/Modal';
import {
  PALETTE_EXAMPLES, paletteHome, paletteResults, type PaletteAction, type PaletteContext, type PaletteEntry, type PaletteGroup,
  type PaletteMemory, type ShellCommand,
} from './model';
import PaletteRow from './PaletteRow';
import { usePaletteEffects } from './usePaletteEffects';

const MAX_MEMORIES = 4;
const NO_GROUPS: PaletteGroup[] = [];
const STARTER_EXAMPLES = PALETTE_EXAMPLES.filter(({ starter }) => starter);

interface CommandPaletteProps {
  // Quoted: with the Babel parser a bare `open` key trips no-restricted-globals.
  'open': boolean;
  onToggle: () => void;
  combatView: boolean;
  characters: PaletteContext['characters'];
  themes: PaletteContext['themes'];
  notify: NotifyStatus;
  onRevealSection: (section: string) => void;
  onShellCommand: (command: ShellCommand, value?: string) => void;
  /** Opens with this text already typed. */
  request: { id: number; query: string };
}

/** One field for the whole app: names, dice, signed numbers and commands, each result ready to be carried out. */
export default function CommandPalette({
  open, onToggle, combatView, characters, themes, notify, onRevealSection, onShellCommand, request,
}: CommandPaletteProps) {
  const { data, actionHistory } = useSheet();
  const layout = useTileLayout();
  const language = useLanguage();
  const [query, setQuery] = useState('');
  const [position, setPosition] = useState({ row: 0, cell: 0 });
  const [memories, setMemories] = useState<PaletteMemory[]>([]);
  const baseId = useId();
  const input = useRef<HTMLInputElement>(null);
  const visible = useMemo(() => new Set<string>(orderedTiles(layout)), [layout]);
  const runEffect = usePaletteEffects({
    combatView, visible, notify, onRevealSection, onShellCommand,
  });
  const lastChange = actionHistory[0]?.label ?? null;
  // The component stays mounted: nothing is searched while it is closed.
  const { groups, message } = useMemo(() => {
    if (!open) return { groups: NO_GROUPS, message: '' };
    const context: PaletteContext = {
      data, visible, combatView, lastChange, characters, themes,
    };
    if (!query.trim()) return { groups: paletteHome(context, memories), message: '' };
    const results = paletteResults(query, context);
    return { groups: results.entries.length ? [{ entries: results.entries }] : NO_GROUPS, message: results.message };
    // The texts of the entries follow the language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, data, visible, combatView, lastChange, characters, themes, query, memories, language]);
  const entries = groups.flatMap((group) => group.entries);
  const row = Math.min(position.row, Math.max(0, entries.length - 1));
  const chosen: PaletteEntry | undefined = entries[row];
  const cell = chosen ? Math.min(position.cell, chosen.actions.length - 1) : 0;
  const cellId = (rowIndex: number, cellIndex: number) => `${baseId}-${rowIndex}-${cellIndex}`;
  const activeId = chosen && cellId(row, cell);

  const type = (text: string) => {
    setQuery(text);
    setPosition({ row: 0, cell: 0 });
  };

  useEffect(() => {
    if (!open) type('');
  }, [open]);

  useEffect(() => {
    if (request.id > 0) type(request.query);
  }, [request]);

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  const complete = (text: string) => {
    type(text);
    input.current?.focus({ preventScroll: true });
  };

  const run = (entry: PaletteEntry, action: PaletteAction, stayOpen = false) => {
    const { effect } = action;
    if (action.disabled) return;
    if (effect.type === 'complete') {
      complete(effect.query);
      return;
    }
    if (entry.key !== 'command-undo') {
      const memory = { query, entryKey: entry.key, actionId: action.id };
      setMemories((current) => [memory, ...current.filter(({ entryKey }) => entryKey !== entry.key)].slice(0, MAX_MEMORIES));
    }
    if (stayOpen && effect.type === 'change') type('');
    // Opening a tool takes the place of the palette, which closes it already.
    else if (!(effect.type === 'shell' && effect.command === 'open-tool')) onToggle();
    runEffect(effect);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || !chosen) return;
    const { selectionStart, selectionEnd, value } = event.currentTarget;
    const caretAtEnd = selectionStart === value.length && selectionEnd === value.length;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setPosition({ row: (row + step + entries.length) % entries.length, cell: 0 });
    } else if (event.key === 'ArrowRight' && caretAtEnd && cell < chosen.actions.length - 1) {
      event.preventDefault();
      setPosition({ row, cell: cell + 1 });
    } else if (event.key === 'ArrowLeft' && cell > 0) {
      event.preventDefault();
      setPosition({ row, cell: cell - 1 });
    } else if (event.key === 'Enter') {
      event.preventDefault();
      run(chosen, chosen.actions[cell], event.shiftKey);
    }
  };

  let index = -1;
  return (
    <div className="sheet-search-widget">
      <button
        type="button"
        className="sheet-tools-launcher sheet-search-launcher"
        data-tooltip={t('searchTooltip')}
        aria-expanded={open}
        aria-controls="command-palette"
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
        id="command-palette"
        isOpen={open}
        onClose={onToggle}
        title={t('paletteTitle')}
        headerActions={<kbd>{t('esc')}</kbd>}
        initialFocus="#command-palette-input"
        closeLabel={t('closeSearch')}
        className="app-modal--palette"
      >
        {open && (
          <div className="palette">
            <div className="palette-field">
              <Icon name="search" />
              <input
                id="command-palette-input"
                ref={input}
                type="search"
                role="combobox"
                placeholder={t('palettePlaceholder')}
                aria-label={t('searchAndQuickCommands')}
                aria-autocomplete="list"
                aria-haspopup="grid"
                aria-expanded={entries.length > 0}
                aria-controls={entries.length ? `${baseId}-results` : undefined}
                aria-activedescendant={activeId}
                value={query}
                onChange={(event) => type(event.target.value)}
                onKeyDown={onKeyDown}
                autoComplete="off"
                autoCapitalize="off"
                enterKeyHint="go"
                spellCheck={false}
              />
            </div>
            <div className="palette-body">
              {entries.length > 0 && (
                <div role="grid" id={`${baseId}-results`} className="palette-results" aria-label={t('paletteResults')}>
                  {groups.map((group) => (
                    <div role="rowgroup" key={group.title ?? 'results'} aria-label={group.title}>
                      {group.title && <h3 aria-hidden="true">{group.title}</h3>}
                      {group.entries.map((entry) => {
                        index += 1;
                        const rowIndex = index;
                        return (
                          <PaletteRow
                            key={entry.key}
                            entry={entry}
                            activeCell={rowIndex === row ? cell : null}
                            cellId={(cellIndex) => cellId(rowIndex, cellIndex)}
                            onChoose={(cellIndex) => setPosition({ row: rowIndex, cell: cellIndex })}
                            onRun={(action) => run(entry, action)}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
              <p className="palette-message" role="status">{message}</p>
              {!query.trim() && (
                <section className="palette-examples" aria-label={t('paletteExamples')}>
                  <h3>{t('paletteExamples')}</h3>
                  <ul>
                    {STARTER_EXAMPLES.map(({ query: example, meaningKey }) => (
                      <li key={meaningKey}>
                        <button type="button" onClick={() => complete(example[language])}>
                          <code>{example[language]}</code>
                          <span>{t(meaningKey)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
            <footer className="palette-footer">
              <span className="palette-hints" aria-hidden="true">
                <span>
                  <kbd>↑</kbd>
                  <kbd>↓</kbd>
                  {t('paletteChooseHint')}
                </span>
                {chosen && chosen.actions.length > 1 && (
                  <span>
                    <kbd>→</kbd>
                    {t('paletteOtherActionsHint')}
                  </span>
                )}
                <span>
                  <kbd>↵</kbd>
                  {t('paletteRunHint')}
                </span>
                {chosen?.actions[cell].effect.type === 'change' && (
                  <span>
                    <kbd>⇧</kbd>
                    <kbd>↵</kbd>
                    {t('paletteStayHint')}
                  </span>
                )}
              </span>
              <button type="button" onClick={() => onShellCommand('open-tool', 'shortcuts')}>{t('paletteAllExamples')}</button>
            </footer>
          </div>
        )}
      </Modal>
    </div>
  );
}
