import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

interface DrawerProps {
  title: string;
  closeLabel: string;
  side?: 'left' | 'right';
  onClose: () => void;
  children: ReactNode;
}

/** Opens over one side of the page, and leaves the other in sight: what is chosen there shows at once. Mounted, it is open. */
export function Drawer({
  title, closeLabel, side = 'right', onClose, children,
}: DrawerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const drawer = dialog.current;
    drawer?.showModal();
    return () => drawer?.close();
  }, []);
  return (
    // The native dialog handles Escape. A click beside it is another way out.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog ref={dialog} className="drawer" data-side={side} aria-label={title} onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="window-head">
        <div><h2>{title}</h2></div>
        <button type="button" className="window-close" aria-label={closeLabel} title={closeLabel} onClick={onClose}><Icon name="close" /></button>
      </div>
      <div className="drawer-body">{children}</div>
    </dialog>
  );
}
