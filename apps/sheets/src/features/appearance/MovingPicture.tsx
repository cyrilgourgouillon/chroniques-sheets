import { useEffect, useRef } from 'react';
import { prefersStillness } from '@chroniques/common';
import type { PixelGrid } from '@chroniques/common/pixels';
import { PACE_MS, showPixels } from '@chroniques/common/pixels';

interface MovingPictureProps {
  className: string;
  /** What it shows, for those who cannot see it. */
  label: string;
  /** The picture at a moment of the scene. The same function keeps the scene going, another one redraws it. */
  draw: (tick: number) => PixelGrid;
  /** The moment shown to who asked for fewer animations. */
  stillAt: number;
  /** The last moment, for a scene that comes to an end. */
  endsAt?: number;
}

/** A small scene in pixel art, that lives for as long as it is on the page. */
export default function MovingPicture({
  className, label, draw, stillAt, endsAt = Infinity,
}: MovingPictureProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const tick = useRef(0);

  useEffect(() => {
    const paint = () => { if (canvas.current) showPixels(canvas.current, draw(tick.current)); };
    const isStill = prefersStillness();
    if (isStill) tick.current = stillAt;
    paint();
    window.addEventListener('resize', paint);
    const timer = isStill ? 0 : window.setInterval(() => {
      if (tick.current >= endsAt) return;
      tick.current += 1;
      paint();
    }, PACE_MS);
    return () => {
      window.removeEventListener('resize', paint);
      window.clearInterval(timer);
    };
  }, [draw, stillAt, endsAt]);

  return <span className={className} role="img" aria-label={label}><canvas ref={canvas} /></span>;
}
