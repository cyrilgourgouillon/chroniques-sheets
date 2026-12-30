import {
  useEffect, useLayoutEffect, useMemo, useRef,
} from 'react';
import { showPixels, type PixelGrid } from '@chroniques/common/pixels';
import { appearanceOf, type Fields } from '../appearance';
import { PORTRAIT_FIELDS } from '../format';
import { AT_REST, drawPortrait, type Pose } from '../pixels/portrait';
import { drawToken, type TokenOptions } from '../pixels/token';
import { inState, type State } from '../state';
import { whenIdle } from './whenIdle';

export type Kind = 'portrait' | 'bust' | 'token';
export interface PictureOptions {
  kind?: Kind;
  state?: State;
  token?: TokenOptions;
  pose?: Pose;
}

export function drawPerson(fields: Fields, {
  kind = 'portrait', state = 'well', token, pose = AT_REST,
}: PictureOptions = {}): PixelGrid {
  const look = inState(appearanceOf(fields), state);
  return kind === 'token' ? drawToken(look, token) : drawPortrait(look, { bust: kind === 'bust', pose });
}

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
