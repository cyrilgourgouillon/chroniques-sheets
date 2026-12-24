import { useEffect, useRef, useState } from 'react';
import { describeParty } from '@/features/appearance';
import { t, useLanguage } from '@/shared/i18n';
import type { NotifyStatus } from '@/shared/types/status';
import ImageActions from '@/shared/ui/common/ImageActions';
import { drawPhoto, type Sitting } from './photoCard';

/** The party on a picture that can be sent, in the place of the table for as long as it is looked at. */
export default function PartyPhoto({
  people, place, cat, notify, onClose,
}: Sitting & { notify: NotifyStatus; onClose: () => void }) {
  const language = useLanguage();
  const canvas = useRef<HTMLCanvasElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const [isReady, setIsReady] = useState(false);
  useEffect(() => {
    if (canvas.current) drawPhoto(canvas.current, { people, place, cat }).then(() => setIsReady(true), () => setIsReady(false));
  }, [people, place, cat, language]);
  // The button that took it is gone.
  useEffect(() => back.current?.focus({ preventScroll: true }), []);
  return (
    <div className="companions companions--photo">
      <span className="party-photo" role="img" aria-label={t('partyPhotoOf', { scene: describeParty(people, place) })}><canvas ref={canvas} /></span>
      <div className="companions-acts">
        <ImageActions canvas={canvas} isReady={isReady} fileName={t('partyPhotoFile')} notify={notify} />
        <button ref={back} type="button" className="secondary" onClick={onClose}>{t('backToTable')}</button>
      </div>
    </div>
  );
}
