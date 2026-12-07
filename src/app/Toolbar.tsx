import { FileActionsPanel } from '@/features/file-actions';

import { t } from '@/shared/i18n';

export default function Toolbar({
  onOpenSettings,
  onOpenHistory,
  onToggleCombatSummary,
  combatSummaryOpen,
  fileActions,
  roster,
  hasCharacter,
}) {
  const combatButtonLabel = t(combatSummaryOpen ? 'sheetButton' : 'summaryButton');

  return (
    <header id="toolbar">
      <div className="brand-lockup">
        <span className="brand-mark" aria-hidden="true">✦</span>
        <h1>
          <span>{t('chronicles')}</span>
          {t('characterSheet')}
        </h1>
      </div>
      {roster}
      {fileActions && <FileActionsPanel {...fileActions} />}
      {hasCharacter && (
      <>
        <button id="btn-history" type="button" aria-label={t('history')} title={t('history')} onClick={onOpenHistory}>
          <span aria-hidden="true">🕘</span>
        </button>
        <button id="btn-settings" type="button" aria-label={t('settings')} title={t('settings')} onClick={onOpenSettings}>
          <span aria-hidden="true">⚙️</span>
        </button>
        <button id="btn-combat" type="button" aria-label={combatButtonLabel} title={combatButtonLabel} onClick={onToggleCombatSummary}>
          <span aria-hidden="true">{combatSummaryOpen ? '↩️' : '⚔️'}</span>
        </button>
      </>
      )}
    </header>
  );
}
