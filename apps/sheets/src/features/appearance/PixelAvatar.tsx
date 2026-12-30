import { useLayoutEffect, useMemo, useRef } from 'react';
import { t, useLanguage } from '@/shared/i18n';
import { usePreferences } from '@/shared/preferences';
import type { SheetData } from '@/shared/sheet/types';
import {
  AT_REST, drawPortrait, nameIn, raceOf, type Pose,
} from '@chroniques/portrait';
import { showPixels } from '@chroniques/common/pixels';
import { readLook } from './avatarLook';
import { drawNap } from './pixels/camp';
import type { CatLook } from './pixels/cat';

/** The portrait on its own, to be painted elsewhere. */
export const drawAvatar = (data: SheetData) => drawPortrait(readLook(data));

/** The character in pixel art, as the sheet describes them. Its styles give it its size. */
export default function PixelAvatar({
  data, bust = false, pose = AT_REST, cat = null,
}: {
  data: SheetData;
  /** Only the face, where the whole character would be too small to be recognized. */
  bust?: boolean;
  pose?: Pose;
  /** A cat sleeps on the blanket. */
  cat?: CatLook | null;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const language = useLanguage();
  // The plain sheet leaves some of it out.
  usePreferences();
  const read = readLook(data);
  const key = JSON.stringify(read);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- what they look like, not when it was read: most changes of the sheet do not show
  const look = useMemo(() => read, [key]);
  const picture = useMemo(() => (pose.nap === undefined ? drawPortrait(look, { bust, pose }) : drawNap(look, pose.nap, cat)), [look, bust, pose, cat]);

  useLayoutEffect(() => {
    const paint = () => { if (canvas.current) showPixels(canvas.current, picture); };
    paint();
    // Also sent when the zoom of the page changes.
    window.addEventListener('resize', paint);
    return () => window.removeEventListener('resize', paint);
  }, [picture]);

  return (
    <span className="pixel-avatar" data-bust={bust || undefined} role="img" aria-label={t('avatarDescription', { race: nameIn(language, raceOf(data)) })}>
      <canvas ref={canvas} />
    </span>
  );
}
