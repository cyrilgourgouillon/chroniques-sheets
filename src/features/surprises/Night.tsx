import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { setNight, useMagic } from './magic';

/** Nobody stays in the dark for lack of the right word. */
const DAWN_MS = 90_000;

/** The page goes dark, but for a halo that follows the hand. The search stays lit: it knows the way out. */
export default function Night() {
  const { isDark } = useMagic();
  const veil = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isDark) return undefined;
    const follow = ({ clientX, clientY }: PointerEvent) => {
      veil.current?.style.setProperty('--x', `${clientX}px`);
      veil.current?.style.setProperty('--y', `${clientY}px`);
    };
    const leave = ({ key }: KeyboardEvent) => { if (key === 'Escape') setNight(false); };
    window.addEventListener('pointermove', follow, { passive: true });
    window.addEventListener('pointerdown', follow, { passive: true });
    window.addEventListener('keydown', leave);
    const dawn = window.setTimeout(() => setNight(false), DAWN_MS);
    return () => {
      window.removeEventListener('pointermove', follow);
      window.removeEventListener('pointerdown', follow);
      window.removeEventListener('keydown', leave);
      window.clearTimeout(dawn);
    };
  }, [isDark]);
  return isDark ? createPortal(<div ref={veil} className="night-veil" aria-hidden="true" />, document.body) : null;
}
