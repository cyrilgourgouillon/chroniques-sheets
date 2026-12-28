import { useEffect, useRef, useState } from 'react';
import { useArmedAction } from '@/shared/hooks/useArmedAction';
import { t, useLanguage } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { NotifyStatus } from '@/shared/types/status';
import Icon from '@/shared/ui/common/Icon';
import ImageActions from '@/shared/ui/common/ImageActions';
import Modal from '@/shared/ui/common/Modal';
import { useSessionLog } from './hooks/useSessionLog';
import { countedLines, headlines, sessionHonor } from './model';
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
  const name = fieldText(data.nom_personnage).trim() || t('unnamed');

  useEffect(() => {
    if (!isOpen || !stats || !canvas.current) return;
    drawSessionCard(canvas.current, stats, data).then(() => setIsReady(true), () => setIsReady(false));
  }, [isOpen, stats, data, language]);

  const everything = (
    <button type="button" className="session-everything" onClick={onOpenStatistics}>
      <Icon name="die" />
      {t('statistics')}
    </button>
  );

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
            {everything}
            <button type="button" className="secondary session-restart" data-armed={armed || undefined} onClick={trigger} onBlur={disarm}>{t(armed ? 'confirmRestartSession' : 'restartSession')}</button>
            <p className="hint">{t('sessionHint')}</p>
          </div>
        </div>
      ) : (
        <>
          <p className="session-empty">{t('sessionEmpty')}</p>
          {everything}
        </>
      )}
    </Modal>
  );
}
