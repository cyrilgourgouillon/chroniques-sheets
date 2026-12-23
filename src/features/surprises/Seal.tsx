import { PixelPicture } from '@/features/appearance';
import { t } from '@/shared/i18n';
import Modal from '@/shared/ui/common/Modal';
import { SEALED_NOTEBOOK } from './pixels/seal';

const CODE = ['↑', '↑', '↓', '↓', '←', '→', '←', '→', 'B', 'A'];

/** Who knows the old code may have it all. One asks first: the mystery does not come back on its own. */
export default function Seal({
  isOpen, left, isOneKept, onBreak, onClose,
}: { isOpen: boolean; left: number; /** Something stays out of its reach. */ isOneKept: boolean; onBreak: () => void; onClose: () => void }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('sealTitle')} className="app-modal--seal" initialFocus=".seal-keep">
      {isOpen && (
        <div className="seal">
          <PixelPicture className="seal-notebook" picture={SEALED_NOTEBOOK} />
          {/* The keys light up one after the other, as they were typed. */}
          <p className="seal-code" aria-hidden="true">
            {CODE.map((key, index) => <kbd key={index} style={{ animationDelay: `${index * 80}ms` }}>{key}</kbd>)}
          </p>
          <p className="seal-warning">{t(left === 1 ? 'sealWarningOne' : 'sealWarning', { count: left })}</p>
          {isOneKept && <p>{t('sealExcept')}</p>}
          <p>{t('sealReset')}</p>
          <footer>
            <button type="button" className="seal-keep" onClick={onClose}>{t('sealKeep')}</button>
            <button type="button" className="seal-break" onClick={onBreak}>{t('sealBreak')}</button>
          </footer>
        </div>
      )}
    </Modal>
  );
}
