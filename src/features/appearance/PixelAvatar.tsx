import { useLayoutEffect, useMemo, useRef } from 'react';
import { t } from '@/shared/i18n';
import type { SheetData } from '@/shared/sheet/types';
import { avatarRaceName, readLook } from './avatarLook';
import type { PixelGrid } from './pixels/PixelGrid';
import { AT_REST, drawPortrait, type Pose } from './pixels/portrait';

/**
 * Each pixel of the picture becomes a square of the same whole number of pixels of the screen. When the
 * size does not divide evenly, as with a zoom of 125 %, the picture is a little larger and the browser reduces it.
 */
function show(canvas: HTMLCanvasElement, picture: PixelGrid) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const shown = Number.parseFloat(getComputedStyle(canvas.parentElement ?? canvas).width) || picture.width;
  const size = Math.max(1, Math.ceil((shown * window.devicePixelRatio) / picture.width - 0.01));
  Object.assign(canvas, { width: picture.width * size, height: picture.height * size });
  picture.pixels.forEach((pixel, index) => {
    if (!pixel) return;
    context.fillStyle = `rgb(${pixel.join(' ')})`;
    context.fillRect((index % picture.width) * size, Math.floor(index / picture.width) * size, size, size);
  });
}

/** The character in pixel art, as the sheet describes them. Its styles give it its size. */
export default function PixelAvatar({ data, bust = false, pose = AT_REST }: {
  data: SheetData;
  /** Only the face, where the whole character would be too small to be recognized. */
  bust?: boolean;
  pose?: Pose;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const picture = useMemo(() => drawPortrait(readLook(data), { bust, pose }), [data, bust, pose]);

  useLayoutEffect(() => {
    const paint = () => { if (canvas.current) show(canvas.current, picture); };
    paint();
    // Also sent when the zoom of the page changes.
    window.addEventListener('resize', paint);
    return () => window.removeEventListener('resize', paint);
  }, [picture]);

  return (
    <span className="pixel-avatar" data-bust={bust || undefined} role="img" aria-label={t('avatarDescription', { race: t(avatarRaceName(data)) })}>
      <canvas ref={canvas} />
    </span>
  );
}
