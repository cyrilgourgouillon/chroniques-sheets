import { useLayoutEffect, useRef } from 'react';
import type { PixelGrid } from '@chroniques/common/pixels';
import { showPixels } from '@chroniques/common/pixels';

/** One picture that does not move. Its styles give it its size. */
export default function PixelPicture({ picture, label, className = '' }: { picture: PixelGrid; label?: string; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const paint = () => { if (canvas.current) showPixels(canvas.current, picture); };
    paint();
    window.addEventListener('resize', paint);
    return () => window.removeEventListener('resize', paint);
  }, [picture]);
  return (
    <i
      className={`pixel-picture ${className}`.trim()}
      style={{ aspectRatio: `${picture.width} / ${picture.height}` }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <canvas ref={canvas} />
    </i>
  );
}
