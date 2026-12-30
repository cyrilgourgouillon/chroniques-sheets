import type { PixelGrid } from '@chroniques/common/pixels';
import { appearanceOf, type Fields } from './appearance';
import { AT_REST, drawPortrait, type Pose } from './pixels/portrait';
import { drawToken, type TokenOptions } from './pixels/token';
import { inState, type State } from './state';

export type Kind = 'portrait' | 'bust' | 'token';
export interface PictureOptions {
  kind?: Kind;
  state?: State;
  token?: TokenOptions;
  pose?: Pose;
}

/** Somebody in pixels, as their fields describe them. */
export function drawPerson(fields: Fields, {
  kind = 'portrait', state = 'well', token, pose = AT_REST,
}: PictureOptions = {}): PixelGrid {
  const look = inState(appearanceOf(fields), state);
  return kind === 'token' ? drawToken(look, token) : drawPortrait(look, { bust: kind === 'bust', pose });
}
