import {
  useCallback, useEffect, useLayoutEffect, useRef, type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import { MovingPicture, PACE_MS } from '@/features/appearance';
import { remember } from '@/features/collection';
import { t } from '@/shared/i18n';
import { drawEmptiness, EMPTINESS_ENDS } from './pixels/emptiness';
import './Secrets.css';

/** The time for the wind to go by, and for everybody to look at each other. */
const HOLD_MS = EMPTINESS_ENDS * PACE_MS;

/** A die without a single face was thrown, or none at all. The lamp goes on, over nothing. */
export default function NoDie({ formula, who, onEnd }: { formula: string; who: string; onEnd: () => void }) {
  const overlay = useRef<HTMLDivElement>(null);
  const end = useRef(onEnd);
  end.current = onEnd;
  const leave = useCallback(() => end.current(), []);
  useLayoutEffect(() => overlay.current?.showPopover?.(), []);
  useEffect(() => remember('nothing', who), [who]);
  useEffect(() => {
    const timer = window.setTimeout(leave, HOLD_MS);
    // Whatever is pressed only gives the light back: it does not press what lies under it.
    const dismiss = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      leave();
    };
    const onKeyDown = (event: KeyboardEvent) => { if (!event.repeat && ['Enter', 'Escape', ' '].includes(event.key)) dismiss(event); };
    window.addEventListener('click', dismiss, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('click', dismiss, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [leave]);
  return createPortal(
    <div ref={overlay} className="no-die" popover="manual" style={{ '--hold': `${HOLD_MS}ms` } as CSSProperties}>
      <MovingPicture className="no-die-table" label={t('secretNoDieScene')} draw={drawEmptiness} stillAt={36} endsAt={EMPTINESS_ENDS} />
      <div className="result-card" role="status">
        <header>{formula}</header>
        <p>{t('secretNoDie')}</p>
      </div>
    </div>,
    document.body,
  );
}
