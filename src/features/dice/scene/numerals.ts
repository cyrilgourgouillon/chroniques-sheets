import {
  add, scale, unit, type Vector,
} from '../model/dieMesh';
import type { Gem, Matter } from '../model/gems';
import { HANDS, writeDigits, type HandName } from './digits';
import { PIXEL_EMBLEM, type Emblem } from './emblems';
import {
  blend, paintBoth, surfaceColor, type Paintings,
} from './paint';

/** Bold lining figures: old-style ones make a 1 look like a bar, and rise or drop on the face. */
const INLAID_FONT = '700 100px "Palatino Linotype", Palatino, "Times New Roman", serif';
/** Engraved with a fine point. */
const FINE_FONT = '400 100px "Palatino Linotype", Palatino, "Times New Roman", serif';
const BALL_FONT = '700 76px Arial, Helvetica, sans-serif';

/** A numeral on a face, placed and sized in die radii. */
export interface FaceMark {
  text: string;
  center: Vector;
  up: Vector;
  size: number;
  /** The highest side of a d20 carries the emblem of its set, and no number. */
  isEmblem?: boolean;
}

interface Numeral {
  text: string;
  gem: Gem;
  matter: Matter;
  /** The numeral lies on a pale part of a die that also has dark ones. */
  isOnPale: boolean;
  /** One square of the picture, in the units of the drawing. */
  square: number;
  /** Several numerals share the face, with no room for more around them. */
  isInCorner: boolean;
}

/** Two digits fit on every face. More of them, as on a d1000, have to be smaller. */
const crowding = (text: string) => Math.min(1, 2.2 / text.length);

/** A 6 and a 9 need a mark to be told apart. */
const needsUnderline = (text: string) => /^[69]$/.test(text);

/** What clears the pattern around a numeral. */
function rimOf({ halo, metalOnPale, ramp }: Gem, isOnPale: boolean) {
  const seeThrough = (rim: string, share: number) => `color-mix(in srgb, ${rim} ${share}%, transparent)`;
  return halo && (isOnPale || !metalOnPale) ? seeThrough(halo, 74) : seeThrough(ramp[0], 82);
}

/** From the lit side to the other, for a drawing about 80 units high. */
function inkOf(context: CanvasRenderingContext2D, shades: readonly string[]) {
  const gradient = context.createLinearGradient(-22, -40, 22, 40);
  shades.forEach((shade, index) => gradient.addColorStop(shades.length > 1 ? index / (shades.length - 1) : 0, shade));
  return gradient;
}

/** What clears the pattern around a numeral hardly lets any of it through. */
const RIM = 0.52;

/** Metal set in the matter. */
function inlay({ color, surface }: Paintings, {
  text, gem, matter, isOnPale,
}: Numeral, height: number) {
  const layers = [
    { context: color, ink: isOnPale && gem.metalOnPale ? gem.metalOnPale : gem.metal, rim: rimOf(gem, isOnPale) },
    { context: surface, ink: [surfaceColor(88 / 255, matter.inkMetalness, 1)], rim: surfaceColor(matter.roughness, matter.metalness, RIM) },
  ];
  layers.forEach(({ context, ink, rim }) => {
    context.font = matter.numerals === 'fine' ? FINE_FONT : INLAID_FONT;
    const measured = context.measureText(text);
    const zoom = Math.min((height * 1.12) / 100, (height * 1.45) / measured.width);
    context.scale(zoom, zoom);
    context.fillStyle = inkOf(context, ink);
    context.textAlign = 'center';
    context.lineJoin = 'round';
    context.lineWidth = 11 * matter.clearing;
    context.strokeStyle = rim;
    // Center what is actually drawn, whatever the figures of the font.
    const baseline = (measured.actualBoundingBoxAscent - measured.actualBoundingBoxDescent) / 2;
    context.strokeText(text, 0, baseline);
    context.fillText(text, 0, baseline);
    if (needsUnderline(text)) {
      const underline = baseline + measured.actualBoundingBoxDescent + 9;
      context.strokeRect(-19, underline, 38, 7);
      context.fillRect(-19, underline, 38, 7);
    }
  });
}

/** The grid of the emblems, and its middle. */
const EMBLEM_GRID = 48;

/** An emblem in place of the numeral, set in the matter in the same way. `size` is that of the grid. */
function drawEmblem({ color, surface }: Paintings, { gem, matter, isOnPale }: Omit<Numeral, 'text' | 'square'>, { path: strokes, pen }: Emblem, size: number, hasRim = true) {
  const path = new Path2D(strokes);
  const zoom = size / EMBLEM_GRID;
  const layers = [
    { context: color, ink: inkOf(color, isOnPale && gem.metalOnPale ? gem.metalOnPale : gem.metal), rim: rimOf(gem, isOnPale) },
    { context: surface, ink: surfaceColor(88 / 255, matter.inkMetalness, 1), rim: surfaceColor(matter.roughness, matter.metalness, RIM) },
  ];
  layers.forEach(({ context, ink, rim }) => {
    context.save();
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.scale(zoom, zoom);
    context.translate(-EMBLEM_GRID / 2, -EMBLEM_GRID / 2);
    if (hasRim && matter.clearing) {
      context.strokeStyle = rim;
      context.lineWidth = (pen ?? 0) + 5 * matter.clearing;
      context.stroke(path);
      // The pattern does not show through its eyes either.
      context.fillStyle = rim;
      if (!pen) context.fill(path);
    }
    context.fillStyle = ink;
    context.strokeStyle = ink;
    context.lineWidth = pen ?? 0;
    if (pen) context.stroke(path);
    else context.fill(path, 'evenodd');
    context.restore();
  });
}

const paintDisc = (paintings: Paintings, { gem, matter }: Numeral) => paintBoth(paintings, { color: gem.halo ?? '#ffffff', roughness: matter.roughness, metalness: 0 }, (context) => {
  context.arc(0, 0, 57, 0, 7);
  context.fill();
});

/** Black on a white disc, like the balls of a pool table. */
function onDisc(paintings: Paintings, numeral: Numeral) {
  const { text, gem, matter: { roughness } } = numeral;
  paintDisc(paintings, numeral);
  paintBoth(paintings, { color: gem.metal[0], roughness, metalness: 0 }, (context) => {
    context.font = BALL_FONT;
    context.textAlign = 'center';
    const { actualBoundingBoxAscent: ascent, actualBoundingBoxDescent: descent } = context.measureText(text);
    context.fillText(text, 0, (ascent - descent) / 2 - (needsUnderline(text) ? 4 : 0), 92);
    if (needsUnderline(text)) context.fillRect(-18, 32, 36, 7);
  });
}

/** Three squares by five, row after row. */
const PIXEL_DIGITS = [
  '111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001001010010', '111101111101111', '111101111001111',
];

/** Squares of a sprite, with its outline. */
function paintSprite(paintings: Paintings, { gem, matter: { roughness, metalness } }: Numeral, lit: readonly (readonly number[])[], square: number) {
  const paintSquares = (color: string, squares: readonly (readonly number[])[]) => paintBoth(paintings, { color, roughness, metalness }, (context) => {
    // A little wider than its place: two squares side by side leave no seam.
    squares.forEach(([x, y]) => context.rect(x * square - 0.3, y * square - 0.3, square + 0.6, square + 0.6));
    context.fill();
  });
  paintSquares(gem.halo ?? '#000000', lit.flatMap(([x, y]) => [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]));
  paintSquares(gem.metal[0], lit);
}

const spriteEmblem = (paintings: Paintings, numeral: Numeral) => paintSprite(
  paintings,
  numeral,
  PIXEL_EMBLEM.flatMap((row, y) => [...row].flatMap((mark, x) => (mark === 'x' ? [[x - row.length / 2, y - 2.5]] : []))),
  numeral.square,
);

/** On the same grid as the matter. */
function inPixels(paintings: Paintings, numeral: Numeral) {
  const { text, square: ownSquare } = numeral;
  const square = ownSquare * crowding(text);
  const isUnderlined = needsUnderline(text);
  const left = -(text.length * 4 - 1) / 2;
  const top = isUnderlined ? -3.5 : -2.5;
  const lit = [...text].flatMap((digit, position) => [...PIXEL_DIGITS[Number(digit)]].flatMap((bit, index) => (bit === '1' ? [[left + position * 4 + (index % 3), top + Math.floor(index / 3)]] : [])));
  if (isUnderlined) lit.push([-1.5, 2.5], [-0.5, 2.5], [0.5, 2.5]);
  paintSprite(paintings, numeral, lit, square);
}

/** Strokes of the runes of a seal, in a box of 8 by 12. */
const RUNES = ['M1 12V0L7 4L1 7', 'M4 12V0M0 4L4 0L8 4', 'M1 0V12M7 0V12M1 4L7 8', 'M0 0L8 6L0 12', 'M4 0V12M0 3L8 9', 'M1 12V0L7 6V12'];
const RUNE_COUNT = 12;

/** The circle that keeps something in, and its runes. The numeral is then set in the middle. */
function drawSeal(paintings: Paintings, { text, gem }: Numeral) {
  // Dimmer than the numeral, which has to be read first.
  const light = {
    color: blend(gem.metal[2], gem.ramp[1], 0.42), roughness: 0.3, metalness: 0, ink: 0.8,
  };
  // All in one stroke: a d20 has two hundred and forty of them.
  const runes = new Path2D();
  for (let rune = 0; rune < RUNE_COUNT; rune += 1) {
    const place = new DOMMatrix().rotateSelf((rune / RUNE_COUNT) * 360).translateSelf(-3, -61).scaleSelf(0.76);
    runes.addPath(new Path2D(RUNES[(rune * 5 + text.length + Number(text)) % RUNES.length]), place);
  }
  paintBoth(paintings, light, (context) => {
    const pen = context;
    pen.lineWidth = 2.4;
    pen.arc(0, 0, 63, 0, 7);
    pen.stroke();
    pen.beginPath();
    pen.lineWidth = 1.6;
    pen.arc(0, 0, 50, 0, 7);
    pen.stroke();
    pen.lineWidth = 1.7;
    pen.stroke(runes);
  });
}

/** Drawn stroke by stroke, by the hand that suits the set. */
function byHand({ color, surface }: Paintings, {
  text, gem, matter,
}: Numeral, name: HandName, size: number) {
  const { weight, ends } = HANDS[name];
  const path = writeDigits(name, text, needsUnderline(text));
  const layers = [
    { context: color, paint: inkOf(color, gem.metal), rim: rimOf(gem, false) },
    { context: surface, paint: surfaceColor(matter.roughness * 0.7, matter.inkMetalness, 1), rim: surfaceColor(matter.roughness, matter.metalness, RIM) },
  ];
  const zoom = size * crowding(text);
  layers.forEach(({ context, paint, rim }) => {
    context.scale(zoom, zoom);
    context.lineCap = ends;
    context.lineJoin = ends === 'round' ? 'round' : 'miter';
    if (matter.clearing) {
      context.strokeStyle = rim;
      context.lineWidth = weight + 11 * matter.clearing;
      context.stroke(path);
    }
    context.strokeStyle = paint;
    context.lineWidth = weight;
    context.stroke(path);
  });
}

/** What has its own numerals. */
const STYLES = { disc: onDisc, pixels: inPixels };
/** What a seal leaves to its numeral. */
const IN_SEAL = 0.86;
/** How large an emblem is beside a numeral of 100, alone, on a disc and in a seal. */
const EMBLEM_SIZES = { alone: 100, disc: 78, seal: 78 };

/** The emblem of the set, with what the set puts around its numerals. */
function markWithEmblem(paintings: Paintings, numeral: Numeral, emblem: Emblem) {
  const { numerals: style } = numeral.matter;
  if (style === 'pixels') {
    spriteEmblem(paintings, numeral);
    return;
  }
  if (style === 'disc') paintDisc(paintings, numeral);
  if (style === 'seal') drawSeal(paintings, numeral);
  const surroundings = style === 'disc' || style === 'seal' ? style : 'alone';
  drawEmblem(paintings, numeral, emblem, EMBLEM_SIZES[surroundings], style !== 'disc');
}

/** Draws a numeral where it lies, around the origin. All but the inlaid ones count in hundredths of their height. */
export function paintMark(
  paintings: Paintings,
  {
    text, up, center, size, isEmblem,
  }: FaceMark,
  toPixel: (point: Vector) => [number, number],
  { squareSize, emblem, ...numeral }: Omit<Numeral, 'text' | 'square'> & { squareSize: number; emblem: Emblem },
) {
  const [x, y] = toPixel(center);
  const [topX, topY] = toPixel(add(center, scale(unit(up), size)));
  const height = Math.hypot(topX - x, topY - y);
  const contexts = [paintings.color, paintings.surface];
  contexts.forEach((context) => {
    context.save();
    context.translate(x, y);
    context.rotate(Math.atan2(topX - x, y - topY));
  });
  const { numerals: style, hand } = numeral.matter;
  const zoom = (height * 1.12) / 100;
  const written: Numeral = { ...numeral, text, square: squareSize / zoom };
  const isSealed = style === 'seal' && !numeral.isInCorner;
  if (style || hand || isEmblem) {
    contexts.forEach((context) => {
      context.save();
      context.scale(zoom, zoom);
    });
    if (isEmblem) markWithEmblem(paintings, written, emblem);
    else {
      if (style === 'disc' || style === 'pixels') STYLES[style](paintings, written);
      if (isSealed) drawSeal(paintings, written);
      if (hand) byHand(paintings, written, hand, isSealed ? IN_SEAL : 1);
    }
    contexts.forEach((context) => context.restore());
  }
  if (!isEmblem && !hand && (!style || style === 'fine')) inlay(paintings, written, height);
  contexts.forEach((context) => context.restore());
}
