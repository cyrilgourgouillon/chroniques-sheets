import {
  DoubleSide, Mesh, PlaneGeometry, Vector3,
} from 'three';
import {
  between, clamp01, easeOut, TAU,
} from '../criticalEffect';
import type { Point } from '../ribbons';
import { once, paintTexture } from '../textures';
import { addGrains, type Speck } from '../triumphs/grains';
import { bent, moved, RED } from '../triumphs/paper';
import { matterOf } from '../triumphs/solids';
import { ease } from '../triumphs/sky';
import { fitted, type Triumph } from '../triumphs/theatre';

/** The copy comes back with its mark, and as much red as ink can hold. Then it is not a copy any more, and it misses the basket. */
const [MARKS, SAYS, CROSSES, CRUMPLES, THROWS, RIM] = [0.25, 0.7, 1.12, 1.78, 2.12, 2.5];
const PAGE = 9.2;
/** The ball that it makes, with the die inside. */
const BALL = 1.3;

/** Letters of one stroke or two, on a grid of 10 by 14: whoever marks thirty copies does not apply themselves. */
const letters: Record<string, { wide: number; lines: Point[][] }> = {
  P: { wide: 8, lines: [bent([1, 0], [1.4, 5], [1.8, 10], [2, 14], [9, 15.5], [9, 7], [1.7, 6.6])] },
  S: { wide: 8, lines: [bent([7.4, 12], [5, 15.6], [0, 13], [2, 9], [3.4, 6.4], [8, 6.6], [6.8, 2.6], [5.6, -1], [1, -0.6], [0.4, 2.4])] },
  a: { wide: 7, lines: [bent([6, 6.6], [3, 9], [0, 6], [0.6, 2.6], [1.2, -1], [5, -0.4], [6, 6.4]), bent([6, 7], [5.4, 3], [5.6, 0.2], [7.4, 0.8])] },
  c: { wide: 6, lines: [bent([5.6, 6.4], [3, 9], [0, 6], [0.6, 2.6], [1.2, -0.8], [4.4, -0.4], [6, 1.4])] },
  e: { wide: 6, lines: [bent([0.6, 3.6], [3, 3.4], [6, 5], [5, 7], [3.6, 9], [0, 6.6], [0.6, 2.8], [1.2, -0.8], [4.6, -0.4], [6.2, 1.6])] },
  f: { wide: 5, lines: [bent([6, 12.6], [4.6, 15], [2.6, 13], [2.6, 9], [2.6, 5], [2.4, 0], [1.4, -3]), [[0.4, 7.4], [5, 7.8]]] },
  i: { wide: 3.4, lines: [bent([1.4, 7.4], [1, 4], [1, 0.2], [3, 0.6]), [[1.7, 10.6], [1.9, 11.2]]] },
  l: { wide: 3.6, lines: [bent([1.8, 14], [1.4, 8], [0.6, -0.4], [3.2, 0.6])] },
  m: { wide: 10, lines: [bent([0.8, 7.6], [1, 5], [0.8, 3], [0.6, 0]), bent([0.8, 5], [2.4, 9.4], [4.8, 8.6], [4.8, 0.2]), bent([4.9, 5], [6.4, 9.4], [9, 8.6], [9, 0.4])] },
  r: { wide: 5.4, lines: [bent([1, 7.6], [1.2, 5], [1, 3], [0.8, 0]), bent([1, 4.8], [2, 7.6], [3.6, 8.6], [5.4, 7.2])] },
  s: { wide: 5.4, lines: [bent([4.8, 6.8], [3, 9], [0, 7.4], [1.6, 5.2], [2.8, 3.6], [5.6, 4], [4.4, 1.4], [3.4, -0.8], [1, 0], [0.2, 1.4])] },
  t: { wide: 4.6, lines: [bent([2.4, 12], [2, 7], [1.4, -1], [4.6, 0.8]), [[0.2, 8], [4.8, 8.6]]] },
  u: { wide: 7, lines: [bent([0.8, 7.4], [0.4, 3], [0.4, -0.6], [3, 0], [5, 0.6], [5.6, 4], [5.8, 7.4]), bent([5.8, 7.4], [5.4, 3], [5.8, 0], [7.2, 0.6])] },
  x: { wide: 6.4, lines: [[[0.6, 7.4], [5.8, 0.2]], [[5.6, 7.6], [0.4, 0]]] },
  '!': { wide: 3, lines: [bent([2.6, 14], [2.2, 10], [1.8, 7], [1.5, 4]), [[1.2, 0.4], [1.3, 0.9]]] },
  ' ': { wide: 4.6, lines: [] },
};
/** A line of writing around a point, a little uphill. */
const written = (words: string, x: number, y: number, size: number, turn = 0.07): Point[][] => {
  const wide = [...words].reduce((sum, letter) => sum + letters[letter].wide + 1.1, 0);
  let left = -wide / 2;
  return [...words].flatMap((letter) => {
    const own = letters[letter].lines.map((line) => moved(line.map(([a, b]): Point => [a + left, b - 5]), x, y, size, turn));
    left += letters[letter].wide + 1.1;
    return own;
  });
};
/** One out of twenty, in a circle that has been gone over twice. */
const MARK: Point[][] = [
  ...[
    bent([-58, 22], [-50, 28], [-44, 38], [-42, 46], [-43, 20], [-45, -10], [-46, -36]),
    bent([4, 48], [-4, 20], [-14, -14], [-24, -44]),
    bent([22, 22], [24, 46], [54, 44], [50, 18], [47, 0], [30, -14], [19, -32], [30, -27], [42, -34], [55, -29]),
    bent([80, 38], [56, 40], [56, -34], [77, -33], [98, -32], [98, 36], [76, 37]),
  ].map((line) => moved(line, -2.45, 2.75, 0.0165, 0.1)),
  Array.from({ length: 70 }, (_, step): Point => {
    const angle = 2.2 + (step / 69) * TAU * 1.7;
    const reach = 1 + 0.05 * Math.sin(angle * 1.7) + step * 0.0012;
    return [-2.12 + Math.cos(angle) * 1.75 * reach, 2.78 + Math.sin(angle) * 1.08 * reach];
  }),
];
const remarkOf = (isFrench: boolean): Point[][] => [
  ...written(isFrench ? 'Peut mieux faire !' : 'See me after class !', 0.25, -2.75, isFrench ? 0.057 : 0.05),
  bent([-2.8, -3.68], [-1, -3.4], [1.4, -3.4], [3.3, -3.3]),
];

/** All that was wrong. It adds up. */
const zigzag = (x: number, y: number, wide: number, turn: number): Point[] => moved(Array.from({ length: 15 }, (_, step): Point => [(step / 14 - 0.5) * wide, step % 2 ? 0.13 : -0.13]), x, y, 1, turn);
const FAULTS: Point[][] = [
  [[1.3, 3.5], [2.7, 2.1]], [[2.75, 3.45], [1.25, 2.2]],
  zigzag(-2.4, 0.75, 2.6, 0.05), zigzag(2.5, 0.35, 2.2, -0.08),
  [[2, 1.3], [3.1, 0.55]], [[3.05, 1.35], [2.05, 0.5]],
  bent([-3.4, -0.5], [-3.6, 0.5], [-2, 0.6], [-2.2, -0.4], [-2.3, -0.9], [-2.8, -0.8], [-2.8, -1.4]), [[-2.8, -1.75], [-2.78, -1.68]],
  bent([-1.6, -0.6], [-1.6, -1], [-1.55, -1.2], [-1.55, -1.45]), [[-1.54, -1.78], [-1.53, -1.7]],
  Array.from({ length: 40 }, (_, step): Point => [2.5 + Math.cos(step * 0.36) * (0.95 + step * 0.004), -1.3 + Math.sin(step * 0.36) * (0.5 + step * 0.003)]),
];
/** A basket, drawn with a pencil by whoever was bored: its rim, its sides, and the wire between them. */
const BASKET: Point[][] = [
  Array.from({ length: 30 }, (_, step): Point => [Math.cos((step / 29) * TAU), 1 + Math.sin((step / 29) * TAU) * 0.24]),
  [[-1, 0.98], [-0.84, 0], [-0.7, -1.05]], [[1, 0.98], [0.84, 0], [0.7, -1.05]],
  Array.from({ length: 14 }, (_, step): Point => [-Math.cos((step / 13) * Math.PI) * 0.7, -1.05 - Math.sin((step / 13) * Math.PI) * 0.17]),
  ...[-0.6, -0.2, 0.2, 0.6].map((x): Point[] => [[x * 0.98, 0.8 - Math.abs(0.05 / (Math.abs(x) + 0.3))], [x * 0.7, -1.18]]),
  Array.from({ length: 14 }, (_, step): Point => [-Math.cos((step / 13) * Math.PI) * 0.86, 0.05 - Math.sin((step / 13) * Math.PI) * 0.2]),
];
const PLACE: Point = [3.25, -1.7];
const INK = /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  float gone = (1. - exp(-5. * age)) / 5.;
  vec2 way = vec2(cos(own.x), sin(own.x)) * own.y;
  at.xy += way * gone - vec2(0., own.z * age * age);
  trail = way * exp(-5. * age) * .05;
  size *= smoothstep(0., .03, age) * max(0., 1. - max(0., age - own.w) / .2);
  light = vec4(1., 1., 1., 1.);
}`;

/** The sheet, with what has been written on it since. */
const paintPage = (lines: readonly Point[][]) => paintTexture(1024, (context, radius) => {
  context.fillStyle = '#f6f4ec';
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
  for (let square = 0; square <= 36; square += 1) {
    const place = -radius + (square * radius * 2) / 36;
    context.fillStyle = square % 4 ? 'rgb(88 132 220 / 0.38)' : 'rgb(70 108 206 / 0.72)';
    context.fillRect(place - 1, -radius, 2, radius * 2);
    context.fillRect(-radius, place - 1, radius * 2, 2);
  }
  context.fillStyle = 'rgb(226 60 80 / 0.75)';
  context.fillRect(-radius * 0.845, -radius, 3, radius * 2);
  // The holes of the binder.
  context.globalCompositeOperation = 'destination-out';
  for (const place of [-0.62, 0, 0.62]) {
    context.beginPath();
    context.arc(-radius * 0.925, place * radius, radius * 0.022, 0, TAU);
    context.fill();
  }
  context.globalCompositeOperation = 'source-over';
  context.strokeStyle = `#${RED.toString(16)}`;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.lineWidth = (0.1 / PAGE) * radius * 2;
  const share = (radius * 2) / PAGE;
  lines.forEach((line) => {
    context.beginPath();
    line.forEach(([x, y]) => context.lineTo(x * share, -y * share));
    context.stroke();
  });
});
const blankOnce = once(() => paintPage([]));

/** Always the same for the same point: the sides that share it stay together. */
const dentAt = (x: number, y: number) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

export const badMark: Triumph = (theatre) => {
  theatre.lasts(3.45);
  const remark = remarkOf(theatre.isFrench);
  const shareOf = (span: Parameters<typeof fitted>[1]) => fitted(PAGE, span) / PAGE;
  theatre.lead((seconds) => ({
    lift: 0.8 * Math.sin(clamp01(seconds / 0.5) * Math.PI), turn: 0, isGone: seconds > THROWS - 0.08,
  }));
  // Each cross is a blow.
  theatre.strike({ at: MARKS + 0.42, shake: 0.05 }, { at: CROSSES + 0.05, shake: 0.09 }, { at: CROSSES + 0.3, shake: 0.09 }, { at: CRUMPLES, shake: 0.08 }, { at: RIM, shake: 0.07 });
  const TILT = -0.05;
  const [blank, full] = [blankOnce(), paintPage([...MARK, ...remark, ...FAULTS])];
  const side = 26;
  const sheet = new PlaneGeometry(PAGE, PAGE, side, side);
  const corners = sheet.getAttribute('position');
  const flat = Array.from({ length: corners.count }, (_, index): Point => [corners.getX(index), corners.getY(index)]);
  /** Where each point of the sheet is once it is a ball: its middle under the die, its corners over it. */
  const balled = flat.map(([x, y]) => {
    const away = Math.max(Math.abs(x), Math.abs(y)) / (PAGE / 2);
    const angle = Math.atan2(y, x);
    const over = away * Math.PI * 0.96;
    const reach = BALL * (0.8 + 0.26 * dentAt(Math.round(x * 2.6), Math.round(y * 2.6)));
    return new Vector3(Math.sin(over) * Math.cos(angle) * reach, Math.sin(over) * Math.sin(angle) * reach, -Math.cos(over) * reach);
  });
  const paper = matterOf(theatre, {
    map: blank, side: DoubleSide, roughness: 0.94, envMapIntensity: 0.85, flatShading: true, emissive: 0xffffff, emissiveMap: blank, emissiveIntensity: 0.3, transparent: true,
  });
  const page = new Mesh(sheet, paper);
  page.frustumCulled = false;
  /** Thrown towards the basket, on the side where there is room for one. It hits the rim, and falls where it should not. */
  const wayOut = theatre.x > 0 ? -1 : 1;
  const flightAt = (seconds: number) => {
    const flown = clamp01((seconds - THROWS) / (RIM - THROWS));
    const age = Math.max(0, seconds - RIM);
    const fallen = clamp01(age / 0.3);
    const rolled = easeOut((age - 0.3) / 0.35);
    const hop = age > 0.3 ? Math.abs(Math.sin((age - 0.3) * 13)) * Math.exp(-9 * (age - 0.3)) * 0.5 * (1 - clamp01((age - 0.3) / 0.6)) : 0;
    return {
      x: wayOut * ((PLACE[0] - 0.55) * flown - 0.95 * fallen - 0.45 * rolled), y: 1.9 * Math.sin(flown * Math.PI * 0.8) + (PLACE[1] + 1.75 - 1.9 * Math.sin(Math.PI * 0.8)) * flown + (0.9 * Math.sin(fallen * Math.PI * 0.6) - 3.05 * fallen ** 2) + hop, turned: flown * 4 - fallen * 2.4 - rolled * 1.1, size: 1 - 0.42 * flown,
    };
  };
  theatre.put(page, { order: 1, z: 0 }, [sheet, paper, blank, full], (seconds, span) => {
    const isFull = seconds >= CRUMPLES;
    if (isFull !== (paper.map === full)) Object.assign(paper, { map: isFull ? full : blank, emissiveMap: isFull ? full : blank });
    const share = shareOf(span);
    const [come, {
      x, y, turned, size,
    }] = [easeOut(seconds / 0.3), flightAt(seconds)];
    const crumpled = (seconds - CRUMPLES) / (THROWS - CRUMPLES);
    flat.forEach(([left, up], index) => {
      const away = Math.max(Math.abs(left), Math.abs(up)) / (PAGE / 2);
      // The hand takes it by its edges.
      const folded = ease(crumpled * 1.5 - (1 - away) * 0.5);
      const { x: ballX, y: ballY, z: ballZ } = balled[index];
      const crease = Math.sin(folded * Math.PI) * (dentAt(left, up) - 0.35) * 1.5;
      corners.setXYZ(index, left * share + (ballX - left * share) * folded, up * share + (ballY - up * share) * folded, (0.02 - BALL * 0.86) * (1 - folded) + ballZ * folded + crease + folded * (1 - folded) * 5);
    });
    corners.needsUpdate = true;
    page.position.set(theatre.x + x, theatre.y + y, BALL * 0.86);
    page.rotation.set(0, wayOut * turned * 0.6, TILT * (1 - clamp01(crumpled)) - 0.3 * (1 - come) - wayOut * turned * 0.5);
    page.scale.setScalar((0.4 + 0.6 * come) * size);
    paper.opacity = clamp01(seconds / 0.15);
  });
  for (const [lines, from, lasts] of [[MARK, MARKS, 0.42], [remark, SAYS, 0.42], [FAULTS, CROSSES, 0.56]] as const) {
    theatre.strokes([...lines], {
      width: 0.1, color: RED, order: 3, z: 0.05,
    }, (seconds, span) => ({
      drawn: (seconds - from) / lasts, opacity: seconds < CRUMPLES ? 1 : 0, size: shareOf(span), turn: TILT,
    }));
  }
  // The red goes everywhere: a drop for each stroke, and more when it is angry.
  const TIPS: readonly (readonly [number, number, number])[] = [[-2.1, 2.8, MARKS + 0.42], [2, 2.8, CROSSES + 0.05], [2.55, 0.9, CROSSES + 0.3], [-2.4, -0.9, CROSSES + 0.4], [0.3, -3.4, SAYS + 0.42]];
  addGrains(theatre, TIPS.flatMap(([left, up, at]) => Array.from({ length: 34 }, (_, index): Speck => ({
    from: [left, up, 0.2], start: at + between(0, 0.05), own: [between(0, TAU), between(3, 16), index % 3 ? 0 : between(1, 4), Math.max(0.12, CRUMPLES - at)], tone: [0xe0263e, 0xc01830, 0xff4a5e][index % 3], size: between(0.06, 0.24),
  }))), { flight: INK, until: CRUMPLES + 0.3, order: 4 });
  // Crumpled, it lets go of its squares, and of what had been rubbed out.
  addGrains(theatre, Array.from({ length: 170 }, (_, index): Speck => ({
    from: [between(-2, 2), between(-2, 2), 1.4], start: CRUMPLES + between(0.05, 0.3), own: [between(0, TAU), between(4, 17), between(2, 6), between(0.15, 0.5)], tone: [0xf6f4ec, 0xffffff, 0x8fb0ec, 0xf08a9a][index % 4], size: between(0.08, 0.22),
  })), {
    flight: INK, until: CRUMPLES + 1.2, isChip: true, order: 5,
  });

  const pencil = { color: 0xe8ecf5, width: 0.075, z: 0.02 };
  const small = (span: Parameters<typeof fitted>[1]) => Math.min(1, (span.width / 2 - 0.3) / (PLACE[0] + 1.1));
  theatre.strokes(BASKET, { ...pencil, order: 0 }, (seconds, span) => {
    // It sways when it is hit, for nothing.
    const age = seconds - RIM;
    return {
      drawn: (seconds - CRUMPLES + 0.1) / 0.42, x: wayOut * PLACE[0] * small(span), y: PLACE[1], size: 1.08 * small(span), turn: age > 0 ? -wayOut * 0.16 * Math.sin(age * 19) * Math.exp(-4.5 * age) * (1 - clamp01(age / 0.9)) : 0,
    };
  });
  // The way that it goes, in dashes, as for the planes of a better day.
  const dashes = 15;
  theatre.swarm(dashes, { colors: [0xe8ecf5], order: 0, z: 0.03 }, (index) => {
    const at = THROWS + ((index + 0.5) / dashes) * (RIM - THROWS + 0.26);
    const [now, next] = [flightAt(at), flightAt(at + 0.01)];
    return (seconds, span) => (seconds > at + 0.06 ? {
      x: now.x * small(span), y: now.y, turn: Math.atan2(next.y - now.y, next.x - now.x), width: 0.26, height: 0.055,
    } : null);
  });
};
