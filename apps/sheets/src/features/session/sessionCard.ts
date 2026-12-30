import { fit, wrap } from '@chroniques/common';
import { drawPixels } from '@chroniques/common/pixels';
import { drawAvatar } from '@/features/appearance';
import { characterLevel } from '@/features/character/model';
import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';
import { t } from '@/shared/i18n';
import {
  DISPLAY, drawSignature, GOLD, paintCard, PALE, TEXT, type Context,
} from './cardParts';
import {
  countedLines, headlines, sessionDate, sessionHonor, sessionLength, type SessionStats,
} from './model';

export const CARD = { width: 1080, height: 1350 };
const MARGIN = 76;
const AVATAR_PIXEL = 8;
function drawPortrait(context: Context, data: SheetData, left: number, top: number) {
  const picture = drawAvatar(data);
  drawPixels(context, picture, left, top, AVATAR_PIXEL);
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

function drawSession(context: Context, stats: SessionStats, data: SheetData) {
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

  drawSignature(context, CARD);
}

/** The session on a card, made to be sent to the table. */
export const drawSessionCard = (canvas: HTMLCanvasElement, stats: SessionStats, data: SheetData) => paintCard(canvas, CARD, data, (context) => drawSession(context, stats, data));
