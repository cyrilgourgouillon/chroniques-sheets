import { isWoven } from '@/shared/utils/weave';
import {
  add, dot, scale, subtract, unit, type DieFace, type Vector,
} from '../model/dieMesh';
import { marble, type Gem, type Matter } from '../model/gems';
import { CELL_SIZE, faceAtlas } from './faceAtlas';
import type { FaceMark } from './numerals';
import { blend, paintBoth, type Paintings } from './paint';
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

const DUST = '188 174 150';

/** A web in a corner of a face: its spokes, and what hangs from one to the next. */
function drawWeb(pen: CanvasRenderingContext2D, corner: Point, [one, other]: readonly [Point, Point], long: number) {
  const spokes = Array.from({ length: 5 }, (_, index) => {
    const [x, y] = between(one, other, index / 4);
    const away = Math.hypot(x - corner[0], y - corner[1]);
    return between(corner, [x, y], (long * (index % 2 ? 0.94 : 1.08)) / away);
  });
  pen.beginPath();
  spokes.forEach((end) => {
    pen.moveTo(...corner);
    pen.lineTo(...end);
  });
  for (const share of [0.3, 0.5, 0.7, 0.9]) {
    spokes.slice(1).forEach((end, index) => {
      const [from, to] = [between(corner, spokes[index], share), between(corner, end, share)];
      pen.moveTo(...from);
      pen.quadraticCurveTo(...between(corner, between(from, to, 0.5), 0.84), ...to);
    });
  }
  pen.stroke();
}

/** Years without anybody: dust on every side, and the trace of the finger that wanted to read its number. */
export function paintDust(paintings: Paintings, faces: DieFace[], { ramp }: Gem) {
  const { color: context, surface } = paintings;
  const { cell, pixel } = faceAtlas(faces);
  faces.forEach((face, index) => {
    const [left, top] = cell(index);
    const { middle, corners, reach } = shapeOf(face, (point) => pixel(index, point));
    const [x, y] = middle;
    [context, surface].forEach((pen) => {
      pen.save();
      pen.beginPath();
      pen.rect(left, top, CELL_SIZE, CELL_SIZE);
      pen.clip();
    });
    // It gathers where nothing touches it.
    const film = context.createRadialGradient(x, y, reach * 0.4, x, y, CELL_SIZE * 0.5);
    ([[0, 0.16], [0.5, 0.3], [1, 0.62]] as const).forEach(([at, share]) => film.addColorStop(at, `rgb(${DUST} / ${share})`));
    context.fillStyle = film;
    context.fillRect(left, top, CELL_SIZE, CELL_SIZE);
    const scattered = (count: number, salt: number, size: (one: number) => number, strength: number) => {
      for (let grain = 0; grain < count; grain += 1) {
        context.fillStyle = `rgb(${DUST} / ${strength * (0.4 + chance(index, grain, salt + 3) * 0.6)})`;
        context.beginPath();
        context.arc(left + chance(index, grain, salt) * CELL_SIZE, top + chance(index, grain, salt + 1) * CELL_SIZE, size(chance(index, grain, salt + 2)), 0, 7);
        context.fill();
      }
    };
    scattered(22, 1, (one) => 7 + one * 19, 0.12);
    // A d4 has a number in each corner: nobody has wiped them all.
    if (corners.length !== 3 || faces.length !== 4) {
      const [angle, long] = [-0.5 + (chance(index, 7, 2) - 0.5) * 1.1, reach * 1.05];
      const [aside, up] = [Math.cos(angle) * long, Math.sin(angle) * long];
      const wipe = (pen: CanvasRenderingContext2D, tone: string, wide: number, share: number) => {
        Object.assign(pen, {
          strokeStyle: tone, lineWidth: wide, globalAlpha: share, lineCap: 'round',
        });
        pen.beginPath();
        pen.moveTo(x - aside, y - up);
        pen.quadraticCurveTo(x + up * 0.16, y - aside * 0.16, x + aside, y + up);
        pen.stroke();
        Object.assign(pen, { globalAlpha: 1 });
      };
      // The dust that was pushed aside, then what was under it.
      wipe(context, `rgb(${DUST})`, reach * 1.46, 0.34);
      [[1.36, 0.5], [1.24, 0.75], [1.1, 0.95]].forEach(([wide, share]) => wipe(context, ramp[1], reach * wide, share));
      wipe(surface, 'rgb(0 38 20)', reach * 1.2, 1);
    }
    scattered(46, 11, (one) => 0.5 + one * 1.2, 0.85);
    if (index % 4 === 1 || faces.length < 5) {
      const at = index % corners.length;
      Object.assign(context, { strokeStyle: 'rgb(232 226 214 / 0.62)', lineWidth: 1.25 });
      drawWeb(context, corners[at], [corners[(at + 1) % corners.length], corners[(at + corners.length - 1) % corners.length]], reach * 1.15);
    }
    [context, surface].forEach((pen) => pen.restore());
  });
}

/** A thread of the metal of the numerals, all around each face. */
export function paintInlay(paintings: Paintings, faces: DieFace[], { metal }: Gem) {
  const { pixel } = faceAtlas(faces);
  faces.forEach((face, index) => {
    const { middle, corners, reach } = shapeOf(face, (point) => pixel(index, point));
    ([[0.86, 0.036], [0.79, 0.014]] as const).forEach(([share, wide]) => paintBoth(paintings, { color: metal[1] ?? metal[0], roughness: 0.22, metalness: 0.3 }, (context) => {
      Object.assign(context, { lineWidth: reach * wide * 1.6, lineJoin: 'round' });
      corners.forEach((corner, at) => (at ? context.lineTo(...between(middle, corner, share)) : context.moveTo(...between(middle, corner, share))));
      context.closePath();
      context.stroke();
    }));
  });
}

const SKINS = { moon: paintCraters };

/** The moon, or nothing at all: the sun has no face, and a die that hides it has nothing to show. */
export const paintSky = (paintings: Paintings, faces: DieFace[], { skin }: Gem) => { if (skin) SKINS[skin](paintings, faces); };
