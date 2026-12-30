import { balanced, fit, wrap } from '@chroniques/common';
import {
  drawPixels, mix, PixelGrid, rgb, type Rgb,
} from '@chroniques/common/pixels';
import { drawPerson, SPRITE, type Language } from '@chroniques/portrait';
import { calledBy, type PosterChoice, type Somebody } from './people';
import { translateIn } from './words';

export const POSTER = { width: 1080, height: 1440 };
const MARGIN = 118;
const DISPLAY = 'Marcellus, Georgia, serif';
const TEXT = "'DM Sans', 'Segoe UI', sans-serif";
const INK = '#38200f';
const PALE_INK = '#6b4526';

/** Everything that is written on it. The words follow who they are. */
export function posterWords(one: Somebody, { cause, reason, reward }: PosterChoice, language: Language) {
  const t = translateIn(language);
  const isFeminine = one.fields.avatar_gender === 'female';
  const e = isFeminine ? 'e' : '';
  const name = calledBy(one);
  const titles = {
    any: t(`Recherché${e}`, 'Wanted'), alive: t(`Recherché${e}`, 'Wanted'), missing: t(`Disparu${e}`, 'Missing'),
  };
  const notes = {
    any: t(isFeminine ? 'Morte ou vive' : 'Mort ou vif', 'Dead or alive'), alive: t(`Vivant${e}, et pas autrement`, 'Alive, and no other way'), missing: t(`L’avez-vous vu${e} ?`, 'Have you seen this person?'),
  };
  return {
    title: titles[cause],
    note: notes[cause],
    name,
    who: [one.fields.classe, one.fields.espece].filter((words) => words && words !== name).join(', '),
    reason: reason.trim(),
    reward: reward.trim(),
    rewardLabel: t('Récompense', 'Reward'),
  };
}

/** Old paper, in pixels as large as those of the portrait. The same sheet each time: only who is on it changes. */
const PIXEL = 9;
const PAPER = { width: POSTER.width / PIXEL, height: POSTER.height / PIXEL };
const speck = (x: number, y: number) => {
  const wave = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return wave - Math.floor(wave);
};
/** How far the edge was torn there. It goes up and down by little steps. */
const torn = (along: number, side: number) => 1.6 + Math.sin(along * 0.31 + side * 2) + Math.sin(along * 0.097 + side * 5) * 0.9 + speck(Math.floor(along / 2), side) * 1.2;

export function drawPaper() {
  const { width, height } = PAPER;
  const paper = new PixelGrid(width, height);
  const [light, dark, burnt] = [rgb('#e8cd96'), rgb('#cda566'), rgb('#7d5228')];
  paper.fill(0, 0, width, height, (x, y) => {
    const inside = Math.min(x - torn(y, 1), width - 1 - x - torn(y, 2), y - torn(x, 3), height - 1 - y - torn(x, 4));
    if (inside < 0) return null;
    if (inside < 1) return burnt;
    const edge = Math.max(0, 1 - inside / 16);
    const stain = Math.max(0, 1 - Math.hypot(x - width * 0.83, (y - height * 0.74) * 1.1) / 17) * 0.35;
    // The folds of a sheet that travelled in a pocket.
    const fold = Math.abs(y - Math.round(height / 2)) < 1 || Math.abs(x - Math.round(width / 2)) < 1 ? 0.14 : 0;
    return mix(light, dark, Math.min(1, edge * 0.8 + stain + fold + (speck(x, y) - 0.5) * 0.16));
  });
  // One nail, and it holds.
  const middle = Math.round(width / 2);
  paper.dots('#4a2f18', [middle, 9], [middle + 1, 9], [middle + 2, 8]);
  paper.dots('#3f4148', [middle - 1, 6], [middle, 6], [middle + 1, 6], [middle - 1, 7], [middle, 7], [middle + 1, 7], [middle - 1, 8], [middle, 8], [middle + 1, 8]);
  paper.dots('#b9bdc8', [middle - 1, 6], [middle, 6]);
  return paper;
}

const [SHADOW, SHEEN] = [rgb('#2c1809'), rgb('#f0d9a4')];
/** A drawing in brown ink, with what is left of its colours. */
const aged = (pixel: Rgb): Rgb => mix(pixel, mix(SHADOW, SHEEN, (pixel[0] * 0.3 + pixel[1] * 0.59 + pixel[2] * 0.11) / 255), 0.78);

type Context = CanvasRenderingContext2D;

function drawRule(context: Context, y: number) {
  context.fillStyle = INK;
  context.fillRect(MARGIN, y, POSTER.width - 2 * MARGIN, 5);
  context.fillRect(MARGIN, y + 10, POSTER.width - 2 * MARGIN, 2);
}

function paint(context: Context, one: Somebody, choice: PosterChoice, language: Language) {
  const {
    title, note, name, who, reason, reward, rewardLabel,
  } = posterWords(one, choice, language);
  const middle = POSTER.width / 2;
  const width = POSTER.width - 2 * MARGIN;
  drawPixels(context, drawPaper(), 0, 0, PIXEL);
  Object.assign(context, { fillStyle: INK, textAlign: 'center' });
  const large = fit(context, title, {
    family: DISPLAY, sizes: [176, 160, 144, 128], width, most: 1,
  });
  context.fillText(large.lines[0], middle, 246);
  context.font = `600 42px ${TEXT}`;
  context.fillText(note, middle, 312);
  drawRule(context, 344);

  // What the words leave to the portrait: a long reason makes it smaller.
  context.font = `400 38px ${TEXT}`;
  const told = reason ? balanced(context, wrap(context, reason, width).slice(0, 3)) : [];
  const foot = reward ? 1196 : 1322;
  const reasonTop = foot - told.length * 50;
  const nameLine = reasonTop - (who ? 92 : 44);
  const scale = Math.min(12, Math.floor((nameLine - 88 - 392) / SPRITE.height));
  const portrait = drawPerson(one.fields, { state: 'well' }).map(aged);
  const [left, top] = [Math.round(middle - (portrait.width * scale) / 2), 388];
  context.fillStyle = INK;
  context.fillRect(left - 8, top - 8, portrait.width * scale + 16, portrait.height * scale + 16);
  drawPixels(context, portrait, left, top, scale);

  context.fillStyle = INK;
  const called = fit(context, name, {
    family: DISPLAY, sizes: [82, 72, 62, 52, 44], width, most: 1,
  });
  context.fillText(called.lines[0], middle, nameLine);
  context.fillStyle = PALE_INK;
  context.font = `400 34px ${TEXT}`;
  if (who) context.fillText(who, middle, nameLine + 48);
  context.fillStyle = INK;
  context.font = `400 38px ${TEXT}`;
  told.forEach((line, index) => context.fillText(line, middle, reasonTop + 34 + index * 50));
  if (!reward) return;
  drawRule(context, 1222);
  context.fillStyle = PALE_INK;
  context.font = `600 32px ${TEXT}`;
  context.fillText(rewardLabel, middle, 1276);
  context.fillStyle = INK;
  const price = fit(context, reward, {
    family: DISPLAY, sizes: [70, 60, 50, 42, 36], width, most: 1,
  });
  context.fillText(price.lines[0], middle, 1346);
}

/** The poster, once its fonts are there: a text drawn before would keep that of the system. */
export async function drawPoster(canvas: HTMLCanvasElement, one: Somebody, choice: PosterChoice, language: Language) {
  await Promise.all([`400 80px ${DISPLAY}`, `400 30px ${TEXT}`, `600 30px ${TEXT}`].map((font) => document.fonts.load(font)));
  // Also wipes the last one.
  Object.assign(canvas, POSTER);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('no canvas');
  paint(context, one, choice, language);
}
