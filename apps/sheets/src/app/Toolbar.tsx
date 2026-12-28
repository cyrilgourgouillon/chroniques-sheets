import {
  useEffect, useRef, useState, type ReactNode,
} from 'react';
import { PixelAvatar } from '@/features/appearance';
import { characterStates, HitPointGauge, stateLabel } from '@/features/character';
import { FileActionsPanel, type FileActionsPanelProps } from '@/features/file-actions';
import { t } from '@/shared/i18n';
import { useEditing } from '@/shared/sheet/editing';
import { fieldText } from '@/shared/sheet/fieldText';
import { pendingConcentrationSave } from '@/shared/sheet/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import Icon from '@/shared/ui/common/Icon';
import Logo from '@chroniques/dice-react/logo';
import { characterName } from '@/shared/sheet/characterLabels';

interface ToolbarProps {
  hasCharacter: boolean;
  /** The band is out of sight: the bar says who is played, with their hit points and armor class. */
  brief: boolean;
  search: ReactNode;
  roster: ReactNode;
  fileActions: FileActionsPanelProps;
  canUndo: boolean;
  onUndo: () => void;
  /** Missing until something was undone. */
  onRedo?: () => void;
  onOpenHistory: () => void;
  onOpenSession: () => void;
  /** Missing until there is something to read in it. */
  onOpenNotebook?: () => void;
  /** Something in the notebook has yet to be read. */
  hasNews?: boolean;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
}

function BriefCharacter() {
  const { data } = useSheet();
  const { edit } = useEditing();
  const states = characterStates(data);
  const difficulty = pendingConcentrationSave(data);
  const stateNames = [...(difficulty === null ? [] : [t('concentrationSave', { difficulty })]), ...states.map(stateLabel)].join(', ');
  return (
    <>
      <PixelAvatar data={data} bust />
      <b className="bar-name">{characterName(data)}</b>
      <HitPointGauge />
      <span className="bar-armor">{`${t('ac')} ${fieldText(data.classe_armure).trim() || '—'}`}</span>
      {states.length > 0 && (
        <button type="button" className="bar-states" data-urgent={difficulty !== null || undefined} title={stateNames} aria-label={stateNames} onClick={() => edit({ kind: 'states' })}>
          {difficulty === null ? (
            <>
              <span>{[stateLabel(states[0]), ...(states.length > 1 ? [`+${states.length - 1}`] : [])].join(' ')}</span>
              {/* A phone has room for a number, no more. */}
              <b>{states.length}</b>
            </>
          ) : t('pendingSaveShort', { difficulty })}
        </button>
      )}
    </>
  );
}

/** The top bar: who is played, the search, and everything about the sheet itself. */
export default function Toolbar({
  hasCharacter, brief, search, roster, fileActions, canUndo, onUndo, onRedo, onOpenHistory, onOpenSession, onOpenNotebook, hasNews = false, onOpenSettings, onOpenHelp,
}: ToolbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const toolbarRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const dismissOutside = ({ target }: PointerEvent) => {
      if (target instanceof Node && !toolbarRef.current?.contains(target)) setMenuOpen(false);
    };
    const dismissWithEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setMenuOpen(false);
      toggleRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', dismissWithEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', dismissWithEscape);
    };
  }, [menuOpen]);

  return (
    <header id="toolbar" className="bar" ref={toolbarRef} data-brief={brief || undefined} data-menu-open={menuOpen || undefined}>
      <div className="bar-in">
        <div className="bar-who">
          {brief ? <BriefCharacter /> : (
            <span className="bar-brand">
              <Logo />
              {t('chronicles')}
            </span>
          )}
        </div>
        {search}
        {hasCharacter && (
          <button type="button" id="btn-undo" className="bar-button" disabled={!canUndo} aria-label={t('undo')} title={t('undo')} onClick={onUndo}>
            <Icon name="undo" />
          </button>
        )}
        {hasCharacter && onRedo && (
          <button type="button" id="btn-redo" className="bar-button" aria-label={t('redo')} title={t('redo')} onClick={onRedo}>
            <Icon name="redo" />
          </button>
        )}
        <button
          ref={toggleRef}
          type="button"
          id="toolbar-menu-toggle"
          className="bar-button"
          aria-controls="toolbar-actions"
          aria-expanded={menuOpen}
          aria-label={t('mainMenu')}
          onClick={() => setMenuOpen((current) => !current)}
        >
          <Icon name={menuOpen ? 'close' : 'menu'} />
          {hasNews && !menuOpen && <i className="news-dot" aria-hidden="true" />}
        </button>
        <div
          id="toolbar-actions"
          className="bar-actions"
          role="group"
          aria-label={t('mainMenu')}
          onClickCapture={({ target, currentTarget }) => {
            const button = target instanceof Element && target.closest('button');
            if (!menuOpen || !button || !currentTarget.contains(button)) return;
            // The window that opens gives the focus back once its button is hidden: to the toggle, then.
            toggleRef.current?.focus({ preventScroll: true });
            setMenuOpen(false);
          }}
        >
          {roster}
          <FileActionsPanel {...fileActions} />
          {hasCharacter && (
            <>
              <button type="button" id="btn-history" className="bar-button" aria-label={t('history')} title={t('history')} onClick={onOpenHistory}>
                <Icon name="history" />
                <span>{t('history')}</span>
              </button>
              <button type="button" id="btn-session" className="bar-button" aria-label={t('sessionSummary')} title={t('sessionSummary')} onClick={onOpenSession}>
                <Icon name="session" />
                <span>{t('sessionSummary')}</span>
              </button>
              {onOpenNotebook && (
                <button type="button" id="btn-notebook" className="bar-button" aria-label={t('notebook')} title={t(hasNews ? 'notebookNews' : 'notebook')} onClick={onOpenNotebook}>
                  <Icon name="notebook" />
                  <span>{t('notebook')}</span>
                  {hasNews && <i className="news-dot" aria-hidden="true" />}
                </button>
              )}
              <button type="button" id="btn-settings" className="bar-button" aria-label={t('settings')} title={t('settings')} onClick={onOpenSettings}>
                <Icon name="settings" />
                <span>{t('settings')}</span>
              </button>
              <button type="button" id="btn-help" className="bar-button" aria-label={t('keyboardShortcuts')} title={t('keyboardShortcuts')} onClick={onOpenHelp}>
                <Icon name="info" />
                <span>{t('help')}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
