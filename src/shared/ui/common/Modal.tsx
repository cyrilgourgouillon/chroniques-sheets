import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

import { t } from '@/shared/i18n';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  closeLabel?: string;
  headerActions?: React.ReactNode;
  initialFocus?: string;
  scrollToInitialFocus?: boolean;
  presentation?: 'modal' | 'popup';
  className?: string;
  id?: string;
  /** False for mandatory decisions: hides the close button, Escape and backdrop dismissal. */
  dismissible?: boolean;
  children: React.ReactNode;
}

export default function Modal({
  isOpen,
  onClose,
  title,
  eyebrow,
  closeLabel = t('closeWindow'),
  headerActions,
  initialFocus,
  scrollToInitialFocus = false,
  presentation = 'modal',
  className = '',
  id,
  dismissible = true,
  children,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (presentation !== 'modal') return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
      if (initialFocus) {
        const target = dialog.querySelector<HTMLElement>(initialFocus);
        target?.focus({ preventScroll: true });
        if (scrollToInitialFocus) target?.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    }
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen, initialFocus, presentation, scrollToInitialFocus]);

  const content = (
    <div className="app-modal-content">
      <header className="app-modal-heading">
        <div>
          {eyebrow && <p className="app-modal-eyebrow">{eyebrow}</p>}
          <h2 id={titleId}>{title}</h2>
        </div>
        <div className="app-modal-actions">
          {headerActions}
          {dismissible && (
            <button type="button" className="app-modal-close" aria-label={closeLabel} onClick={onClose}>×</button>
          )}
        </div>
      </header>
      {children}
    </div>
  );

  if (presentation === 'popup') {
    if (!isOpen) return null;
    return (
      <section
        id={id}
        className={`app-modal-popup ${className}`.trim()}
        role="dialog"
        aria-modal="false"
        aria-labelledby={titleId}
      >
        {content}
      </section>
    );
  }

  return createPortal(
    // The native dialog handles Escape; backdrop clicks are an additional dismissal method.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialogRef}
      id={id}
      className={`app-modal ${className}`.trim()}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); if (dismissible) onClose(); }}
      onClick={(event) => { if (dismissible && event.target === event.currentTarget) onClose(); }}
    >
      {content}
    </dialog>,
    document.body,
  );
}
