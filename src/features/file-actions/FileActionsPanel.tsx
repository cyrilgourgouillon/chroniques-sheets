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
        {t('externalEditNotice')}
      </p>
      <p>{t('fileConflictHelp')}</p>
      <div className="file-actions-buttons">
        <button type="button" className="sheet-button file-action-button" onClick={onKeepLocal}>{t('keepBrowserSheet')}</button>
        <button type="button" className="sheet-button file-action-button" onClick={onLoadExternal}>{t('loadFile')}</button>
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
      <button type="button" className="sheet-button file-action-button" onClick={link} title={t('linkedFileHelp')}>
        <span aria-hidden="true">🔗</span>
        {' '}
        {t('linkAFile')}
      </button>
    );
  }
  if (status === 'reconnect') {
    return (
      <button type="button" className="sheet-button file-action-button" onClick={reconnect} title={t('restoreFileAccess', { name: fileName })}>
        <span aria-hidden="true">🔗</span>
        {' '}
        {t('reconnect')}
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
      title={armed ? t('confirmUnlink', { name: fileName }) : t('unlinkFileHint', { name: fileName })}
    >
      <span aria-hidden="true">🔗</span>
      {' '}
      {armed ? t('confirmQuestion') : t('unlink')}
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
        data-tooltip={t('file')}
        aria-expanded={open}
        aria-controls="file-actions-dialog"
        onClick={onToggle}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M6 3.75h8l4 4v12.5H6z" />
          <path d="M14 3.75v4h4M9 13h6M9 16.5h6" />
        </svg>
        <span>{t('file')}</span>
      </button>
      <Modal
        id="file-actions-dialog"
        isOpen={open}
        onClose={onToggle}
        title={t('file')}
        eyebrow={t('chronicles')}
        closeLabel={t('closeFileMenu')}
        className="app-modal--file"
      >
        <section className="file-actions-panel" aria-label={t('fileActions')}>
          <div id="file-actions-content" className="file-actions-content">
            {linkedFile.available && (
            <section className="file-actions-group" aria-labelledby="file-link-heading">
              <div className="file-actions-group-copy">
                <h3 id="file-link-heading" className="file-actions-group-title">{t('automaticFileSync')}</h3>
                <p className="file-actions-group-description">{t('fileSyncHelp')}</p>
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
                <h3 id="file-transfer-heading" className="file-actions-group-title">{t('importAndExport')}</h3>
                <p className="file-actions-group-description">{t('fileActionsHelp')}</p>
              </div>
              <div className="file-actions-buttons">
                <button type="button" className="sheet-button file-action-button" onClick={onLoad}>
                  <span aria-hidden="true">↥</span>
                  {' '}
                  {t('load')}
                </button>
                <button type="button" className="sheet-button file-action-button file-action-save" onClick={onSave}>
                  <span aria-hidden="true">↓</span>
                  {' '}
                  {t('save')}
                </button>
              </div>
            </section>
            {showJsonEditor && (
            <section className="file-actions-group file-actions-json-group" aria-labelledby="file-json-heading">
              <div className="file-actions-group-copy">
                <h3 id="file-json-heading" className="file-actions-group-title">{t('rawJsonEditor')}</h3>
                <p className="file-actions-group-description">{t('jsonEditorHelp')}</p>
              </div>
              <div className="file-actions-buttons">
                <button type="button" className="sheet-button file-action-button" onClick={onOpenJson}>
                  <span aria-hidden="true">{'{}'}</span>
                  {' '}
                  {t('openJsonEditor')}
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
