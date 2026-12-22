import Icon from '@/shared/ui/common/Icon';
import {
  useEffect, useRef, useState, type ReactNode,
} from 'react';
import { FileActionsPanel, type FileActionsPanelProps } from '@/features/file-actions';

import { t } from '@/shared/i18n';

interface ToolbarProps {
  onOpenSettings: () => void;
  onOpenHistory: () => void;
  onToggleCombatSummary: () => void;
  combatSummaryOpen: boolean;
  fileActions: FileActionsPanelProps | null;
  roster: ReactNode;
  hasCharacter: boolean;
}

export default function Toolbar({
  onOpenSettings,
  onOpenHistory,
  onToggleCombatSummary,
  combatSummaryOpen,
  fileActions,
  roster,
  hasCharacter,
}: ToolbarProps) {
  const combatButtonLabel = t(combatSummaryOpen ? 'sheetButton' : 'summaryButton');
  const [menuOpen, setMenuOpen] = useState(false);
  const toolbarRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const dismissOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !toolbarRef.current?.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const dismissWithEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !toggleRef.current?.getClientRects().length) return;
      event.preventDefault();
      event.stopPropagation();
      setMenuOpen(false);
      toggleRef.current.focus({ preventScroll: true });
    };
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', dismissWithEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', dismissWithEscape);
    };
  }, [menuOpen]);

  return (
    <header
      id="toolbar"
      ref={toolbarRef}
      data-menu-open={menuOpen || undefined}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
      }}
    >
      <div className="brand-lockup">
        <span className="brand-mark" aria-hidden="true">✦</span>
        <h1>
          <span className="brand-name">{t('chronicles')}</span>
          <span className="brand-view-title">{t('characterSheet')}</span>
        </h1>
      </div>
      <button
        ref={toggleRef}
        id="toolbar-menu-toggle"
        type="button"
        className="toolbar-menu-toggle"
        aria-controls="toolbar-actions"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((current) => !current)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d={menuOpen ? 'M6 6l12 12M18 6 6 18' : 'M4 6h16M4 12h16M4 18h16'} />
        </svg>
        <span>{t('mainMenu')}</span>
      </button>
      <div
        id="toolbar-actions"
        className="toolbar-actions"
        onClickCapture={(event) => {
          const target = event.target instanceof Element && event.target.closest('button');
          if (!menuOpen || !target || !event.currentTarget.contains(target) || !toggleRef.current?.getClientRects().length) return;
          // Dialogs can restore focus to the menu toggle after its actions are hidden.
          toggleRef.current.focus({ preventScroll: true });
          setMenuOpen(false);
        }}
      >
        {roster}
        {fileActions && <FileActionsPanel {...fileActions} />}
        {hasCharacter && (
          <>
            <button id="btn-history" type="button" aria-label={t('history')} title={t('history')} onClick={onOpenHistory}>
              <Icon name="history" />
              <span className="toolbar-action-label">{t('history')}</span>
            </button>
            <button id="btn-settings" type="button" aria-label={t('settings')} title={t('settings')} onClick={onOpenSettings}>
              <Icon name="settings" />
              <span className="toolbar-action-label">{t('settings')}</span>
            </button>
            <button id="btn-combat" type="button" aria-label={combatButtonLabel} title={combatButtonLabel} onClick={onToggleCombatSummary}>
              <Icon name={combatSummaryOpen ? 'sheet' : 'combat'} />
              <span className="toolbar-action-label">{t(combatSummaryOpen ? 'characterSheet' : 'toolbarCombatAction')}</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
