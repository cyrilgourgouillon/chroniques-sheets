import { LinearMipmapLinearFilter, NoColorSpace } from 'three';
import { TAU } from '../criticalEffect';
import { chanceOf } from '../cloudMap';
import type { Point } from '../ribbons';
import { once, paintTexture } from '../textures';

/**
 * Ivy, as it grows in the margins of old books. A quarter of it is painted, once, and the page turns it around its
 * middle. A second picture goes with it: in red, when each point is there, in green, where there is gold, and in blue,
 * how far it stands out.
 */

/** How far the ivy goes from the middle, in die radii, and how finely it is painted. */
export const IVY = 8.6;
const [PAINT_SIZE, CHART_SIZE] = [1024, 512];
/** Steps of a stem from one leaf to the next. */
const STEP = 0.07;

const INK = '#1d0d12';
const LEAF = '#e9b84c';
/** The stems and the petals: a pigment, and the white that the brush adds at the end. */
const COATS = [['#7f2f60', '#e3b9d2'], ['#b8402f', '#f3c3ad'], ['#2f7f78', '#bfe3d8'], ['#3b629c', '#c3d6ef']] as const;
const STEMS = ['#3f8f86', '#d2eee4'] as const;

type Pen = CanvasRenderingContext2D;
/** Something that grows on a stem: where, which way it looks, how large, and when. */
interface Growth { at: Point; way: number; size: number; when: number; kind: 'leaf' | 'flower' | 'berry'; coat?: number }
interface Stem { points: Point[]; ways: number[]; wide: number; from: number; to: number; isGold?: boolean }

/** A stem that turns on itself, tighter and tighter. It leaves `from` in the direction `way`, and `side` says whether it turns left or right. */
function spiral(from: Point, way: number, {
  reach, turns, side, tight = 0.86,
}: { reach: number; turns: number; side: 1 | -1; tight?: number }) {
  const points: Point[] = [from];
  const ways = [way];
  let [turned, radius] = [0, reach];
  while (turned < turns * TAU && radius > 0.12) {
    const heading = way + side * turned;
    const [x, y] = points[points.length - 1];
    points.push([x + Math.cos(heading) * STEP, y + Math.sin(heading) * STEP]);
    ways.push(heading);
    turned += STEP / radius;
    radius = reach * (1 - tight * (turned / (turns * TAU)) ** 0.85);
  }
  return { points, ways };
}

/** The whole plant, always the same one. */
export function growIvy() {
  const chance = chanceOf(29);
  const stems: Stem[] = [];
  const growths: Growth[] = [];
  const reach = (least: number, most: number) => least + (most - least) * chance();
  type Line = ReturnType<typeof spiral>;
  /** Small stems that leave a large one on its outer side, each with a leaf of gold at its end, and berries on the other side. They leave room for the next large one. */
  const dress = ({ points, ways }: Line, side: 1 | -1, [from, to]: readonly [number, number], { every, forks }: { every: number; forks: readonly number[] }) => {
    const last = points.length - 1;
    for (let at = 6, rank = 0; at < last - 6; at += every, rank += 1) {
      if (forks.some((fork) => Math.abs(fork - at) < 7)) continue; // eslint-disable-line no-continue -- somebody else grows there
      const when = from + (to - from) * (at / last);
      // Less and less room inside.
      const room = 1 - 0.5 * (at / last);
      const twig = spiral(points[at], ways[at] - side * reach(0.7, 0.95), {
        reach: reach(0.42, 0.7), turns: reach(0.1, 0.16) * room, side: rank % 3 === 2 ? -side as 1 | -1 : side, tight: 0.3,
      });
      stems.push({
        ...twig, wide: 0.036, from: when, to: when + 0.05, isGold: true,
      });
      const end = twig.points.length - 1;
      growths.push({
        at: twig.points[end], way: twig.ways[end], size: reach(0.42, 0.56) * room, when: when + 0.04, kind: rank % 4 === 3 ? 'flower' : 'leaf', coat: rank,
      });
      if (rank % 2) {
        const inner = ways[at] + side * reach(0.7, 1.1);
        const [x, y] = points[at];
        growths.push({
          at: [x + Math.cos(inner) * 0.25 * room, y + Math.sin(inner) * 0.25 * room], way: inner, size: 0.085 * room + 0.025, when: when + 0.03, kind: 'berry',
        });
      }
    }
  };
  /** A large stem that leaves another one at a step of it, a little apart from its way, with a flower where it ends. */
  const grow = (parent: Line, at: number, apart: number, shape: Parameters<typeof spiral>[2], {
    from, to, wide, coat, forks = [],
  }: { from: number; to: number; wide: number; coat: number; forks?: readonly number[] }) => {
    const stem = spiral(parent.points[at], parent.ways[at] + apart, shape);
    stems.push({
      ...stem, wide, from, to,
    });
    dress(stem, shape.side, [from, to], { every: 9, forks: [0, ...forks] });
    const last = stem.points.length - 1;
    growths.push({
      at: stem.points[last], way: stem.ways[last], size: 0.5 + reach(0, 0.12), when: to, kind: 'flower', coat,
    });
    return stem;
  };
  // The first one leaves a corner of the frame, and each of the others grows where there is room.
  const first = grow({ points: [[1.78, 1.78]], ways: [1.42] }, 0, 0, { reach: 1.72, turns: 1.3, side: -1 }, {
    from: 0.03, to: 0.6, wide: 0.14, coat: 0, forks: [14, 35],
  });
  grow(first, 14, -0.42, { reach: 1.4, turns: 1.3, side: 1 }, {
    from: 0.14, to: 0.66, wide: 0.115, coat: 1,
  });
  const third = grow(first, 35, 0.12, { reach: 1.75, turns: 1.3, side: 1 }, {
    from: 0.27, to: 0.8, wide: 0.125, coat: 3, forks: [20, 38],
  });
  grow(third, 20, -0.12, { reach: 1.5, turns: 1.25, side: -1 }, {
    from: 0.4, to: 0.88, wide: 0.11, coat: 2,
  });
  grow(third, 38, -0.25, { reach: 1.2, turns: 1.2, side: -1 }, {
    from: 0.52, to: 0.92, wide: 0.1, coat: 1,
  });
  return { stems, growths };
}

const traceLeaf = (pen: Pen) => {
  pen.moveTo(0, 0);
  pen.quadraticCurveTo(0.1, 0.42, 0.44, 0.6);
  pen.quadraticCurveTo(0.44, 0.32, 0.6, 0.26);
  pen.quadraticCurveTo(0.84, 0.22, 1.12, 0);
  pen.quadraticCurveTo(0.84, -0.22, 0.6, -0.26);
  pen.quadraticCurveTo(0.44, -0.32, 0.44, -0.6);
  pen.quadraticCurveTo(0.1, -0.42, 0, 0);
};

/** Five petals around the end of a stem. */
const tracePetals = (pen: Pen, size: number) => {
  for (let petal = 0; petal < 5; petal += 1) {
    const [x, y] = [Math.cos((petal / 5) * TAU) * 0.42, Math.sin((petal / 5) * TAU) * 0.42];
    pen.moveTo(x + size, y);
    pen.arc(x, y, size, 0, TAU);
  }
};
const traceDot = (pen: Pen, size: number) => pen.arc(0, 0, size, 0, TAU);

/** Paints it the size it has, with the middle of the page in its lower left corner. */
const paintQuarter = (size: number, paint: (pen: Pen) => void) => paintTexture(size, (pen, radius) => {
  pen.translate(-radius, radius);
  pen.scale(size / IVY, -size / IVY);
  Object.assign(pen, { lineCap: 'round', lineJoin: 'round' });
  paint(pen);
});

const placed = (pen: Pen, { at: [x, y], way, size }: Growth, draw: () => void) => {
  pen.save();
  pen.translate(x, y);
  pen.rotate(way);
  pen.scale(size, size);
  draw();
  pen.restore();
};
const filled = (pen: Pen, tone: string | CanvasGradient, trace: () => void) => {
  Object.assign(pen, { fillStyle: tone });
  pen.beginPath();
  trace();
  pen.fill();
};
const stroked = (pen: Pen, tone: string, lineWidth: number, trace: () => void) => {
  Object.assign(pen, { strokeStyle: tone, lineWidth });
  pen.beginPath();
  trace();
  pen.stroke();
};
const follow = (pen: Pen, points: readonly Point[]) => points.forEach(([x, y]) => pen.lineTo(x, y));

/** What it looks like. */
const paintIvy = (pen: Pen, { stems, growths }: ReturnType<typeof growIvy>) => {
  stems.forEach(({ points, wide }) => stroked(pen, INK, wide + 0.05, () => follow(pen, points)));
  stems.forEach(({ points, wide, isGold }) => {
    stroked(pen, isGold ? LEAF : STEMS[0], wide, () => follow(pen, points));
    if (!isGold) stroked(pen, STEMS[1], wide * 0.26, () => follow(pen, points));
  });
  growths.forEach((growth) => placed(pen, growth, () => {
    if (growth.kind === 'berry') {
      filled(pen, INK, () => traceDot(pen, 1.35));
      filled(pen, LEAF, () => traceDot(pen, 1));
      return;
    }
    if (growth.kind === 'leaf') {
      stroked(pen, INK, 0.13, () => traceLeaf(pen));
      filled(pen, LEAF, () => traceLeaf(pen));
      stroked(pen, 'rgb(120 66 14 / .75)', 0.045, () => {
        pen.moveTo(0.06, 0);
        pen.lineTo(0.92, 0);
        pen.moveTo(0.34, 0);
        pen.lineTo(0.42, 0.4);
        pen.moveTo(0.34, 0);
        pen.lineTo(0.42, -0.4);
      });
      return;
    }
    const [coat, white] = COATS[(growth.coat ?? 0) % COATS.length];
    stroked(pen, INK, 0.14, () => tracePetals(pen, 0.4));
    filled(pen, coat, () => tracePetals(pen, 0.4));
    stroked(pen, white, 0.055, () => {
      for (let petal = 0; petal < 5; petal += 1) {
        const [x, y] = [Math.cos((petal / 5) * TAU) * 0.44, Math.sin((petal / 5) * TAU) * 0.44];
        pen.moveTo(x + Math.cos((petal / 5) * TAU - 1.1) * 0.25, y + Math.sin((petal / 5) * TAU - 1.1) * 0.25);
        pen.arc(x, y, 0.25, (petal / 5) * TAU - 1.1, (petal / 5) * TAU + 1.1);
      }
    });
    filled(pen, INK, () => traceDot(pen, 0.31));
    filled(pen, LEAF, () => traceDot(pen, 0.24));
  }));
};

/** When it is there, where it shines, and how far it stands out. */
const chartIvy = (pen: Pen, { stems, growths }: ReturnType<typeof growIvy>) => {
  const code = (when: number, gold: number, high: number) => `rgb(${Math.round(Math.min(1, when) * 255)} ${Math.round(gold * 255)} ${Math.round(high * 255)})`;
  // Nothing is there before the end, where nothing is painted.
  Object.assign(pen, { fillStyle: code(1, 0, 0) });
  pen.fillRect(0, 0, IVY, IVY);
  stems.forEach(({
    points, wide, from, to, isGold,
  }) => {
    const last = points.length - 1;
    [[wide + 0.07, 0.1], [wide * 0.5, 0.5]].forEach(([broad, high]) => points.slice(1).forEach((point, step) => stroked(pen, code(from + (to - from) * (step / last), isGold ? 1 : 0, high), broad, () => follow(pen, [points[step], point]))));
  });
  growths.forEach((growth) => placed(pen, growth, () => {
    const { when, kind } = growth;
    /** It opens from its foot, or from its middle. */
    const opening = (gold: number, high: number, [x, y, wide]: readonly [number, number, number]) => {
      const light = pen.createRadialGradient(x, y, 0, x, y, wide);
      light.addColorStop(0, code(when, gold, high));
      light.addColorStop(1, code(when + 0.075, gold, high * 0.25));
      return light;
    };
    if (kind === 'berry') filled(pen, opening(1, 1, [0, 0, 1.4]), () => traceDot(pen, 1.4));
    else if (kind === 'leaf') {
      const light = opening(1, 0.95, [0.4, 0, 0.95]);
      stroked(pen, light as unknown as string, 0.12, () => traceLeaf(pen));
      filled(pen, light, () => traceLeaf(pen));
    } else {
      filled(pen, opening(0, 0.4, [0, 0, 0.95]), () => tracePetals(pen, 0.48));
      filled(pen, code(when, 1, 0.9), () => traceDot(pen, 0.27));
    }
  }));
};

export const ivyOnce = once(() => {
  const plant = growIvy();
  const paint = paintQuarter(PAINT_SIZE, (pen) => paintIvy(pen, plant));
  const chart = paintQuarter(CHART_SIZE, (pen) => chartIvy(pen, plant));
  // Read as they are written: one is made of measures, and the page gives the colours of the other to the screen by itself.
  [paint, chart].forEach((map) => Object.assign(map, { colorSpace: NoColorSpace, minFilter: LinearMipmapLinearFilter, anisotropy: 4 }));
  return { paint, chart };
});
