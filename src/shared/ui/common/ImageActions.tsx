import type { RefObject } from 'react';
import { t } from '@/shared/i18n';
import { downloadBlob } from '@/shared/sheet/model';
import type { NotifyStatus } from '@/shared/types/status';

const IMAGE_TYPE = 'image/png';

const imageOf = (canvas: HTMLCanvasElement) => new Promise<Blob>((resolve, reject) => {
  canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Empty image'))), IMAGE_TYPE);
});

const canShare = () => typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([], 'image.png', { type: IMAGE_TYPE })] });
const canCopy = () => typeof ClipboardItem === 'function' && Boolean(navigator.clipboard?.write);

interface ImageActionsProps {
  canvas: RefObject<HTMLCanvasElement | null>;
  isReady: boolean;
  /** Without its extension. */
  fileName: string;
  notify: NotifyStatus;
}

/** Everything there is to do with a picture made for the table: send it, copy it, keep it. */
export default function ImageActions({
  canvas, isReady, fileName, notify,
}: ImageActionsProps) {
  const file = `${fileName.replace(/[^\p{L}\p{N}]+/gu, '-')}.png`;
  const withImage = async (use: (image: Promise<Blob>) => Promise<unknown>) => {
    if (!canvas.current) return;
    try {
      await use(imageOf(canvas.current));
    } catch (error) {
      // The player closed the list of what they can share with: nothing went wrong.
      if (!(error instanceof DOMException && error.name === 'AbortError')) notify(t('imageFailed'), 'error');
    }
  };
  const share = () => withImage(async (image) => navigator.share({ files: [new File([await image], file, { type: IMAGE_TYPE })] }));
  // The browser is given the promise: it would refuse an image that comes after the click.
  const copy = () => withImage((image) => navigator.clipboard.write([new ClipboardItem({ [IMAGE_TYPE]: image })]).then(() => notify(t('imageCopied'), 'success')));
  const download = () => withImage(async (image) => downloadBlob(await image, file));
  return (
    <>
      {canShare() && <button type="button" className="primary" disabled={!isReady} onClick={share}>{t('shareImage')}</button>}
      {canCopy() && <button type="button" className={canShare() ? 'secondary' : 'primary'} disabled={!isReady} onClick={copy}>{t('copyImage')}</button>}
      <button type="button" className="secondary" disabled={!isReady} onClick={download}>{t('downloadImage')}</button>
    </>
  );
}
