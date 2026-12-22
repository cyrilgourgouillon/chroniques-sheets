import Icon from '@/shared/ui/common/Icon';
import { useEffect, useRef, useState } from 'react';
import Modal from '@/shared/ui/common/Modal';
import { useArmedAction } from '@/shared/hooks/useArmedAction';

import { t } from '@/shared/i18n';
import type { useLinkedFile } from './hooks/useLinkedFile';
import './FileActionsPanel.css';

const JSON_EDITOR_MIN_WIDTH = 1200;
const canShowRawJsonEditor = (viewportWidth: number) => viewportWidth >= JSON_EDITOR_MIN_WIDTH;

type LinkedFile = ReturnType<typeof useLinkedFile>;

function LinkedConflict({ conflict, onKeepLocal, onLoadExternal }: {
  conflict: NonNullable<LinkedFile['conflict']>; onKeepLocal: () => void; onLoadExternal: () => void;
}) {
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
  status, fileName = '', link, reconnect, unlink,
}: Pick<LinkedFile, 'status' | 'fileName' | 'link' | 'reconnect' | 'unlink'>) {
  const { armed, trigger, disarm } = useArmedAction(unlink);

  if (status === 'none') {
    return (
      <button type="button" className="sheet-button file-action-button" onClick={link} title={t('linkedFileHelp')}>
        <Icon name="link" />
        {' '}
        {t('linkAFile')}
      </button>
    );
  }
  if (status === 'reconnect') {
    return (
      <button type="button" className="sheet-button file-action-button" onClick={reconnect} title={t('restoreFileAccess', { name: fileName })}>
        <Icon name="link" />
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
      <Icon name="link" />
      {' '}
      {armed ? t('confirmQuestion') : t('unlink')}
    </button>
  );
}

export interface FileActionsPanelProps {
  // Quoted: with the Babel parser a bare `open` key trips no-restricted-globals.
  'open': boolean;
  onToggle: () => void;
  onLoad: (kind: 'character' | 'collection') => void;
  onSave: (kind: 'character' | 'collection') => void;
  onPasteCharacter: () => void;
  onOpenJson: () => void;
  linkedFile: LinkedFile;
  hasCharacter: boolean;
}

export default function FileActionsPanel({
  open, onToggle, onLoad, onSave, onPasteCharacter, onOpenJson, linkedFile, hasCharacter,
}: FileActionsPanelProps) {
  const [menu, setMenu] = useState<'load' | 'save' | null>(null);
  const choices = useRef<HTMLDivElement>(null);
  const saveTrigger = useRef<HTMLButtonElement>(null);
  const [showJsonEditor, setShowJsonEditor] = useState(() => canShowRawJsonEditor(window.innerWidth));

  useEffect(() => {
    const updateViewport = () => setShowJsonEditor(canShowRawJsonEditor(window.innerWidth));
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  useEffect(() => {
    if (!open) setMenu(null);
  }, [open]);

  useEffect(() => {
    if (menu) choices.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
  }, [menu]);

  const close = () => { setMenu(null); onToggle(); };

  const transfer = (kind: 'character' | 'collection') => {
    if (menu === 'load') {
      close();
      onLoad(kind);
    } else {
      saveTrigger.current?.focus();
      setMenu(null);
      onSave(kind);
    }
  };

  return (
    <div className="file-actions-widget">
      <button
        type="button"
        className="sheet-tools-launcher file-actions-launcher"
        aria-label={t('file')}
        title={t('file')}
        aria-expanded={open}
        aria-controls="file-actions-dialog"
        onClick={onToggle}
      >
        <Icon name="file" />
        <span className="toolbar-action-label">{t('file')}</span>
      </button>
      <Modal
        id="file-actions-dialog"
        isOpen={open}
        onClose={close}
        title={t('file')}
        closeLabel={t('closeFileMenu')}
        className="app-modal--file"
      >
        <div className="file-actions-panel">
          <section className="file-transfer" aria-label={t('importAndExport')}>
            <div className="file-transfer-triggers">
              {(['load', 'save'] as const).map((mode) => (
                <button
                  key={mode}
                  ref={mode === 'save' ? saveTrigger : undefined}
                  type="button"
                  className="sheet-button file-transfer-trigger"
                  aria-expanded={menu === mode}
                  aria-controls="file-transfer-options"
                  onClick={() => setMenu(menu === mode ? null : mode)}
                >
                  <span className="file-tool-icon" aria-hidden="true">{mode === 'load' ? '↑' : '↓'}</span>
                  <span>{t(mode)}</span>
                  <span className="file-chevron" aria-hidden="true" />
                </button>
              ))}
            </div>
            <div ref={choices} id="file-transfer-options" className="file-transfer-options" hidden={!menu}>
              <button type="button" className="sheet-button file-transfer-option" disabled={menu === 'save' && !hasCharacter} onClick={() => transfer('character')}>
                <span aria-hidden="true">◇</span>
                {t(menu === 'load' ? 'importCharacter' : 'exportCharacter')}
              </button>
              <button type="button" className="sheet-button file-transfer-option" onClick={() => transfer('collection')}>
                <span aria-hidden="true">▤</span>
                {t(menu === 'load' ? 'importAllCharacters' : 'exportAllCharacters')}
              </button>
              {menu === 'load' && (
                <button
                  type="button"
                  className="sheet-button file-transfer-option"
                  onClick={() => { close(); onPasteCharacter(); }}
                >
                  <span aria-hidden="true">{'{}'}</span>
                  {t('pasteCharacterJson')}
                </button>
              )}
            </div>
          </section>
          {hasCharacter && linkedFile.available && (
            <section className="file-tool" aria-labelledby="file-link-heading">
              <div className="file-tool-row">
                <div>
                  <h3 id="file-link-heading">{t('automaticFileSync')}</h3>
                  <p className="file-tool-detail">{linkedFile.fileName || t('fileSyncHelp')}</p>
                </div>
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
          {hasCharacter && showJsonEditor && (
            <div className="file-tool file-actions-json-group">
              <button type="button" className="sheet-button file-tool-editor" onClick={onOpenJson}>
                <span className="file-tool-icon" aria-hidden="true">{'{}'}</span>
                <span>{t('openJsonEditor')}</span>
                <span className="file-editor-arrow" aria-hidden="true">↗</span>
              </button>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
