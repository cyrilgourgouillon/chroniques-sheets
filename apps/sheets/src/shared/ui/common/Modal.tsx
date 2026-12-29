import { t } from '@/shared/i18n';
import { Modal as Window, type ModalProps } from '@chroniques/ui/controls';

/** The window of every application, in the words of the sheet. */
export default function Modal({ closeLabel = t('closeWindow'), ...props }: Omit<ModalProps, 'closeLabel'> & { closeLabel?: string }) {
  return <Window closeLabel={closeLabel} {...props} />;
}
