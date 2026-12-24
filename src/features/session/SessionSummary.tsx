import { useEffect, useRef, useState } from 'react';
import { useArmedAction } from '@/shared/hooks/useArmedAction';
import { t, useLanguage } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import { downloadBlob } from '@/shared/sheet/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { NotifyStatus } from '@/shared/types/status';
import Icon from '@/shared/ui/common/Icon';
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

const IMAGE_TYPE = 'image/png';

const imageOf = (canvas: HTMLCanvasElement) => new Promise<Blob>((resolve, reject) => {
  canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Empty image'))), IMAGE_TYPE);
});

const canShare = () => typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([], 'bilan.png', { type: IMAGE_TYPE })] });
const canCopy = () => typeof ClipboardItem === 'function' && Boolean(navigator.clipboard?.write);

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

  const fileName = `bilan-${name.replace(/[^\p{L}\p{N}]+/gu, '-')}.png`;
  const withImage = async (use: (image: Promise<Blob>) => Promise<unknown>) => {
    if (!canvas.current) return;
    try {
      await use(imageOf(canvas.current));
    } catch (error) {
      // The player closed the list of what they can share with: nothing went wrong.
      if (!(error instanceof DOMException && error.name === 'AbortError')) notify(t('imageFailed'), 'error');
    }
  };
  const share = () => withImage(async (image) => navigator.share({ files: [new File([await image], fileName, { type: IMAGE_TYPE })] }));
  // The browser is given the promise: it would refuse an image that comes after the click.
  const copy = () => withImage((image) => navigator.clipboard.write([new ClipboardItem({ [IMAGE_TYPE]: image })]).then(() => notify(t('imageCopied'), 'success')));
  const download = () => withImage(async (image) => downloadBlob(await image, fileName));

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
            {canShare() && <button type="button" className="primary" disabled={!isReady} onClick={share}>{t('shareImage')}</button>}
            {canCopy() && <button type="button" className={canShare() ? 'secondary' : 'primary'} disabled={!isReady} onClick={copy}>{t('copyImage')}</button>}
            <button type="button" className="secondary" disabled={!isReady} onClick={download}>{t('downloadImage')}</button>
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
