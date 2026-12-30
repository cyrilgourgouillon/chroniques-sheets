import {
  useEffect, useLayoutEffect, useMemo, useRef,
} from 'react';
import { showPixels, type PixelGrid } from '@chroniques/common/pixels';
import type { Fields } from '../appearance';
import { PORTRAIT_FIELDS } from '../format';
import { drawPerson, type PictureOptions } from '../person';
import { AT_REST } from '../pixels/portrait';
import { whenIdle } from './whenIdle';

interface PictureProps extends PictureOptions {
  fields: Fields;
  /** One of many: it waits for its turn, and never keeps a finger waiting. */
  isSmall?: boolean;
  /** Without one, the words beside it say enough. */
  label?: string;
}

/** Somebody in pixels, as their fields describe them. Its styles give it its width. */
export function Picture({
  fields, kind = 'portrait', state = 'well', token, pose = AT_REST, isSmall = false, label,
}: PictureProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = useRef<PixelGrid | null>(null);
  // What shows of them: a name typed letter by letter does not draw them again.
  const key = JSON.stringify([PORTRAIT_FIELDS.filter((field) => field !== 'nom_personnage').map((field) => fields[field] ?? null), kind, state, token]);
  const draw = useMemo(
    () => () => {
      shown.current = drawPerson(fields, {
        kind, state, token, pose,
      });
      if (canvas.current) showPixels(canvas.current, shown.current);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key stands for all of them but the pose
    [key, pose],
  );
  useLayoutEffect(() => { if (!isSmall) draw(); }, [draw, isSmall]);
  useEffect(() => (isSmall ? whenIdle(draw) : undefined), [draw, isSmall]);
  useEffect(() => {
    const frame = canvas.current?.parentElement;
    if (!frame || typeof ResizeObserver === 'undefined') return undefined;
    const watcher = new ResizeObserver(() => { if (canvas.current && shown.current) showPixels(canvas.current, shown.current); });
    watcher.observe(frame);
    return () => watcher.disconnect();
  }, []);
  return (
    <span className="person-picture" data-kind={kind} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <canvas ref={canvas} />
    </span>
  );
}
