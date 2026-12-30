import { balanced, wrap } from '@chroniques/common';
import { drawPixels } from '@chroniques/common/pixels';
import { photoOf, type CatLook, type PlaceName } from '@/features/appearance';
import {
  DISPLAY, drawSignature, paintCard, PALE, TEXT, type Context,
} from '@/features/session/cardParts';
import { getLanguage, t } from '@/shared/i18n';
import { nameOf } from '@/shared/sheet/companions';
import type { SheetData } from '@/shared/sheet/types';

/** The scene is 200 pixels wide: six of the screen for each leaves the same margin all around. */
const PIXEL = 6;
const MARGIN = 48;
const SCENE = { width: 200 * PIXEL, height: 96 * PIXEL };
export const PHOTO = { width: SCENE.width + 2 * MARGIN, height: SCENE.height + MARGIN + 246 };
/** Between the scene and the last line. */
const NAMES = { middle: MARGIN + SCENE.height + 82, width: SCENE.width - 40 };
/** A large party is written smaller, rather than on more lines. */
const WRITINGS: readonly (readonly [size: number, lines: number])[] = [[60, 1], [52, 1], [46, 1], [44, 2], [38, 2], [33, 2], [28, 3], [23, 3]];

function drawNames(context: Context, names: string) {
  const write = (size: number) => {
    context.font = `400 ${size}px ${DISPLAY}`;
    return wrap(context, names, NAMES.width);
  };
  const [size, most] = WRITINGS.find(([own, lines]) => write(own).length <= lines) ?? WRITINGS[WRITINGS.length - 1];
  const lines = balanced(context, write(size).slice(0, most));
  const height = size * 1.16;
  lines.forEach((line, index) => context.fillText(line, PHOTO.width / 2, NAMES.middle + size * 0.35 + (index - (lines.length - 1) / 2) * height));
}

export interface Sitting {
  /** The character first, then the friends. */
  people: readonly SheetData[];
  place: PlaceName;
  cat: CatLook | null;
  /** The day it was taken: today, unless it is an old one. */
  date?: Date;
}

function drawSitting(context: Context, {
  people, place, cat, date = new Date(),
}: Sitting) {
  context.save();
  context.beginPath();
  context.roundRect(MARGIN, MARGIN, SCENE.width, SCENE.height, 14);
  context.clip();
  drawPixels(context, photoOf(people, place, cat), MARGIN, MARGIN, PIXEL);
  context.restore();

  const language = getLanguage();
  const names = new Intl.ListFormat(language, { type: 'conjunction' }).format(people.map((one) => nameOf(one) || t('unnamed')));
  // The ground is not dark everywhere.
  Object.assign(context, {
    textAlign: 'center', fillStyle: '#ffffff', shadowColor: 'rgba(8, 4, 12, .85)', shadowBlur: 14,
  });
  drawNames(context, names);
  context.textAlign = 'left';
  context.fillStyle = PALE;
  context.font = `400 28px ${TEXT}`;
  context.fillText(date.toLocaleDateString(language, { day: 'numeric', month: 'long', year: 'numeric' }), MARGIN + 14, PHOTO.height - 62);
  drawSignature(context, PHOTO, PHOTO.width - MARGIN - 14);
}

/** Everybody on one picture, with their names and the day, made to be sent to the table. */
export const drawPhoto = (canvas: HTMLCanvasElement, sitting: Sitting) => paintCard(canvas, PHOTO, sitting.people[0], (context) => drawSitting(context, sitting));
