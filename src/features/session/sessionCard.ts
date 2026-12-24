import { drawAvatar } from '@/features/appearance';
import { characterLevel } from '@/features/character/model';
import { paintResin } from '@/features/character/model/resin';
import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';
import { t } from '@/shared/i18n';
import {
  HEXAGON, LIT_FACETS, LOGO_COLORS, STAR, STAR_SCALE,
} from '@/shared/ui/common/logoShapes';
import {
  countedLines, headlines, sessionDate, sessionHonor, sessionLength, type SessionStats,
} from './model';

export const CARD = { width: 1080, height: 1350 };
const MARGIN = 76;
const AVATAR_PIXEL = 8;
const GOLD = '#f3cf78';
const PALE = 'rgba(255, 255, 255, .78)';
const DISPLAY = 'Marcellus, Georgia, serif';
const TEXT = "'DM Sans', 'Segoe UI', sans-serif";

type Context = CanvasRenderingContext2D;

/** The words of a text, on as many lines as the width asks for. */
function wrap(context: Context, text: string, width: number) {
  return text.split(/\s+/).reduce<string[]>((lines, word) => {
    const last = lines.at(-1);
    const longer = last === undefined ? word : `${last} ${word}`;
    if (last !== undefined && context.measureText(longer).width > width) return [...lines, word];
    return [...lines.slice(0, -1), longer];
  }, []);
}

/** Two lines of nearly the same length read better than a word left alone. */
function balanced(context: Context, lines: string[]) {
  if (lines.length !== 2) return lines;
  const words = lines.join(' ').split(' ');
  const widest = (parts: string[]) => Math.max(...parts.map((part) => context.measureText(part).width));
  return words.slice(1).map((_, index) => [words.slice(0, index + 1).join(' '), words.slice(index + 1).join(' ')])
    .reduce((best, parts) => (widest(parts) < widest(best) ? parts : best), lines);
}

/** The largest size at which the text fits in its lines. */
function fit(context: Context, text: string, {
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
function drawMoonrise(context: Context) {
  context.fillStyle = '#030304';
  context.fillRect(0, 0, CARD.width, CARD.height);
  const [x, y, radius] = [CARD.width / 2, CARD.height + 1010, 1160];
  const glow = context.createRadialGradient(x, y, radius, x, y, radius + 520);
  [[0, 'rgba(255, 255, 255, .95)'], [0.02, 'rgba(226, 234, 255, .5)'], [0.16, 'rgba(190, 206, 255, .2)'], [0.5, 'rgba(150, 170, 230, .06)'], [1, 'rgba(150, 170, 230, 0)']]
    .forEach(([stop, color]) => glow.addColorStop(stop as number, color as string));
  context.fillStyle = glow;
  context.beginPath();
  context.arc(x, y, radius + 520, 0, Math.PI * 2);
  context.arc(x, y, radius, 0, Math.PI * 2, true);
  context.fill();
}

function drawFrame(context: Context, color: string) {
  context.strokeStyle = color;
  context.lineWidth = 3;
  context.beginPath();
  context.roundRect(28, 28, CARD.width - 56, CARD.height - 56, 30);
  context.stroke();
}

function drawBackground(context: Context) {
  const resin = document.createElement('canvas');
  paintResin(resin, document.body, { width: 270, height: 338 });
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(resin, 0, 0, CARD.width, CARD.height);
  const veil = context.createLinearGradient(0, 0, 0, CARD.height);
  veil.addColorStop(0, 'rgba(12, 6, 16, .3)');
  veil.addColorStop(0.45, 'rgba(12, 6, 16, .5)');
  veil.addColorStop(1, 'rgba(12, 6, 16, .8)');
  context.fillStyle = veil;
  context.fillRect(0, 0, CARD.width, CARD.height);
  drawFrame(context, 'rgba(243, 207, 120, .55)');
}

function drawPortrait(context: Context, data: SheetData, left: number, top: number) {
  const picture = drawAvatar(data);
  picture.pixels.forEach((pixel, index) => {
    if (!pixel) return;
    context.fillStyle = `rgb(${pixel.join(' ')})`;
    context.fillRect(left + (index % picture.width) * AVATAR_PIXEL, top + Math.floor(index / picture.width) * AVATAR_PIXEL, AVATAR_PIXEL, AVATAR_PIXEL);
  });
  return { width: picture.width * AVATAR_PIXEL, height: picture.height * AVATAR_PIXEL };
}

/** The outline of a d20 seen from a face, with its facets. */
function drawDie(context: Context, x: number, y: number, radius: number, [light, dark]: readonly [string, string]) {
  const corner = (index: number, reach = radius) => [x + reach * Math.sin((index * Math.PI) / 3), y - reach * Math.cos((index * Math.PI) / 3)] as const;
  const trace = (points: readonly (readonly [number, number])[]) => {
    context.beginPath();
    points.forEach(([left, top], index) => (index ? context.lineTo(left, top) : context.moveTo(left, top)));
    context.closePath();
  };
  const outline = [0, 1, 2, 3, 4, 5].map((index) => corner(index));
  const face = [0, 2, 4].map((index) => corner(index, radius * 0.72));
  const body = context.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
  body.addColorStop(0, light);
  body.addColorStop(1, dark);
  trace(outline);
  context.fillStyle = body;
  context.fill();
  context.strokeStyle = 'rgba(255, 255, 255, .34)';
  context.lineWidth = 2.5;
  context.lineJoin = 'round';
  context.stroke();
  trace(face);
  context.fillStyle = 'rgba(255, 255, 255, .1)';
  context.fill();
  context.stroke();
  outline.forEach(([left, top], index) => {
    const near = index % 2 ? [face[(index - 1) / 2], face[((index + 1) / 2) % 3]] : [face[index / 2]];
    near.forEach(([toX, toY]) => {
      context.beginPath();
      context.moveTo(left, top);
      context.lineTo(toX, toY);
      context.stroke();
    });
  });
}

/** The app signs at the foot of the card, its logo beside its name. */
function drawSignature(context: Context) {
  const size = 46;
  context.font = `400 30px ${DISPLAY}`;
  const left = (CARD.width - size - 14 - context.measureText(t('chronicles')).width) / 2;
  context.fillStyle = 'rgba(255, 255, 255, .6)';
  context.fillText(t('chronicles'), left + size + 14, CARD.height - 62);

  context.save();
  context.translate(left, CARD.height - 72 - size / 2);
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

const DICE = {
  triumph: ['#ffe08a', '#b8741a'], failure: ['#7d8294', '#2b2d3a'], hit: ['#f0785a', '#8c1d33'],
} as const;

function drawHeadlines(context: Context, stats: SessionStats, top: number) {
  const width = (CARD.width - 2 * MARGIN) / 3;
  context.textAlign = 'center';
  headlines(stats).forEach(({
    kind, value, label, detail,
  }, index) => {
    const x = MARGIN + width * (index + 0.5);
    drawDie(context, x, top + 96, 96, DICE[kind]);
    context.shadowColor = 'rgba(20, 5, 15, .7)';
    context.shadowBlur = 14;
    context.fillStyle = '#ffffff';
    context.font = `700 ${value.length > 2 ? 66 : 80}px ${TEXT}`;
    context.textBaseline = 'middle';
    context.fillText(value, x, top + 101);
    context.shadowBlur = 0;
    context.textBaseline = 'alphabetic';
    context.font = `600 31px ${TEXT}`;
    context.fillText(label, x, top + 240);
    if (!detail) return;
    context.fillStyle = PALE;
    context.font = `400 27px ${TEXT}`;
    context.fillText(wrap(context, detail, width - 12)[0], x, top + 277);
  });
  context.textAlign = 'left';
}

function drawLines(context: Context, stats: SessionStats, top: number) {
  const width = (CARD.width - 2 * MARGIN) / 2;
  countedLines(stats).forEach(({ value, label }, index) => {
    const x = MARGIN + (index % 2) * (width + 12);
    const y = top + Math.floor(index / 2) * 82;
    context.fillStyle = 'rgba(255, 255, 255, .08)';
    context.beginPath();
    context.roundRect(x, y, width - 12, 68, 16);
    context.fill();
    context.fillStyle = '#ffffff';
    context.font = `700 40px ${TEXT}`;
    context.fillText(value, x + 22, y + 48);
    const after = x + 22 + context.measureText(value).width + 14;
    context.fillStyle = PALE;
    context.font = `400 28px ${TEXT}`;
    context.fillText(label, after, y + 46);
  });
}

/** The session on a card, made to be sent to the table. */
export async function drawSessionCard(canvas: HTMLCanvasElement, stats: SessionStats, data: SheetData) {
  // Text drawn before its font is there would keep the one of the system.
  await Promise.all([`400 80px ${DISPLAY}`, `400 30px ${TEXT}`, `600 30px ${TEXT}`, `700 30px ${TEXT}`].map((font) => document.fonts.load(font)));
  const context = canvas.getContext('2d');
  if (!context) return;
  Object.assign(canvas, CARD);
  if (data.theme === 'eclipse') {
    drawMoonrise(context);
    drawFrame(context, 'rgba(236, 241, 255, .6)');
  } else drawBackground(context);

  context.fillStyle = PALE;
  context.font = `600 30px ${TEXT}`;
  context.fillText(sessionDate(stats), MARGIN, 108);
  context.textAlign = 'right';
  context.fillText(sessionLength(stats), CARD.width - MARGIN, 108);
  context.textAlign = 'left';

  const top = 150;
  const portrait = drawPortrait(context, data, MARGIN, top);
  const left = MARGIN + portrait.width + 48;
  const width = CARD.width - MARGIN - left;
  const name = fit(context, fieldText(data.nom_personnage).trim() || t('unnamed'), {
    family: DISPLAY, sizes: [84, 72, 62, 52, 44], width, most: 2,
  });
  context.fillStyle = '#ffffff';
  name.lines.forEach((line, index) => context.fillText(line, left, top + name.size * 0.86 + index * name.size * 1.04));
  const className = fieldText(data.classe).trim();
  const level = characterLevel(data);
  const trade = className ? t('classAndLevel', { className, level }) : t('levelNumber', { level });
  context.fillStyle = PALE;
  context.font = `400 31px ${TEXT}`;
  context.fillText(wrap(context, trade, width)[0] ?? '', left, top + name.size * 0.86 + (name.lines.length - 1) * name.size * 1.04 + 52);

  const { title, reason } = sessionHonor(stats, data);
  const honor = fit(context, title, {
    family: DISPLAY, sizes: [66, 58, 50, 42], width, most: 2,
  });
  const bottom = top + portrait.height;
  const reasonTop = bottom - 10;
  const honorTop = reasonTop - 52 - (honor.lines.length - 1) * honor.size * 1.06;
  context.fillStyle = GOLD;
  context.fillRect(left, honorTop - honor.size - 14, 74, 4);
  context.font = `400 ${honor.size}px ${DISPLAY}`;
  honor.lines.forEach((line, index) => context.fillText(line, left, honorTop + index * honor.size * 1.06));
  context.fillStyle = '#ffffff';
  context.font = `400 30px ${TEXT}`;
  context.fillText(wrap(context, reason, width)[0], left, reasonTop);

  drawHeadlines(context, stats, bottom + 56);
  drawLines(context, stats, bottom + 376);

  drawSignature(context);
}
