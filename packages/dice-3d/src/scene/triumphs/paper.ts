import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, IcosahedronGeometry, PlaneGeometry,
} from 'three';
import {
  between, clamp01, envelope, TAU,
} from '../criticalEffect';
import type { Point } from '../ribbons';
import { once, paintTexture } from '../textures';
import { paintSpot } from './props';
import { addSolids, matterOf } from './solids';
import {
  around, pop, thrown, type Span, type Triumph,
} from './theatre';

/** The ink of the teacher, the pencil of the pupil, and the biro of whoever is bored. */
const [PENCIL, BIRO] = [0xe8ecf5, 0x2f55d4];
export const RED = 0xe0263e;
const LAPS = 2.15;

/** The sheet under the die, gone before its edges. */
const paintSquares = () => paintTexture(512, (context, radius) => {
  context.fillStyle = 'rgb(246 244 236 / 0.9)';
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
  for (let place = -radius; place <= radius; place += 25.6) {
    context.fillStyle = Math.round((place + radius) / 25.6) % 4 ? 'rgb(88 132 220 / 0.5)' : 'rgb(70 108 206 / 0.95)';
    context.fillRect(place - 1.5, -radius, 3, radius * 2);
    context.fillRect(-radius, place - 1.5, radius * 2, 3);
  }
  const edge = context.createRadialGradient(0, 0, radius * 0.5, 0, 0, radius);
  edge.addColorStop(0, '#000');
  edge.addColorStop(1, 'transparent');
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = edge;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
});

/** Points along a curve, whose corners pull it as they do in any drawing. */
export const bent = (...[from, ...pulls]: Point[]): Point[] => {
  const points: Point[] = [from];
  for (let index = 0; index < pulls.length; index += 3) {
    const [start, one, two, end] = [index ? pulls[index - 1] : from, pulls[index], pulls[index + 1], pulls[index + 2]];
    for (let step = 1; step <= 12; step += 1) {
      const [share, left] = [step / 12, 1 - step / 12];
      points.push([0, 1].map((axis) => start[axis] * left ** 3 + 3 * one[axis] * left ** 2 * share + 3 * two[axis] * left * share ** 2 + end[axis] * share ** 3) as Point);
    }
  }
  return points;
};
export const moved = (line: readonly Point[], x: number, y: number, size: number, turn = 0): Point[] => line.map(([left, top]) => [
  x + (left * Math.cos(turn) - top * Math.sin(turn)) * size, y + (left * Math.sin(turn) + top * Math.cos(turn)) * size,
]);

const [MARK_SIZE, MARK_TURN] = [0.0175, 0.16];
/** The best mark there is, underlined twice. By hand, stroke by stroke: no font writes like that. */
const MARK: Point[][] = (() => {
  const two = (x: number) => bent([x - 14, 22], [x - 12, 48], [x + 20, 46], [x + 16, 18], [x + 13, 0], [x - 6, -14], [x - 17, -32], [x - 6, -27], [x + 6, -34], [x + 19, -29]);
  const zero = (x: number) => bent([x + 4, 38], [x - 22, 40], [x - 22, -34], [x - 1, -33], [x + 22, -32], [x + 22, 36], [x, 37]);
  return [
    two(-74), zero(-34), bent([17, 46], [8, 20], [-4, -14], [-15, -44]), two(33), zero(73), bent([-84, -56], [-30, -48], [30, -48], [86, -52]), bent([-66, -70], [-20, -62], [30, -61], [70, -65]),
  ].map((line) => moved(line, 0, 0, MARK_SIZE, MARK_TURN));
})();

const polygon = (corners: number, step = 1, first = TAU / 4): Point[] => Array.from({ length: corners + 1 }, (_, corner) => [Math.cos(first + (corner * step * TAU) / corners), Math.sin(first + (corner * step * TAU) / corners)]);
/** What one draws in the margin while the others are still working. */
const DOODLES: Point[][] = (() => {
  const die = [polygon(6), polygon(3, 1, TAU / 4).map(([x, y]): Point => [x * 0.55, y * 0.55]), ...[0, 1, 2].map((side): Point[] => {
    const angle = TAU / 4 + (side * TAU) / 3;
    return [[Math.cos(angle) * 0.55, Math.sin(angle) * 0.55], [Math.cos(angle), Math.sin(angle)]];
  })];
  const sword: Point[][] = [[[0, 1.2], [0.13, 0.95], [0.13, -0.4], [-0.13, -0.4], [-0.13, 0.95], [0, 1.2]], [[-0.45, -0.42], [0.45, -0.42]], [[0, -0.42], [0, -0.95]]];
  const crown: Point[] = [[-0.9, -0.5], [-0.9, 0.35], [-0.42, -0.02], [0, 0.65], [0.42, -0.02], [0.9, 0.35], [0.9, -0.5], [-0.9, -0.5]];
  const bolt: Point[] = [[0.2, 1], [-0.45, -0.08], [0.02, 0], [-0.22, -1], [0.5, 0.18], [0.06, 0.14], [0.2, 1]];
  const heart = bent([0, -0.8], [-1.5, 0.3], [-0.7, 1.3], [0, 0.5], [0.7, 1.3], [1.5, 0.3], [0, -0.8]);
  const spiral = Array.from({ length: 40 }, (_, step): Point => [Math.cos(step * 0.42) * step * 0.022, Math.sin(step * 0.42) * step * 0.022]);
  const smile = [polygon(18), [[-0.35, 0.42], [-0.35, 0.12]], [[0.35, 0.42], [0.35, 0.12]], bent([-0.5, -0.2], [-0.3, -0.62], [0.3, -0.62], [0.5, -0.2])] as Point[][];
  const at = (lines: readonly Point[][], x: number, y: number, size: number, turn = 0) => lines.map((line) => moved(line, x, y, size, turn));
  return [
    ...at([polygon(5, 2)], -2, 4, 0.5, 0.2), ...at(die, -3.7, 0.7, 0.68, -0.12), ...at([crown], -0.35, 3.35, 0.62, 0.08), ...at(sword, -3, -2.2, 0.85, 0.7),
    ...at([bolt], -0.9, -3.4, 0.62, -0.1), ...at([heart], 1.2, -3.3, 0.42, 0.14), ...at(smile, 3.2, -2.5, 0.56, 0.05), ...at([spiral], 3.9, -0.4, 0.62),
  ];
})();

/** A sheet that did not please anybody. */
function crumple() {
  const ball = new IcosahedronGeometry(1, 2);
  const points = ball.getAttribute('position');
  for (let point = 0; point < points.count; point += 1) {
    const [x, y, z] = [points.getX(point), points.getY(point), points.getZ(point)];
    // The same corner is shared by several sides: it has to move with all of them.
    const dent = 0.84 + ((Math.abs(Math.sin(x * 12.9 + y * 78.2 + z * 37.7)) * 43.7) % 0.2);
    points.setXYZ(point, x * dent, y * dent, z * dent);
  }
  return ball;
}

/** Two wings and the fold that holds them, its nose ahead. Seen from above, one wing takes the light and not the other. */
function foldPlane() {
  const [nose, tail, left, right, keel] = [[0.62, 0, 0.02], [-0.5, 0, 0.02], [-0.56, 0.42, 0.2], [-0.56, -0.42, 0.2], [-0.42, 0, -0.24]];
  const [leftRoot, rightRoot] = [[-0.52, 0.06, 0.03], [-0.52, -0.06, 0.03]];
  return new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    ...nose, ...left, ...leftRoot, ...nose, ...rightRoot, ...right, ...nose, ...leftRoot, ...keel, ...nose, ...keel, ...rightRoot, ...leftRoot, ...tail, ...keel, ...tail, ...rightRoot, ...keel,
  ], 3));
}

/** Around the die, never twice at the same distance, as a hand does. */
const circled = (count: number): Point[] => Array.from({ length: count + 1 }, (_, step) => {
  const angle = TAU * 0.3 + (step / count) * TAU * LAPS;
  const reach = 1.72 + Math.sin(angle * 1.3) * 0.13 + (step / count) * 0.22;
  return [Math.cos(angle) * reach * 1.08, Math.sin(angle) * reach];
});

const squaresOnce = once(paintSquares);

/** Full marks, and all that goes on at the back of the class. */
export const paper: Triumph = (theatre) => {
  const {
    sheet, strokes, swarm, thread, x: dieX, y: dieY,
  } = theatre;
  const fades = (seconds: number) => 1 - envelope(seconds, [2.7, 3.3, 8, 9]);
  sheet({ map: squaresOnce(), order: 1, z: 0.01 }, (seconds) => ({ width: 12.8 * pop(seconds / 0.4), turn: -0.06, opacity: 0.82 * fades(seconds) }));
  /** In the margin that has room for it. */
  const marginOf = ({ width, height }: Span) => ({ x: (dieX > width / 2 - 5 ? -1 : 1) * 3.1, y: (dieY > height / 2 - 4 ? -1 : 1) * 2.35 });
  thread(circled(120), { width: 0.13, color: RED }, (seconds) => ({ drawn: (seconds - 0.4) / 0.7, opacity: fades(seconds) }));
  strokes(MARK, { width: 0.125, color: RED, order: 4 }, (seconds, span) => ({ ...marginOf(span), drawn: (seconds - 1.2) / 0.85, opacity: fades(seconds) }));
  strokes(DOODLES, { width: 0.06, color: BIRO, order: 2 }, (seconds) => ({ drawn: (seconds - 0.45) / 1.9, opacity: 0.9 * fades(seconds) }));

  // What flies across a class when nobody is looking.
  addSolids(theatre, 9, {
    geometry: crumple(),
    matter: matterOf(theatre, {
      color: 0xf4f3ec, roughness: 0.9, envMapIntensity: 1, flatShading: true, emissive: 0x6a7090, emissiveIntensity: 0.16,
    }),
    isWide: true,
    order: 4,
  }, (index) => {
    const [side, start, lasts, high] = [index % 2 ? 1 : -1, 0.2 + index * 0.2, between(0.9, 1.3), between(4, 11)];
    const [from, to, land, size, spin] = [between(-0.3, 0.45), between(-0.42, 0.42), between(-0.1, 0.42), between(0.28, 0.46), between(5, 11)];
    return (piece, seconds, { width, height }) => {
      const age = seconds - start;
      const left = fades(seconds);
      if (age <= 0 || !left) return false;
      // Thrown, it bounces once, and rolls to a stop.
      const flown = Math.min(1, age / lasts);
      const rolled = 1 - Math.exp(-2.6 * Math.max(0, age - lasts));
      const bounce = Math.abs(Math.sin(Math.min(Math.PI, Math.max(0, age - lasts) * 7))) * 0.9;
      piece.position.set(side * (-width / 2 - 1 + flown * (width * (0.5 + land) + 1) + rolled * 1.4), (from + (to - from) * flown) * height, size * 0.8 + 4 * high * flown * (1 - flown) + bounce);
      piece.rotation.set(spin * flown + rolled * 3, index, side * (spin * 0.7 * flown + rolled * 2));
      piece.scale.setScalar(size * left);
      return true;
    };
  });
  // The bits left by the hole punch and the scissors.
  addSolids(theatre, 60, {
    geometry: new PlaneGeometry(0.2, 0.16), matter: matterOf(theatre, { side: DoubleSide, roughness: 0.8, envMapIntensity: 1.1 }), colors: [0xffffff, 0xf6f2dc, 0xbcd0ff, 0xffb6c4, 0xfff0a0], order: 3,
  }, (index) => {
    const [angle, speed, up, spin] = [around(index, 60), between(3, 11), between(3, 9), between(4, 12)];
    return (piece, seconds) => {
      const age = seconds - 0.3;
      const left = fades(seconds);
      const { x, y } = thrown({ angle, speed, drag: 2 }, age);
      const fallen = Math.max(0.03, 0.3 + up * age - 4.5 * age ** 2);
      if (age <= 0 || !left) return false;
      // Once on the sheet, they stay flat.
      const isDown = fallen <= 0.03;
      piece.position.set(x, y, fallen);
      piece.rotation.set(isDown ? 0 : spin * age, isDown ? 0 : spin * 0.7 * age, index + (isDown ? 0 : age));
      piece.scale.setScalar(left);
      return true;
    };
  });

  const planes = Array.from({ length: 6 }, (_, index) => ({
    start: 0.1 + index * 0.21, side: index % 2 ? -1 : 1, high: between(-0.34, 0.36), loop: between(0.32, 0.6), size: between(0.95, 1.4), ring: between(1, 1.7),
  }));
  /** Across the view, with one loop on the way. */
  const flight = (index: number, seconds: number, width: number, height: number): Point => {
    const {
      start, side, high, loop, ring,
    } = planes[index];
    const progress = (seconds - start) / 1.9;
    const spin = clamp01((progress - loop + 0.13) / 0.26) * TAU;
    return [side * ((progress - 0.5) * (width + 5) + Math.sin(spin) * ring), high * height + (1 - Math.cos(spin)) * ring + Math.sin(progress * 5) * 0.4];
  };
  const isFlying = (index: number, seconds: number) => seconds > planes[index].start && seconds < planes[index].start + 1.95;
  const dashes = 16;
  swarm(planes.length * dashes, {
    colors: [PENCIL], isWide: true, order: 3, z: 1.75,
  }, (piece) => {
    const [index, rank] = [Math.floor(piece / dashes), piece % dashes];
    return (seconds, { width, height }) => {
      // Each dash stays where it was drawn, until the next one takes its place.
      const then = Math.floor(seconds / 0.055 - rank) * 0.055 - 0.05;
      if (!isFlying(index, then)) return null;
      const [[x, y], [nextX, nextY]] = [flight(index, then, width, height), flight(index, then + 0.02, width, height)];
      return {
        x, y, turn: Math.atan2(nextY - y, nextX - x), width: 0.26 * (1 - rank / dashes), height: 0.05,
      };
    };
  }, fades);
  const headingAt = (index: number, seconds: number, { width, height }: Span) => {
    const [[x, y], [nextX, nextY]] = [flight(index, seconds, width, height), flight(index, seconds + 0.02, width, height)];
    return { x, y, turn: Math.atan2(nextY - y, nextX - x) };
  };
  // They fly above the sheet: the shadow says how high.
  swarm(planes.length, {
    map: paintSpot('8 10 30', 0.4), isWide: true, order: 2, z: 0.03,
  }, (index) => (seconds, span) => {
    if (!isFlying(index, seconds)) return null;
    const { x, y, turn } = headingAt(index, seconds, span);
    return {
      x: x + 0.35, y: y - 0.6, turn, width: planes[index].size * 1.25, height: planes[index].size * 0.8,
    };
  }, (seconds) => 0.5 * fades(seconds));
  addSolids(theatre, planes.length, {
    geometry: foldPlane(),
    matter: matterOf(theatre, {
      color: 0xf6f8ff, roughness: 0.85, envMapIntensity: 1.1, flatShading: true, side: DoubleSide, emissive: 0x7c8cc0, emissiveIntensity: 0.22,
    }),
    isWide: true,
    order: 5,
  }, (index) => (piece, seconds, span) => {
    const left = fades(seconds);
    if (!isFlying(index, seconds) || !left) return false;
    const { x, y, turn } = headingAt(index, seconds, span);
    // It leans into its turns.
    const later = headingAt(index, seconds + 0.05, span).turn;
    const bend = Math.atan2(Math.sin(later - turn), Math.cos(later - turn));
    piece.position.set(x, y, 2.1);
    piece.rotation.set(Math.max(-1, Math.min(1, -bend * 2.4)) + Math.sin(seconds * 5 + index) * 0.14, 0, turn, 'ZYX');
    piece.scale.setScalar(planes[index].size * left);
    return true;
  });
};
