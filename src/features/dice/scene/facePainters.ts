import { isWoven } from '@/shared/utils/weave';
import {
  add, dot, scale, subtract, unit, type DieFace, type Vector,
} from '../model/dieMesh';
import { marble, type Gem, type Matter } from '../model/gems';
import { CELL_SIZE, faceAtlas } from './faceAtlas';
import { SIGNS } from './hieroglyphs';
import type { FaceMark } from './numerals';
import {
  blend, channelsOf, paintBoth, type Paintings,
} from './paint';
import { breakUp, cracksOf } from './triumphs/shards';

type Point = readonly [x: number, y: number];

const between = ([x, y]: Point, [otherX, otherY]: Point, share: number): Point => [x + (otherX - x) * share, y + (otherY - y) * share];

const LEAD = { color: '#16141a', roughness: 0.5, metalness: 0.6 };
/** The light that runs along the lead. */
const LEAD_GLEAM = { color: '#6a6675', roughness: 0.4, metalness: 0.7 };

/** A rose window on each face: a round pane for the numeral, and one in each corner, all set in lead. */
export function paintPanes(paintings: Paintings, faces: DieFace[], { ramp, stain = ramp }: Gem, _: unknown, { clarity = 0 }: Matter) {
  const { pixel, width: wide, height: tall } = faceAtlas(faces);
  const [, ...deep] = ramp;
  // Each pane lets the light through. The lead and the numerals do not.
  paintings.color.clearRect(0, 0, wide, tall);
  const through = (tone: string, share: number) => tone.replace(')', ` / ${share})`);
  faces.forEach(({ vertices, center }, index) => {
    const middle = pixel(index, center);
    const corners = vertices.map((vertex) => pixel(index, vertex));
    const sides = corners.map((corner, side) => between(corner, corners[(side + 1) % corners.length], 0.5));
    const reach = Math.min(...sides.map(([x, y]) => Math.hypot(x - middle[0], y - middle[1])));
    /** Glass lets more light through its middle. */
    const glass = (color: string, [x, y]: Point, radius: number) => {
      const light = paintings.color.createRadialGradient(x, y, 0, x, y, radius);
      light.addColorStop(0, through(blend(color, '#ffffff', 0.28), 1 - clarity * 1.25));
      light.addColorStop(0.55, through(blend(color, color, 0), 1 - clarity));
      light.addColorStop(1, through(blend(color, '#000000', 0.26), 1 - clarity * 0.6));
      return { color: light, roughness: 0.12, metalness: 0 };
    };
    const line = (context: CanvasRenderingContext2D, ...points: Point[]) => points.forEach(([x, y], at) => (at ? context.lineTo(x, y) : context.moveTo(x, y)));

    corners.forEach((corner, at) => {
      const before = sides[(at + sides.length - 1) % sides.length];
      paintBoth(paintings, glass(stain[(index * 3 + at * 2) % stain.length], between(middle, corner, 0.74), reach * 0.95), (context) => {
        line(context, middle, before, corner, sides[at]);
        context.closePath();
        context.fill();
      });
    });
    // A d4 has its numerals in the corners.
    const round = reach * (faces.length === 4 ? 0.42 : 0.84);
    [[LEAD, 5.5], [LEAD_GLEAM, 1.2]].forEach(([finish, width]) => paintBoth(paintings, finish as typeof LEAD, (context) => {
      Object.assign(context, { lineWidth: width });
      sides.forEach((side) => line(context, middle, side));
      context.stroke();
    }));
    paintBoth(paintings, glass(deep[index % deep.length], middle, round), (context) => {
      context.arc(...middle, round, 0, 7);
      context.fill();
    });
    [[LEAD, 5.5], [LEAD_GLEAM, 1.2]].forEach(([finish, width]) => paintBoth(paintings, finish as typeof LEAD, (context) => {
      Object.assign(context, { lineWidth: width });
      context.arc(...middle, round, 0, 7);
      context.stroke();
    }));
  });
}

/** Squares of the graph paper across a face, and the blue of their lines. */
const RULED = 11;
const LINE = '#8fb8de';

/** The lines of graph paper, printed face by face. */
export function paintLines({ color: context }: Paintings, faces: DieFace[]) {
  const { cell } = faceAtlas(faces);
  context.save();
  context.strokeStyle = LINE;
  context.globalAlpha = 0.72;
  context.lineWidth = 1.6;
  context.beginPath();
  faces.forEach((_, index) => {
    const [left, top] = cell(index);
    for (let line = 0; line <= RULED; line += 1) {
      const at = (line / RULED) * CELL_SIZE;
      context.moveTo(left + at, top);
      context.lineTo(left + at, top + CELL_SIZE);
      context.moveTo(left, top + at);
      context.lineTo(left + CELL_SIZE, top + at);
    }
  });
  context.stroke();
  context.restore();
}

/** Squares across a face, always odd: the numeral has one in its middle. The larger the face, the more of them. */
const SQUARES_ACROSS: Partial<Record<number, number>> = { 4: 33, 6: 17, 12: 15 };
export const squareSize = (faces: DieFace[]) => CELL_SIZE / (SQUARES_ACROSS[faces.length] ?? 19);

const LIGHT = unit([-0.42, 0.62, 0.66]);

/** Large squares of a few flat colours, woven where they meet, as on the portraits. */
export function paintPixels({ color: context }: Paintings, faces: DieFace[], { ramp }: Gem) {
  const { cell, point } = faceAtlas(faces);
  const size = squareSize(faces);
  const across = Math.round(CELL_SIZE / size);
  faces.forEach((_, index) => {
    const [left, top] = cell(index);
    for (let row = 0; row < across; row += 1) {
      for (let column = 0; column < across; column += 1) {
        const place = point(index, (column + 0.5) / across, (row + 0.5) / across);
        const light = 0.5 + dot(place, LIGHT) * 0.44 + marble(...scale(place, 0.8)) * 0.1;
        const level = Math.min(0.999, Math.max(0, light)) * (ramp.length - 1);
        context.fillStyle = ramp[Math.floor(level) + (isWoven(column, row, level % 1) ? 1 : 0)];
        context.fillRect(left + column * size, top + row * size, size + 0.5, size + 0.5);
      }
    }
  });
}

/** The pieces of a broken die, each around its own point of the solid: a crack goes on from one face to the next. */
const PIECES = 12;
const HEARTS = Array.from({ length: PIECES }, (_, index): Vector => {
  const height = 1 - ((index + 0.5) / PIECES) * 2;
  const [reach, turn] = [Math.sqrt(1 - height ** 2), index * 2.39996 + Math.sin(index * 7.3) * 0.5];
  return scale([Math.cos(turn) * reach, height, Math.sin(turn) * reach], 0.72 + Math.sin(index * 5.1) * 0.12);
});
/** A crack is never straight, but its two ends stay where the other pieces meet them. */
const [CRACK_STEPS, WAVERS] = [9, 0.055];
/** How the gold was laid with the brush: its shadow on the glaze, the bead that it forms, and the light along it. */
const SEAM = [
  {
    tone: 0, width: 9.6, roughness: 0.4, metalness: 0.1, high: '#5a5a5a',
  },
  {
    tone: 1, width: 7, roughness: 0.2, metalness: 0.8, high: '#b0b0b0',
  },
  {
    tone: 2, width: 4.6, roughness: 0.14, metalness: 0.8, high: '#dedede',
  },
  {
    tone: 3, width: 1.7, roughness: 0.1, metalness: 0.7, high: '#ffffff',
  },
] as const;

/** Always the same number for the same place on a die, from 0 to 1. */
const chance = (face: number, item: number, salt: number) => Math.abs((Math.sin(face * 31.7 + item * 12.9898 + salt * 4.1) * 43758.5453) % 1);

/** Where a face has broken, on its own plane. */
function piecesOf({
  vertices, center, right, up, normal,
}: DieFace) {
  const flat = (point: Vector): [number, number] => {
    const arm = subtract(point, center);
    return [dot(arm, right), dot(arm, up)];
  };
  return breakUp(vertices.map(flat), HEARTS.map(flat), HEARTS.map((heart) => dot(subtract(heart, center), normal)));
}

/** Each piece was put back by hand: never quite where it was, a little higher or lower than the next, and fired apart. */
export function mendFaces({ color, relief }: Paintings, faces: DieFace[]) {
  const { cell, pixel } = faceAtlas(faces);
  const whole = document.createElement('canvas');
  Object.assign(whole, { width: color.canvas.width, height: color.canvas.height });
  whole.getContext('2d')?.drawImage(color.canvas, 0, 0);
  faces.forEach((face, index) => {
    const [left, top] = cell(index);
    piecesOf(face).forEach((piece, rank) => {
      if (piece.length < 3) return;
      const own = (salt: number) => chance(index, rank, salt) - 0.5;
      const outline = (pen: CanvasRenderingContext2D) => {
        pen.beginPath();
        piece.forEach(([x, y], corner) => {
          const place = pixel(index, add(face.center, add(scale(face.right, x), scale(face.up, y))));
          if (corner) pen.lineTo(...place);
          else pen.moveTo(...place);
        });
        pen.closePath();
      };
      color.save();
      outline(color);
      color.clip();
      const [x, y] = [left + CELL_SIZE / 2, top + CELL_SIZE / 2];
      color.translate(x + own(1) * 7, y + own(2) * 7);
      color.rotate(own(3) * 0.075);
      color.drawImage(whole, left, top, CELL_SIZE, CELL_SIZE, -CELL_SIZE / 2, -CELL_SIZE / 2, CELL_SIZE, CELL_SIZE);
      color.restore();
      const tint = own(4) > 0 ? `rgb(255 255 255 / ${own(4) * 0.2})` : `rgb(0 0 0 / ${-own(4) * 0.22})`;
      const high = Math.round(128 + own(5) * 90);
      [{ pen: color, tone: tint }, ...(relief ? [{ pen: relief, tone: `rgb(${high} ${high} ${high})` }] : [])].forEach(({ pen, tone }) => {
        Object.assign(pen, { fillStyle: tone });
        outline(pen);
        pen.fill();
      });
    });
  });
}

/** Broken, then put back together with gold, which nobody tries to hide. */
export function paintSeams(paintings: Paintings, faces: DieFace[], { ramp, stain = ramp }: Gem, marks: readonly (readonly FaceMark[])[] = []) {
  const { cell, pixel } = faceAtlas(faces);
  faces.forEach((face, index) => {
    const {
      center, right, up,
    } = face;
    const inSolid = ([x, y]: Point) => add(center, add(scale(right, x), scale(up, y)));
    const pieces = piecesOf(face);
    const seams = cracksOf(pieces).map(([from, to]) => Array.from({ length: CRACK_STEPS + 1 }, (_, step) => {
      const share = step / CRACK_STEPS;
      const place = between(from, to, share);
      const long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
      const point = inSolid(place);
      const aside = marble(...scale(point, 3.4)) * WAVERS * Math.sin(share * Math.PI);
      return {
        at: pixel(index, inSolid([place[0] - ((to[1] - from[1]) / long) * aside, place[1] + ((to[0] - from[0]) / long) * aside])),
        // The brush was more or less loaded.
        load: 0.86 + marble(...scale(point, 2.1)) * 0.26,
      };
    }));
    SEAM.forEach(({
      tone, width, high, ...finish
    }) => {
      const layAll = (context: CanvasRenderingContext2D, wide: number) => {
        Object.assign(context, { lineCap: 'round', lineJoin: 'round' });
        // In two strokes for all of them, a thin one and a thick one: there are hundreds of steps on a d20.
        [0, 0.93].forEach((least) => {
          context.beginPath();
          Object.assign(context, { lineWidth: wide * (least ? 1.06 : 0.84) });
          seams.forEach((seam) => seam.slice(1).forEach(({ at, load }, step) => {
            if (load < least) return;
            context.moveTo(...seam[step].at);
            context.lineTo(...at);
          }));
          context.stroke();
        });
        // Where three pieces meet, a drop.
        if (tone > 2) return;
        context.beginPath();
        seams.forEach(([{ at }]) => {
          context.moveTo(...at);
          context.arc(...at, wide * 0.66, 0, 7);
        });
        context.fill();
      };
      const lay = (context: CanvasRenderingContext2D) => {
        // Across a numeral, only a thread of it: it has to be read.
        layAll(context, width * 0.34);
        context.save();
        context.beginPath();
        context.rect(...cell(index), CELL_SIZE, CELL_SIZE);
        marks[index]?.forEach(({ center: middle, up: top, size }) => {
          const [x, y] = pixel(index, middle);
          const [topX, topY] = pixel(index, add(middle, scale(unit(top), size)));
          context.moveTo(x, y);
          context.arc(x, y, Math.hypot(topX - x, topY - y) * 0.52, 0, 7);
        });
        context.clip('evenodd');
        layAll(context, width);
        context.restore();
      };
      paintBoth(paintings, { color: stain[tone], ...finish }, lay);
      // The brush leaves a bead.
      if (!paintings.relief) return;
      Object.assign(paintings.relief, { fillStyle: high, strokeStyle: high });
      lay(paintings.relief);
    });
  });
}

/** Craters, each with its shadow and its lit rim. */
function paintCraters({ color: context }: Paintings, faces: DieFace[]) {
  const { pixel } = faceAtlas(faces);
  faces.forEach(({ center }, index) => {
    const [x, y] = pixel(index, center);
    for (let crater = 0; crater < 13; crater += 1) {
      const [angle, away, size] = [chance(index, crater, 1) * 7, (0.12 + chance(index, crater, 2) * 0.36) * CELL_SIZE, 2.5 + chance(index, crater, 3) ** 2.4 * 13];
      const [left, top] = [x + Math.cos(angle) * away, y + Math.sin(angle) * away];
      for (const [aside, reach, tone] of [[0.16, 1, 'rgb(240 243 255 / 0.17)'], [-0.12, 0.96, 'rgb(6 8 18 / 0.3)'], [0.1, 0.76, 'rgb(150 158 184 / 0.12)']] as const) {
        context.fillStyle = tone;
        context.beginPath();
        context.arc(left + size * aside, top + size * aside, size * reach, 0, 7);
        context.fill();
      }
    }
  });
}

/** The middle of a face, its corners, and how far its sides are, as they are painted. */
function shapeOf({ vertices, center }: DieFace, toPixel: (point: Vector) => Point) {
  const [middle, corners] = [toPixel(center), vertices.map(toPixel)];
  const reach = Math.min(...corners.map((corner, side) => {
    const [x, y] = between(corner, corners[(side + 1) % corners.length], 0.5);
    return Math.hypot(x - middle[0], y - middle[1]);
  }));
  return { middle, corners, reach };
}

const LEAF = '#e6b34a';
/** The gold leaf is laid on a ground of plaster: it stands out, and it shines. */
const GILT = { roughness: 0.24, metalness: 0.9 };
const [INK, VELLUM] = ['#6b3d10', '#f1e2bf'];
/** How far from the middle of a side its frame is, outside and inside. */
const [OUTER, INNER] = [0.85, 0.77];
const TENDRIL_STEPS = 26;

const trace = (pen: CanvasRenderingContext2D, points: readonly Point[]) => points.forEach((point, at) => (at ? pen.lineTo(...point) : pen.moveTo(...point)));
const outlined = (pen: CanvasRenderingContext2D, corners: readonly Point[]) => {
  trace(pen, corners);
  pen.closePath();
};

/** A stem of ivy that leaves a corner along one of its sides, then curls up. */
function tendrilOf(from: Point, along: Point, middle: Point, long: number): Point[] {
  const angle = Math.atan2(along[1] - from[1], along[0] - from[0]);
  const inward = Math.atan2(middle[1] - from[1], middle[0] - from[0]);
  const bend = Math.sign(Math.sin(inward - angle)) || 1;
  const stem = [from];
  for (let step = 1; step <= TENDRIL_STEPS; step += 1) {
    const share = step / TENDRIL_STEPS;
    const turn = angle + bend * (0.16 + share ** 3.2 * 7.4);
    const [x, y] = stem[step - 1];
    const stride = (long / TENDRIL_STEPS) * (1.4 - share * 0.95);
    stem.push([x + Math.cos(turn) * stride, y + Math.sin(turn) * stride]);
  }
  return stem;
}

/** A page of an old book on each face: bare skin around, a frame of gold leaf, a coat of pigment, and ivy that grows from its corners. Without any pigment, only its drawing. */
export function paintIllumination(paintings: Paintings, faces: DieFace[], { ramp, stain, metal }: Gem) {
  const { color, surface, relief } = paintings;
  const { cell, pixel } = faceAtlas(faces);
  const pens = [color, surface, ...(relief ? [relief] : [])];
  const isTiny = faces.length < 5;
  faces.forEach((face, index) => {
    const [left, top] = cell(index);
    const { middle, corners, reach } = shapeOf(face, (point) => pixel(index, point));
    const [outer, inner] = [OUTER, INNER].map((share) => corners.map((corner) => between(middle, corner, share)));
    const stems = isTiny ? [] : inner.flatMap((corner, at) => {
      const from = between(middle, corner, 0.9);
      // Two of them would cross in the corners of a triangle: they all go round the same way.
      return [inner[(at + 1) % inner.length], ...(inner.length > 3 ? [inner[(at + inner.length - 1) % inner.length]] : [])].map((next) => tendrilOf(from, between(next, from, 0.04), middle, reach * 0.98));
    });
    pens.forEach((pen) => {
      pen.save();
      pen.beginPath();
      pen.rect(left, top, CELL_SIZE, CELL_SIZE);
      pen.clip();
      Object.assign(pen, { lineCap: 'round', lineJoin: 'round' });
    });
    const draw = (pen: CanvasRenderingContext2D, tone: string, wide: number, shape: (pen: CanvasRenderingContext2D) => void) => {
      Object.assign(pen, { strokeStyle: tone, lineWidth: wide });
      pen.beginPath();
      shape(pen);
      pen.stroke();
    };
    const drawFrame = (pen: CanvasRenderingContext2D) => [outer, inner].forEach((line) => outlined(pen, line));
    const drawStems = (pen: CanvasRenderingContext2D) => stems.forEach((stem) => trace(pen, stem));
    if (stain) {
      // Every other side has the second pigment.
      if (index % 2) {
        const coat = color.createLinearGradient(middle[0] - reach * 0.7, middle[1] - reach, middle[0] + reach * 0.7, middle[1] + reach);
        [stain[3] ?? stain[0], stain[2] ?? stain[0], stain[1] ?? stain[0]].forEach((tone, at) => coat.addColorStop(at / 2, tone));
        color.fillStyle = coat;
        color.fillRect(left, top, CELL_SIZE, CELL_SIZE);
      }
      // The brush went round: thinner in the middle, where the light comes through.
      const light = color.createRadialGradient(middle[0] - reach * 0.25, middle[1] - reach * 0.35, 0, ...middle, reach * 1.3);
      light.addColorStop(0, 'rgb(255 246 230 / .2)');
      light.addColorStop(0.55, 'rgb(255 246 230 / 0)');
      light.addColorStop(1, 'rgb(10 4 16 / .34)');
      color.fillStyle = light;
      color.fillRect(left, top, CELL_SIZE, CELL_SIZE);
      // The skin that is left bare around the frame, with the marks that it has kept.
      const [aside, down] = [left + CELL_SIZE, top + CELL_SIZE];
      color.save();
      color.beginPath();
      outlined(color, [[left, top], [aside, top], [aside, down], [left, down]]);
      outlined(color, outer);
      color.clip('evenodd');
      color.fillStyle = VELLUM;
      color.fillRect(left, top, CELL_SIZE, CELL_SIZE);
      color.fillStyle = 'rgb(140 98 44 / .1)';
      for (let mark = 0; mark < 46; mark += 1) {
        color.beginPath();
        color.arc(left + chance(index, mark, 1) * CELL_SIZE, top + chance(index, mark, 2) * CELL_SIZE, 2 + chance(index, mark, 3) * 11, 0, 7);
        color.fill();
      }
      color.restore();
      draw(color, 'rgb(28 12 10 / .62)', 4.4, drawStems);
      // The frame, the stems and their berries, all in gold leaf.
      paintBoth(paintings, { color: LEAF, ...GILT }, (pen) => {
        outlined(pen, outer);
        outlined(pen, inner);
        pen.fill('evenodd');
        pen.beginPath();
        Object.assign(pen, { lineWidth: 2.1 });
        drawStems(pen);
        pen.stroke();
        pen.beginPath();
        stems.forEach((stem) => {
          const [tip, bud] = [stem[TENDRIL_STEPS], stem[Math.round(TENDRIL_STEPS * 0.42)]];
          ([[tip, 3.1], [bud, 2.3]] as const).forEach(([[x, y], size]) => {
            pen.moveTo(x + size, y);
            pen.arc(x, y, size, 0, 7);
          });
        });
        // A d4 has its numbers in the corners, and room for a flower between them.
        if (isTiny) {
          for (let petal = 0; petal < 6; petal += 1) {
            const [x, y] = [middle[0] + Math.cos(petal * 1.0472) * reach * 0.17, middle[1] + Math.sin(petal * 1.0472) * reach * 0.17];
            pen.moveTo(x + reach * 0.085, y);
            pen.arc(x, y, reach * 0.085, 0, 7);
          }
        }
        pen.fill();
      });
      if (relief) {
        relief.fillStyle = '#d6d6d6';
        relief.beginPath();
        drawFrame(relief);
        relief.fill('evenodd');
        draw(relief, '#cccccc', 2.4, drawStems);
      }
      draw(color, INK, 1.1, drawFrame);
      // Small leaves in the margin, red and green in turn.
      corners.forEach((corner, at) => {
        const next = corners[(at + 1) % corners.length];
        const slope = Math.atan2(next[1] - corner[1], next[0] - corner[0]);
        for (let leaf = 0; leaf < 5; leaf += 1) {
          const [x, y] = between(between(corner, next, 0.18 + leaf * 0.16), middle, 0.085);
          color.fillStyle = leaf % 2 ? '#a3342a' : '#2f6644';
          color.beginPath();
          color.ellipse(x, y, 4.4, 1.9, slope + (leaf % 2 ? 0.7 : -0.7), 0, 7);
          color.fill();
        }
      });
    } else {
      const ink = `rgb(${channelsOf(metal[0])} / .72)`;
      draw(color, ink, 1.3, drawFrame);
      draw(color, ink, 1.6, drawStems);
    }
    pens.forEach((pen) => pen.restore());
  });
}

/** From the edge of a face to its top: a frieze, a wide tread, then a narrow one. The numeral lies on what is left. */
interface Carving { frieze: readonly [number, number]; treads: readonly (readonly [number, number])[] }
const CARVED: Carving = { frieze: [0.94, 0.79], treads: [[0.79, 0.62], [0.585, 0.535]] };
/** A triangle has less room: its stones are larger, and its steps are closer. */
const CARVED_IN_THREE: Carving = { frieze: [0.95, 0.7], treads: [[0.7, 0.62], [0.585, 0.54]] };
/** How wide a riser is. */
const RISER = 0.035;
/** A d4 has its numerals in its corners: its pyramid is a small one, between them. */
const CARVED_IN_FOUR: Carving = { frieze: [0.94, 0.81], treads: [[0.46, 0.35], [0.315, 0.21]] };
/** Older than the leaf of the books, and thicker: it has more colour of its own. */
const OLD_GOLD = { roughness: 0.3, metalness: 0.5 };
const [JOINT, SHADED, SUNLIT] = ['rgb(98 84 104 / .4)', 'rgb(88 76 112 / .5)', 'rgb(255 255 255 / .75)'];

/** A step pyramid on each face, seen from above, as they were cut in pearl: a frieze of stones set in gold, blocks or signs along its first step, and gold where three sides meet. */
export function paintCarving(paintings: Paintings, faces: DieFace[], { stain = [] }: Gem) {
  const { color, surface, relief } = paintings;
  const { cell, pixel } = faceAtlas(faces);
  const pens = [color, surface, ...(relief ? [relief] : [])];
  const isTiny = faces.length < 5;
  faces.forEach((face, index) => {
    const { middle, corners, reach } = shapeOf(face, (point) => pixel(index, point));
    const count = corners.length;
    const fewer = count === 3 ? CARVED_IN_THREE : CARVED;
    const { frieze, treads } = isTiny ? CARVED_IN_FOUR : fewer;
    const at = (share: number) => corners.map((corner) => between(middle, corner, share));
    const gold = color.createLinearGradient(middle[0] - reach, middle[1] - reach, middle[0] + reach, middle[1] + reach);
    [[0, '#ffe9a6'], [0.4, '#e0a93a'], [0.62, '#b97a1e'], [1, '#f2c764']].forEach(([stop, tone]) => gold.addColorStop(stop as number, tone as string));
    const gilt = { color: gold, ...OLD_GOLD };
    pens.forEach((pen) => {
      pen.save();
      pen.beginPath();
      pen.rect(...cell(index), CELL_SIZE, CELL_SIZE);
      pen.clip();
      Object.assign(pen, { lineCap: 'butt', lineJoin: 'miter' });
    });
    const quad = (pen: CanvasRenderingContext2D, ...points: Point[]) => outlined(pen, points);
    /** What stands higher, from 0 to 1, inside a share of the face. */
    const raise = (share: number, level: number) => {
      if (!relief) return;
      const grey = Math.round(96 + level * 130);
      relief.fillStyle = `rgb(${grey} ${grey} ${grey})`;
      relief.beginPath();
      outlined(relief, at(share));
      relief.fill();
    };
    raise(frieze[1], 0);

    // The steps. Each side of a riser is in the light, or is not.
    treads.forEach(([outer, inner], step) => {
      const [low, high] = [at(outer), at(inner)];
      raise(outer, 0.2 + step * 0.35);
      low.forEach((corner, side) => {
        const next = (side + 1) % count;
        const long = Math.hypot(low[next][0] - corner[0], low[next][1] - corner[1]);
        const wide = reach * (outer - inner);
        const slope = Math.atan2(low[next][1] - corner[1], low[next][0] - corner[0]);
        // The blocks of the course, or a line of signs where they can be read.
        if (step === 0 && wide > 9.5 && !isTiny) {
          const signs = Math.max(2, Math.floor((long * 0.72) / (wide * 1.05)));
          for (let sign = 0; sign < signs; sign += 1) {
            const share = 0.14 + (0.72 * (sign + 0.5)) / signs;
            const [x, y] = between(between(corner, low[next], share), between(high[side], high[next], share), 0.5);
            const shape = new Path2D(SIGNS[(index * 3 + side * 4 + sign * 7) % SIGNS.length]);
            const size = (wide * 0.8) / 24;
            [[color, 'rgb(142 98 34 / .85)'], ...(relief ? [[relief, '#303030']] : [])].forEach(([target, tone]) => {
              const pen = target as CanvasRenderingContext2D;
              pen.save();
              pen.translate(x, y);
              pen.rotate(slope);
              pen.scale(size, size);
              pen.translate(-10, -12);
              Object.assign(pen, { strokeStyle: tone, lineWidth: 2.4, lineCap: 'round' });
              pen.stroke(shape);
              pen.restore();
            });
          }
        } else {
          const blocks = Math.max(2, Math.round(long / 19));
          [[color, JOINT], ...(relief ? [[relief, '#383838']] : [])].forEach(([target, tone]) => {
            const pen = target as CanvasRenderingContext2D;
            Object.assign(pen, { strokeStyle: tone, lineWidth: 1.1 });
            pen.beginPath();
            for (let block = 1; block < blocks; block += 1) {
              const share = (block + (step % 2 ? 0.5 : 0)) / blocks;
              if (share < 1) trace(pen, [between(corner, low[next], share), between(high[side], high[next], share)]);
            }
            pen.stroke();
          });
        }
        // In pixels, down is positive: the light comes from the top left.
        const lit = Math.sin(slope) * 0.55 + Math.cos(slope) * 0.83;
        const top = at(inner - RISER);
        color.fillStyle = lit > 0 ? SUNLIT.replace('.75', (0.25 + lit * 0.6).toFixed(2)) : SHADED.replace('.5', (0.2 - lit * 0.42).toFixed(2));
        color.beginPath();
        quad(color, high[side], high[next], top[next], top[side]);
        color.fill();
      });
      color.strokeStyle = JOINT;
      color.lineWidth = 1;
      color.beginPath();
      outlined(color, high);
      color.stroke();
    });
    raise(treads[1][1] - RISER, 0.95);

    // The frieze: gold, with a stone of each colour in turn.
    const [out, into] = frieze.map(at);
    paintBoth(paintings, gilt, (pen) => {
      outlined(pen, out);
      outlined(pen, into);
      pen.fill('evenodd');
    });
    const [stoneOut, stoneIn] = [at(frieze[0] - 0.028), at(frieze[1] + 0.028)];
    corners.forEach((_, side) => {
      const next = (side + 1) % count;
      const long = Math.hypot(out[next][0] - out[side][0], out[next][1] - out[side][1]);
      // Never two of the same colour side by side in a corner.
      const stones = Math.max(3, Math.round(long / 13 / 3) * 3 - 1);
      for (let stone = 0; stone < stones; stone += 1) {
        const [from, to] = [stone, stone + 1].map((edge) => 0.1 + (0.8 * edge) / stones);
        const gap = 0.8 / long;
        paintBoth(paintings, { color: stain[stone % stain.length], roughness: 0.2, metalness: 0 }, (pen) => {
          quad(pen, between(stoneOut[side], stoneOut[next], from + gap), between(stoneOut[side], stoneOut[next], to - gap), between(stoneIn[side], stoneIn[next], to - gap), between(stoneIn[side], stoneIn[next], from + gap));
          pen.fill();
        });
      }
      // A thread of light on the stones.
      Object.assign(color, { strokeStyle: 'rgb(255 255 255 / .3)', lineWidth: 1 });
      color.beginPath();
      trace(color, [between(stoneOut[side], stoneOut[next], 0.1), between(stoneOut[side], stoneOut[next], 0.9)]);
      color.stroke();
    });
    // Gold on top of it all, for the small one.
    if (isTiny) {
      paintBoth(paintings, gilt, (pen) => {
        outlined(pen, at(treads[1][1] - RISER));
        pen.fill();
      });
    }
    Object.assign(color, { strokeStyle: 'rgb(74 42 10 / .7)', lineWidth: 1 });
    color.beginPath();
    [out, into].forEach((line) => outlined(color, line));
    color.stroke();
    pens.forEach((pen) => pen.restore());
  });
}

const SKINS = { moon: paintCraters };

/** The moon, or nothing at all: the sun has no face, and a die that hides it has nothing to show. */
export const paintSky = (paintings: Paintings, faces: DieFace[], { skin }: Gem) => { if (skin) SKINS[skin](paintings, faces); };
