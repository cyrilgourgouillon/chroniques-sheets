import {
  DoubleSide, Mesh, PlaneGeometry, Vector3,
} from 'three';
import {
  between, clamp01, easeOut, TAU,
} from '../criticalEffect';
import type { Point } from '../ribbons';
import { once, paintTexture } from '../textures';
import { bent, moved, RED } from '../triumphs/paper';
import { matterOf } from '../triumphs/solids';
import { ease } from '../triumphs/sky';
import { fitted, type Triumph } from '../triumphs/theatre';
import { paintShade } from './mishaps';

/** The copy comes back with its mark, then it is not a copy any more. */
const [MARKS, SAYS, CRUMPLES, THROWS] = [0.35, 1.02, 2, 2.42];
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
  theatre.lasts(3.15);
  const remark = remarkOf(theatre.isFrench);
  const shareOf = (span: Parameters<typeof fitted>[1]) => fitted(PAGE, span) / PAGE;
  theatre.lead((seconds) => ({
    lift: 0.8 * Math.sin(clamp01(seconds / 0.5) * Math.PI), turn: 0, isGone: seconds > THROWS - 0.08,
  }));
  theatre.strike({ at: CRUMPLES, shake: 0.03 }, { at: THROWS + 0.42, shake: 0.05 });
  const TILT = -0.05;
  const [blank, full] = [blankOnce(), paintPage([...MARK, ...remark])];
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
  /** Thrown towards the basket, on the side where there is room for one. */
  const wayOut = theatre.x > 0 ? -1 : 1;
  const flightAt = (seconds: number) => {
    const age = Math.max(0, seconds - THROWS);
    const flown = clamp01(age / 0.42);
    const rolled = easeOut((age - 0.42) / 0.4);
    const hop = age > 0.42 ? Math.max(0, Math.sin(Math.min(Math.PI, (age - 0.42) * 13))) * 0.28 : 0;
    return { x: wayOut * (2.5 * flown + 0.55 * rolled), high: 4 * flown * (1 - flown) * 2 + hop, turned: flown * 3.4 + rolled * 0.9 };
  };
  theatre.put(page, { order: 1, z: 0 }, [sheet, paper, blank, full], (seconds, span) => {
    const isFull = seconds >= CRUMPLES;
    if (isFull !== (paper.map === full)) Object.assign(paper, { map: isFull ? full : blank, emissiveMap: isFull ? full : blank });
    const share = shareOf(span);
    const [come, { x, high, turned }] = [easeOut(seconds / 0.35), flightAt(seconds)];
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
    page.position.set(theatre.x + x, theatre.y, BALL * 0.86 + high);
    page.rotation.set(0, wayOut * turned, TILT * (1 - clamp01(crumpled)) - 0.3 * (1 - come));
    page.scale.setScalar(0.4 + 0.6 * come);
    paper.opacity = clamp01(seconds / 0.15);
  });
  theatre.sheet({ map: paintShade(0.6), order: 0, z: 0.008 }, (seconds) => {
    const { x, high } = flightAt(seconds);
    return seconds > CRUMPLES + 0.2 ? {
      x: x + 0.2 + high * 0.1, y: -0.25 - high * 0.1, width: 4.2, opacity: ease((seconds - CRUMPLES - 0.2) / 0.2) * (1 - 0.12 * high),
    } : null;
  });
  for (const [lines, from, lasts] of [[MARK, MARKS, 0.62], [remark, SAYS, 0.78]] as const) {
    theatre.strokes([...lines], {
      width: 0.1, color: RED, order: 3, z: 0.05,
    }, (seconds, span) => ({
      drawn: (seconds - from) / lasts, opacity: seconds < CRUMPLES ? 1 : 0, size: shareOf(span), turn: TILT,
    }));
  }
  // What was rubbed out, blown away.
  theatre.swarm(18, { colors: [0xe8b0c0, 0xd890a4], order: 4, z: 0.6 }, (index) => {
    const [angle, speed, size] = [between(0, TAU), between(1.5, 5), between(0.05, 0.13)];
    return (seconds) => {
      const age = seconds - CRUMPLES;
      const left = 1 - age / 0.7;
      return age > 0 && left > 0 ? {
        x: Math.cos(angle) * (1 + speed * age), y: Math.sin(angle) * (1 + speed * age) - age ** 2 * 3, turn: index + age * 6, width: size * left, height: size * 0.45 * left,
      } : null;
    };
  });
};
