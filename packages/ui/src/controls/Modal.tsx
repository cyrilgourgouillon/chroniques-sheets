import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  closeLabel: string;
  initialFocus?: string;
  scrollToInitialFocus?: boolean;
  className?: string;
  id?: string;
  /** False for mandatory decisions: hides the close button, Escape and backdrop dismissal. */
  dismissible?: boolean;
  children: React.ReactNode;
}

/** A window over the page, for what is worth stopping for. */
export function Modal({
  isOpen,
  onClose,
  title,
  eyebrow,
  closeLabel,
  initialFocus,
  scrollToInitialFocus = false,
  className = '',
  id,
  dismissible = true,
  children,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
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
  }, [isOpen, initialFocus, scrollToInitialFocus]);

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
      <div className="app-modal-content">
        <header className="window-head">
          <div>
            {eyebrow && <p className="app-modal-eyebrow">{eyebrow}</p>}
            <h2 id={titleId}>{title}</h2>
          </div>
          {dismissible && (
            <button type="button" className="window-close" aria-label={closeLabel} onClick={onClose}><Icon name="close" /></button>
          )}
        </header>
        <div className="app-modal-body">{children}</div>
      </div>
    </dialog>,
    document.body,
  );
}
