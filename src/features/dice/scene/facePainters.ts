import { isWoven } from '@/shared/utils/weave';
import {
  dot, scale, unit, type DieFace,
} from '../model/dieMesh';
import { marble, type Gem } from '../model/gems';
import { CELL_SIZE, faceAtlas } from './faceAtlas';
import { blend, paintBoth, type Paintings } from './paint';

type Point = readonly [x: number, y: number];

const between = ([x, y]: Point, [otherX, otherY]: Point, share: number): Point => [x + (otherX - x) * share, y + (otherY - y) * share];

const LEAD = { color: '#16141a', roughness: 0.5, metalness: 0.6 };
/** The light that runs along the lead. */
const LEAD_GLEAM = { color: '#6a6675', roughness: 0.4, metalness: 0.7 };

/** A rose window on each face: a round pane for the numeral, and one in each corner, all set in lead. */
export function paintPanes(paintings: Paintings, faces: DieFace[], { ramp, stain = ramp }: Gem) {
  const { pixel } = faceAtlas(faces);
  const [, ...deep] = ramp;
  faces.forEach(({ vertices, center }, index) => {
    const middle = pixel(index, center);
    const corners = vertices.map((vertex) => pixel(index, vertex));
    const sides = corners.map((corner, side) => between(corner, corners[(side + 1) % corners.length], 0.5));
    const reach = Math.min(...sides.map(([x, y]) => Math.hypot(x - middle[0], y - middle[1])));
    /** Glass lets more light through its middle. */
    const glass = (color: string, [x, y]: Point, radius: number) => {
      const light = paintings.color.createRadialGradient(x, y, 0, x, y, radius);
      light.addColorStop(0, blend(color, '#ffffff', 0.28));
      light.addColorStop(0.55, color);
      light.addColorStop(1, blend(color, '#000000', 0.26));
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
