import {
  useEffect, useId, useMemo, useRef, useState, type KeyboardEvent,
} from 'react';
import {
  recordDeeds, useCollection, useHasNotebook, type WordKeepsake,
} from '@/features/collection';
import { useDice } from '@/features/dice';
import {
  castWord, isInsistent, isWord, readSecretWord, SecretStage,
} from '@/features/surprises';
import { historyTitle } from '@/features/history';
import { useTileLayout } from '@/shared/hooks/useTileLayout';
import { t, useLanguage } from '@/shared/i18n';
import { usePreferences } from '@/shared/preferences';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import { orderedTiles } from '@/shared/sheet/tileLayout';
import type { NotifyStatus } from '@/shared/types/status';
import Icon from '@/shared/ui/common/Icon';
import { normalized } from '@/shared/utils/normalized';
import {
  paletteHome, paletteResults, STARTER_EXAMPLES, type PaletteAction, type PaletteContext, type PaletteEntry, type PaletteGroup,
  type PaletteMemory, type ShellCommand,
} from './model';
import PaletteRow from './PaletteRow';
import { usePaletteEffects } from './usePaletteEffects';

const MAX_MEMORIES = 4;
const NO_GROUPS: PaletteGroup[] = [];

/** Whether a result holds the very text that was typed, and not merely something spelled alike. */
const mentions = ({
  title, detail, words, text,
}: PaletteEntry, query: string) => normalized([title, detail, words, text].join('\n')).includes(normalized(query).trim());

interface CommandPaletteProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  characters: PaletteContext['characters'];
  themes: PaletteContext['themes'];
  notify: NotifyStatus;
  onReveal: (selector: string) => void;
  onShellCommand: (command: ShellCommand, value?: string) => void;
  /** Opens with this text already typed. */
  request: { id: number; query: string };
}

/** One field for the whole app: names, dice, signed numbers and commands, each result ready to be carried out. */
export default function CommandPalette({
  isOpen, onOpen, onClose, characters, themes, notify, onReveal, onShellCommand, request,
}: CommandPaletteProps) {
  const { data, actionHistory, undoneActions } = useSheet();
  const layout = useTileLayout();
  const language = useLanguage();
  const [query, setQuery] = useState('');
  const [position, setPosition] = useState({ row: 0, cell: 0 });
  const [memories, setMemories] = useState<PaletteMemory[]>([]);
  /** The secret word that plays, once it was said. */
  const [spoken, setSpoken] = useState<{ word: WordKeepsake; times: number } | null>(null);
  const baseId = useId();
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const visible = useMemo(() => new Set<string>(orderedTiles(layout)), [layout]);
  const runEffect = usePaletteEffects({ notify, onReveal, onShellCommand });
  const [lastAction, nextAction] = [actionHistory[0], undoneActions.at(-1)];
  const lastRoll = useDice().log[0]?.request ?? null;
  const { found: foundDice } = useCollection();
  const isNotebookFound = useHasNotebook();
  const preferences = usePreferences();
  // The component stays mounted: nothing is searched while it is closed.
  const { groups, message } = useMemo(() => {
    if (!isOpen) return { groups: NO_GROUPS, message: '' };
    const context: PaletteContext = {
      data, visible, lastChange: lastAction && historyTitle(lastAction), lastUndone: nextAction && historyTitle(nextAction), lastRoll, characters, themes, foundDice, isNotebookFound, preferences,
    };
    if (!query.trim()) return { groups: paletteHome(context, memories), message: '' };
    // Whoever insists wants nothing else. The mouse may be on a result, which Enter would carry out instead.
    if (!preferences.plainSheet && isInsistent(query)) return { groups: NO_GROUPS, message: t('paletteNothing') };
    const results = paletteResults(query, context);
    return { groups: results.entries.length ? [{ entries: results.entries }] : NO_GROUPS, message: results.message };
    // The texts of the entries follow the language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, data, visible, lastAction, nextAction, lastRoll, characters, themes, foundDice, isNotebookFound, preferences, query, memories, language]);
  const entries = groups.flatMap((group) => group.entries);
  const row = Math.min(position.row, Math.max(0, entries.length - 1));
  const chosen: PaletteEntry | undefined = entries[row];
  const cell = chosen ? Math.min(position.cell, chosen.actions.length - 1) : 0;
  const cellId = (rowIndex: number, cellIndex: number) => `${baseId}-${rowIndex}-${cellIndex}`;
  const activeId = chosen && cellId(row, cell);

  const type = (text: string) => {
    setQuery(text);
    setSpoken(null);
    setPosition({ row: 0, cell: 0 });
  };

  useEffect(() => {
    const field = input.current;
    if (isOpen) {
      field?.focus({ preventScroll: true });
      return undefined;
    }
    type('');
    field?.blur();
    return undefined;
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOutside = ({ target }: PointerEvent) => {
      if (target instanceof Node && !box.current?.contains(target)) onClose();
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [isOpen, onClose]);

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
    recordDeeds({ commands: 1 });
    if (entry.key !== 'command-undo') {
      const memory = { query, entryKey: entry.key, actionId: action.id };
      setMemories((current) => [memory, ...current.filter(({ entryKey }) => entryKey !== entry.key)].slice(0, MAX_MEMORIES));
    }
    // Several themes can be tried in a row, and the list stays where it is.
    if (stayOpen && effect.type === 'change') {
      if (!entry.look) type('');
    // Opening a tool takes the place of the palette, which closes it already.
    } else if (!(effect.type === 'shell' && effect.command === 'open-tool')) onClose();
    runEffect(effect);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    // Nothing on the screen says that the word means something.
    const secret = event.key === 'Enter' && !event.repeat && !position.row && !position.cell && !preferences.plainSheet ? readSecretWord(query) : null;
    // What the sheet has under that name stays in the list: the word plays above it, and Enter once more carries it out.
    if (secret && !(chosen && spoken)) {
      event.preventDefault();
      const { keepsake: word } = secret;
      const hasScene = castWord(secret, query, fieldText(data.nom_personnage), notify) !== null;
      if (isWord(word) && (hasScene || entries.some((entry) => mentions(entry, query)))) setSpoken((last) => ({ word, times: (last?.times ?? 0) + 1 }));
      else onClose();
      return;
    }
    if (!chosen) return;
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
    <div className="search" ref={box} role="search" data-open={isOpen || undefined}>
      <label htmlFor="command-palette-input"><Icon name="search" /></label>
      <input
        id="command-palette-input"
        ref={input}
        type="text"
        role="combobox"
        placeholder={t('palettePlaceholder')}
        aria-label={t('searchAndQuickCommands')}
        aria-autocomplete="list"
        aria-haspopup="grid"
        aria-expanded={isOpen && entries.length > 0}
        aria-controls={isOpen && entries.length ? `${baseId}-results` : undefined}
        aria-activedescendant={activeId}
        value={query}
        onFocus={() => { if (!isOpen) onOpen(); }}
        onChange={(event) => {
          // The field may have kept the focus while the results were closed, as after a throw given up.
          if (!isOpen) onOpen();
          type(event.target.value);
        }}
        onKeyDown={onKeyDown}
        autoComplete="off"
        autoCapitalize="off"
        enterKeyHint="go"
        spellCheck={false}
      />
      {(isOpen || preferences.keyShortcuts) && <kbd aria-hidden="true">{isOpen ? t('esc') : '/'}</kbd>}
      {isOpen && (
        <div className="palette">
          <div className="palette-body">
            {spoken && <SecretStage key={spoken.times} word={spoken.word} />}
            {spoken?.word === 'abracadabra' && <p className="palette-message" role="status">{t('secretFrog')}</p>}
            {entries.length > 0 && (
              <div role="grid" id={`${baseId}-results`} aria-label={t('paletteResults')}>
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
            {!spoken && <p className="palette-message" role="status">{message}</p>}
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
            </span>
            <button type="button" onClick={() => onShellCommand('open-tool', 'shortcuts')}>{t('paletteAllExamples')}</button>
          </footer>
        </div>
      )}
    </div>
  );
}
