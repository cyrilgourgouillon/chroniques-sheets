import {
  useEffect, useEffectEvent, useRef, useState,
} from 'react';
import { t } from '@/shared/i18n';
import Icon from '@/shared/ui/common/Icon';

/** It comes when nobody expects it: whoever was about to press what lies under it did not mean to open anything. */
const SETTLES_MS = 700;

/** Tells of a new page, and opens the notebook when it is pressed. */
export default function NotebookNotice({ message, onOpen }: { message: string; onOpen: () => void }) {
  const notice = useRef<HTMLButtonElement>(null);
  const open = useEffectEvent(onOpen);
  const [isSettled, setIsSettled] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setIsSettled(true), SETTLES_MS);
    return () => window.clearTimeout(timer);
  }, []);
  // A page is often found with a window open, and nothing outside of that window answers any more: the click goes through to it.
  useEffect(() => {
    if (!isSettled) return undefined;
    const onClick = (event: MouseEvent) => {
      const { clientX: x, clientY: y, target } = event;
      const box = notice.current?.getBoundingClientRect();
      // From a keyboard, a click comes from nowhere.
      if (!box || !event.detail || event.defaultPrevented || (target instanceof Node && notice.current?.contains(target))) return;
      if (x < box.left || x > box.right || y < box.top || y > box.bottom) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      open();
    };
    window.addEventListener('click', onClick, true);
    return () => window.removeEventListener('click', onClick, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Effect Events are not dependencies
  }, [isSettled]);
  return (
    <div id="notebook-notice" role="status">
      <button ref={notice} type="button" className="discovery-notice" data-settled={isSettled || undefined} onClick={onOpen}>
        <Icon name="notebook" />
        <span>
          <strong>{t('notebookNoticeTitle')}</strong>
          <span>{message}</span>
        </span>
      </button>
    </div>
  );
}
