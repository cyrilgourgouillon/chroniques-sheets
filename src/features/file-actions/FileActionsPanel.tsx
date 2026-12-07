import { useEffect, useState } from 'react';
import Modal from '@/shared/ui/common/Modal';
import { useArmedAction } from '@/shared/hooks/useArmedAction';

import { t } from '@/shared/i18n';

const JSON_EDITOR_MIN_WIDTH = 1200;
const canShowRawJsonEditor = (viewportWidth: number) => viewportWidth >= JSON_EDITOR_MIN_WIDTH;

function LinkedConflict({ conflict, onKeepLocal, onLoadExternal }) {
  return (
    <div className="file-link-conflict" role="alert">
      <p>
        <strong>{conflict.fileName}</strong>
        {' '}
        {t('a été modifié ailleurs pendant vos propres changements.')}
      </p>
      <p>{t('Aucune version n’a été écrasée. Choisissez celle à conserver.')}</p>
      <div className="file-actions-buttons">
        <button type="button" className="sheet-button file-action-button" onClick={onKeepLocal}>{t('Garder la fiche du navigateur')}</button>
        <button type="button" className="sheet-button file-action-button" onClick={onLoadExternal}>{t('Charger le fichier')}</button>
      </div>
    </div>
  );
}

function LinkFileButton({
  status, fileName, link, reconnect, unlink,
}) {
  const { armed, trigger, disarm } = useArmedAction(unlink);

  if (status === 'none') {
    return (
      <button type="button" className="sheet-button file-action-button" onClick={link} title={t('Lire et écrire la fiche directement dans un fichier JSON')}>
        <span aria-hidden="true">{t('🔗')}</span>
        {' '}
        {t('Lier un fichier')}
      </button>
    );
  }
  if (status === 'reconnect') {
    return (
      <button type="button" className="sheet-button file-action-button" onClick={reconnect} title={t(`Redonner l’accès à ${fileName}`)}>
        <span aria-hidden="true">{t('🔗')}</span>
        {' '}
        {t('Reconnecter')}
      </button>
    );
  }
  return (
    <button
      type="button"
      className="sheet-button file-action-button"
      onClick={trigger}
      onBlur={disarm}
      onMouseLeave={disarm}
      title={armed ? `Confirmer : délier ${fileName}` : `Fiche liée à ${fileName} — cliquer pour délier`}
    >
      <span aria-hidden="true">{t('🔗')}</span>
      {' '}
      {armed ? 'Confirmer ?' : 'Délier'}
    </button>
  );
}

export default function FileActionsPanel({
  open, onToggle, onLoad, onSave, onOpenJson, linkedFile,
}) {
  const [showJsonEditor, setShowJsonEditor] = useState(() => canShowRawJsonEditor(window.innerWidth));

  useEffect(() => {
    const updateViewport = () => setShowJsonEditor(canShowRawJsonEditor(window.innerWidth));
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  return (
    <div className="file-actions-widget">
      <button
        type="button"
        className="sheet-tools-launcher file-actions-launcher"
        aria-expanded={open}
        aria-controls="file-actions-dialog"
        onClick={onToggle}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M6 3.75h8l4 4v12.5H6z" />
          <path d="M14 3.75v4h4M9 13h6M9 16.5h6" />
        </svg>
        <span>{t('Fichier')}</span>
      </button>
      <Modal
        id="file-actions-dialog"
        isOpen={open}
        onClose={onToggle}
        title={t('Fichier')}
        eyebrow={t('Chroniques')}
        closeLabel={t('Fermer le menu Fichier')}
        className="app-modal--file"
      >
        <section className="file-actions-panel" aria-label={t('Actions sur le fichier')}>
          <div id="file-actions-content" className="file-actions-content">
            {linkedFile.available && (
            <section className="file-actions-group" aria-labelledby="file-link-heading">
              <div className="file-actions-group-copy">
                <h3 id="file-link-heading" className="file-actions-group-title">{t('Liaison automatique')}</h3>
                <p className="file-actions-group-description">{t('Enregistre automatiquement les modifications de la fiche et recharge celles faites dans le fichier.')}</p>
              </div>
              <div className="file-actions-buttons file-actions-link-buttons">
                <LinkFileButton {...linkedFile} />
              </div>
              {linkedFile.conflict && (
                <LinkedConflict
                  conflict={linkedFile.conflict}
                  onKeepLocal={linkedFile.keepLocal}
                  onLoadExternal={linkedFile.loadExternal}
                />
              )}
            </section>
            )}
            <section className="file-actions-group" aria-labelledby="file-transfer-heading">
              <div className="file-actions-group-copy">
                <h3 id="file-transfer-heading" className="file-actions-group-title">{t('Import et export')}</h3>
                <p className="file-actions-group-description">{t('Charger remplace la fiche avec un fichier JSON ; sauvegarder en télécharge une copie.')}</p>
              </div>
              <div className="file-actions-buttons">
                <button type="button" className="sheet-button file-action-button" onClick={onLoad}>
                  <span aria-hidden="true">{t('↥')}</span>
                  {' '}
                  {t('Charger')}
                </button>
                <button type="button" className="sheet-button file-action-button file-action-save" onClick={onSave}>
                  <span aria-hidden="true">{t('↓')}</span>
                  {' '}
                  {t('Sauvegarder')}
                </button>
              </div>
            </section>
            {showJsonEditor && (
            <section className="file-actions-group file-actions-json-group" aria-labelledby="file-json-heading">
              <div className="file-actions-group-copy">
                <h3 id="file-json-heading" className="file-actions-group-title">{t('Édition JSON brute')}</h3>
                <p className="file-actions-group-description">{t('Ouvrir et modifier directement le JSON de la fiche dans un panneau latéral.')}</p>
              </div>
              <div className="file-actions-buttons">
                <button type="button" className="sheet-button file-action-button" onClick={onOpenJson}>
                  <span aria-hidden="true">{'{}'}</span>
                  {' '}
                  {t('Ouvrir l’éditeur JSON')}
                </button>
              </div>
            </section>
            )}
          </div>
        </section>
      </Modal>
    </div>
  );
}
