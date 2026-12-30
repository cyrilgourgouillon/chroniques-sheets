import { useEffect, useRef, useState } from 'react';
import { useArmedAction } from '@/shared/hooks/useArmedAction';
import { t, useLanguage } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { NotifyStatus } from '@/shared/types/status';
import Icon from '@/shared/ui/common/Icon';
import ImageActions from '@/shared/ui/common/ImageActions';
import Modal from '@/shared/ui/common/Modal';
import { AlbumCard, AlbumList } from './Album';
import { useSessionLog } from './hooks/useSessionLog';
import {
  countedLines, headlines, LONGEST_ALBUM, readAlbum, removeFromAlbum, sessionHonor, type AlbumPage,
} from './model';
import { drawSessionCard } from './sessionCard';

interface SessionSummaryProps {
  characterId: string;
  /** Changes when another version of the sheet takes its place. */
  revision: number;
  isOpen: boolean;
  onClose: () => void;
  notify: NotifyStatus;
  /** Everything since the first day, rather than this session alone. */
  onOpenStatistics: () => void;
}

/** It counts all the time, and only shows when asked. */
export default function SessionSummary({
  characterId, revision, isOpen, onClose, notify, onOpenStatistics,
}: SessionSummaryProps) {
  const { data } = useSheet();
  const { stats, restart } = useSessionLog(characterId, revision);
  const { armed, trigger, disarm } = useArmedAction(restart);
  const language = useLanguage();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [isReady, setIsReady] = useState(false);
  const [album, setAlbum] = useState<readonly AlbumPage[]>([]);
  /** The session of today, all those that are over, or one of them. */
  const [view, setView] = useState<'now' | 'album' | AlbumPage>('now');
  const name = fieldText(data.nom_personnage).trim() || t('unnamed');

  // The session that ended joins the album when the next one begins, whether or not this window is open.
  useEffect(() => {
    if (!isOpen) return;
    setAlbum(readAlbum(characterId));
    setView('now');
  }, [isOpen, characterId]);
  useEffect(() => {
    if (!isOpen || view !== 'now' || !stats || !canvas.current) return;
    drawSessionCard(canvas.current, stats, data).then(() => setIsReady(true), () => setIsReady(false));
  }, [isOpen, view, stats, data, language]);

  const more = (
    <div className="session-more">
      <button type="button" className="session-everything" onClick={onOpenStatistics}>
        <Icon name="die" />
        {t('statistics')}
      </button>
      {album.length > 0 && (
        <button type="button" className="session-everything" onClick={() => setView('album')}>
          <Icon name="notes" />
          {t('openAlbum', { count: album.length })}
        </button>
      )}
    </div>
  );

  if (view === 'album') {
    return (
      <Modal isOpen={isOpen} onClose={onClose} title={t('sessionAlbum')} className="app-modal--album">
        <AlbumList pages={album} onLook={setView} />
        <footer className="album-foot">
          <p className="hint">{t('albumHint', { most: LONGEST_ALBUM })}</p>
          <button type="button" className="secondary" onClick={() => setView('now')}>{t('backToSession')}</button>
        </footer>
      </Modal>
    );
  }
  if (view !== 'now') {
    return (
      <Modal isOpen={isOpen} onClose={onClose} title={t('sessionAlbum')} className="app-modal--session">
        <AlbumCard
          page={view}
          notify={notify}
          onBack={() => setView('album')}
          onRemove={() => {
            const left = removeFromAlbum(characterId, view);
            setAlbum(left);
            setView(left.length ? 'album' : 'now');
          }}
        />
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('sessionSummary')} className="app-modal--session">
      {stats ? (
        <div className="session-view">
          <span
            className="session-card"
            role="img"
            aria-label={t('sessionImage', {
              name, ...sessionHonor(stats, data), lines: [...headlines(stats), ...countedLines(stats)].map(({ value, label }) => `${label} : ${value}`).join(', '),
            })}
          >
            <canvas ref={canvas} />
          </span>
          <div className="session-acts">
            <ImageActions canvas={canvas} isReady={isReady} fileName={`bilan-${name}`} notify={notify} />
            {more}
            <button type="button" className="secondary session-restart" data-armed={armed || undefined} onClick={trigger} onBlur={disarm}>{t(armed ? 'confirmRestartSession' : 'restartSession')}</button>
            <p className="hint">{t('sessionHint')}</p>
          </div>
        </div>
      ) : (
        <>
          <p className="session-empty">{t('sessionEmpty')}</p>
          {more}
        </>
      )}
    </Modal>
  );
}
