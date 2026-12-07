import { FileActionsPanel } from '@/features/file-actions';

import { t } from '@/shared/i18n';

export default function Toolbar({
  onOpenSettings,
  onOpenHistory,
  onToggleCombatSummary,
  combatSummaryOpen,
  fileActions,
}) {
  return (
    <header id="toolbar">
      <div className="brand-lockup">
        <span className="brand-mark" aria-hidden="true">{t('✦')}</span>
        <h1>
          <span>{t('Chroniques')}</span>
          {t('Fiche de personnage')}
        </h1>
      </div>
      {fileActions && <FileActionsPanel {...fileActions} />}
      <button id="btn-history" type="button" onClick={onOpenHistory}>
        <span aria-hidden="true">{t('↶')}</span>
        {' '}
        {t('Historique')}
      </button>
      <button id="btn-settings" type="button" onClick={onOpenSettings}>
        <span aria-hidden="true">{t('⚙')}</span>
        {' '}
        {t('Paramètres')}
      </button>
      <button id="btn-combat" type="button" onClick={onToggleCombatSummary}>
        <span aria-hidden="true">{combatSummaryOpen ? '↩' : '⚔'}</span>
        {combatSummaryOpen ? 'Fiche' : 'Résumé'}
      </button>
    </header>
  );
}
