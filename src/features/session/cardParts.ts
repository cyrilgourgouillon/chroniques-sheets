import type { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { paintResin } from '@/features/character/model/resin';
import { t } from '@/shared/i18n';
import type { SheetData } from '@/shared/sheet/types';
import {
  HEXAGON, LIT_FACETS, LOGO_COLORS, STAR, STAR_SCALE,
} from '@/shared/ui/common/logoShapes';

/** What every card made to be sent to the table has in common: its ground, its words and its signature. */
export interface CardSize { width: number; height: number }

export const GOLD = '#f3cf78';
export const PALE = 'rgba(255, 255, 255, .78)';
export const DISPLAY = 'Marcellus, Georgia, serif';
export const TEXT = "'DM Sans', 'Segoe UI', sans-serif";

export type Context = CanvasRenderingContext2D;

/** The words of a text, on as many lines as the width asks for. */
export function wrap(context: Context, text: string, width: number) {
  return text.split(/\s+/).reduce<string[]>((lines, word) => {
    const last = lines.at(-1);
    const longer = last === undefined ? word : `${last} ${word}`;
    if (last !== undefined && context.measureText(longer).width > width) return [...lines, word];
    return [...lines.slice(0, -1), longer];
  }, []);
}

/** Two lines of nearly the same length read better than a word left alone. */
export function balanced(context: Context, lines: string[]) {
  if (lines.length !== 2) return lines;
  const words = lines.join(' ').split(' ');
  const widest = (parts: string[]) => Math.max(...parts.map((part) => context.measureText(part).width));
  return words.slice(1).map((_, index) => [words.slice(0, index + 1).join(' '), words.slice(index + 1).join(' ')])
    .reduce((best, parts) => (widest(parts) < widest(best) ? parts : best), lines);
}

/** The largest size at which the text fits in its lines. */
export function fit(context: Context, text: string, {
  family, sizes, width, most,
}: { family: string; sizes: readonly number[]; width: number; most: number }) {
  for (const size of sizes) {
    context.font = `400 ${size}px ${family}`;
    const lines = wrap(context, text, width);
    if (size === sizes[sizes.length - 1] || (lines.length <= most && lines.every((line) => context.measureText(line).width <= width))) return { size, lines: balanced(context, lines.slice(0, most)) };
  }
  return { size: sizes[0], lines: [text] };
}

/** The page of the Eclipse theme: the edge of the moon, and the light that goes past it. */
function drawMoonrise(context: Context, { width, height }: CardSize) {
  context.fillStyle = '#030304';
  context.fillRect(0, 0, width, height);
  const [x, y, radius] = [width / 2, height + 1010, 1160];
  const glow = context.createRadialGradient(x, y, radius, x, y, radius + 520);
  [[0, 'rgba(255, 255, 255, .95)'], [0.02, 'rgba(226, 234, 255, .5)'], [0.16, 'rgba(190, 206, 255, .2)'], [0.5, 'rgba(150, 170, 230, .06)'], [1, 'rgba(150, 170, 230, 0)']]
    .forEach(([stop, color]) => glow.addColorStop(stop as number, color as string));
  context.fillStyle = glow;
  context.beginPath();
  context.arc(x, y, radius + 520, 0, Math.PI * 2);
  context.arc(x, y, radius, 0, Math.PI * 2, true);
  context.fill();
}

function drawFrame(context: Context, { width, height }: CardSize, color: string) {
  context.strokeStyle = color;
  context.lineWidth = 3;
  context.beginPath();
  context.roundRect(28, 28, width - 56, height - 56, 30);
  context.stroke();
}

function drawBackground(context: Context, { width, height }: CardSize) {
  const resin = document.createElement('canvas');
  paintResin(resin, document.body, { width: Math.round(width / 4), height: Math.round(height / 4) });
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(resin, 0, 0, width, height);
  const veil = context.createLinearGradient(0, 0, 0, height);
  veil.addColorStop(0, 'rgba(12, 6, 16, .3)');
  veil.addColorStop(0.45, 'rgba(12, 6, 16, .5)');
  veil.addColorStop(1, 'rgba(12, 6, 16, .8)');
  context.fillStyle = veil;
  context.fillRect(0, 0, width, height);
}

/** A picture in pixels, each of them a square of `size`. */
export function drawPixels(context: Context, picture: PixelGrid, left: number, top: number, size: number) {
  picture.pixels.forEach((pixel, index) => {
    if (!pixel) return;
    context.fillStyle = `rgb(${pixel.join(' ')})`;
    context.fillRect(left + (index % picture.width) * size, top + Math.floor(index / picture.width) * size, size, size);
  });
}

/** The app signs at the foot of the card, its logo beside its name: in the middle, or ending at `right`. */
export function drawSignature(context: Context, card: CardSize, right?: number) {
  const size = 46;
  context.font = `400 30px ${DISPLAY}`;
  const long = size + 14 + context.measureText(t('chronicles')).width;
  const left = right === undefined ? (card.width - long) / 2 : right - long;
  context.fillStyle = 'rgba(255, 255, 255, .6)';
  context.fillText(t('chronicles'), left + size + 14, card.height - 62);

  context.save();
  context.translate(left, card.height - 72 - size / 2);
  context.scale(size / 32, size / 32);
  const resin = context.createLinearGradient(3, 1, 29, 31);
  resin.addColorStop(0, LOGO_COLORS.from);
  resin.addColorStop(1, LOGO_COLORS.to);
  Object.assign(context, {
    fillStyle: resin, strokeStyle: resin, lineWidth: 1.6, lineJoin: 'round',
  });
  const hexagon = new Path2D(HEXAGON);
  context.fill(hexagon);
  context.stroke(hexagon);
  context.translate(16, 16);
  context.scale(STAR_SCALE, STAR_SCALE);
  context.translate(-24, -24);
  context.fillStyle = LOGO_COLORS.shade;
  context.fill(new Path2D(STAR));
  context.fillStyle = LOGO_COLORS.light;
  context.fill(new Path2D(LIT_FACETS));
  context.restore();
}

/**
 * A card in the matter of the theme, once the fonts are there: a text drawn before would keep that of the system. From
 * then on it is painted in one go. Two calls in a row on the same canvas would otherwise mix: the second one would lay
 * its picture with the shadows that the first one kept for its words.
 */
export async function paintCard(canvas: HTMLCanvasElement, card: CardSize, data: SheetData, paint: (context: Context) => void) {
  await Promise.all([`400 80px ${DISPLAY}`, `400 30px ${TEXT}`, `600 30px ${TEXT}`, `700 30px ${TEXT}`].map((font) => document.fonts.load(font)));
  const context = canvas.getContext('2d');
  if (!context) return;
  // Also gives the context its first state back.
  Object.assign(canvas, card);
  const isMoonlit = data.theme === 'eclipse';
  if (isMoonlit) drawMoonrise(context, card);
  else drawBackground(context, card);
  drawFrame(context, card, isMoonlit ? 'rgba(236, 241, 255, .6)' : 'rgba(243, 207, 120, .55)');
  paint(context);
}
