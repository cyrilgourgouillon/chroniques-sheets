import type { Texture } from 'three';
import {
  between, easeOut, envelope, TAU,
} from '../criticalEffect';
import { paintDisc, paintTexture } from '../textures';
import { fitted, STAGE, type Theatre } from './theatre';

/** The air itself is pushed away: thin, bright, and gone at once. */
export function addShockwave({ sheet }: Theatre, {
  at, light, reach = 26, lasts = 0.55, strength = 1,
}: { at: number; light: string; reach?: number; lasts?: number; strength?: number }) {
  const front = paintDisc(512, [[0.62, `rgb(${light} / 0)`], [0.86, `rgb(${light} / 0.22)`], [0.955, `rgb(${light} / 0.95)`], [0.972, 'rgb(255 255 255)'], [0.99, `rgb(${light} / 0.4)`], [1, `rgb(${light} / 0)`]]);
  sheet({
    map: front, additive: true, order: 6, z: 0.6,
  }, (seconds) => {
    const progress = (seconds - at) / lasts;
    // It is gone before it takes the whole screen.
    return progress > 0 && progress < 1 ? { width: 1.6 + easeOut(progress) * Math.min(reach, STAGE), opacity: strength * (1 - progress) ** 1.2 } : null;
  });
}

type Stroke = readonly (readonly [x: number, y: number])[];
/** A few old letters, each in one or two strokes, on a grid of two by three. */
const RUNES: readonly (readonly Stroke[])[] = [
  [[[0, 3], [0, 0], [2, 1]], [[0, 1.3], [2, 2.3]]],
  [[[0, 3], [0, 0], [2, 0.9], [2, 3]]],
  [[[0, 0], [0, 3]], [[0, 0.6], [1.6, 1.5], [0, 2.4]]],
  [[[0, 3], [0, 0], [1.6, 0.8], [0, 1.6], [1.8, 3]]],
  [[[2, 0], [0, 1.5], [2, 3]]],
  [[[0, 0], [2, 3]], [[2, 0], [0, 3]]],
  [[[0, 0], [0, 3]], [[2, 0], [2, 3]], [[0, 1], [2, 2]]],
  [[[1, 0], [1, 3]], [[0, 1], [1, 0], [2, 1]]],
  [[[0, 0], [2, 1.5], [0, 3]], [[2, 0], [2, 3]]],
  [[[1, 3], [1, 1.2]], [[0, 0], [1, 1.2], [2, 0]]],
];

/** One of these letters, in the units of its grid. */
const drawRune = (context: CanvasRenderingContext2D, letter: number) => RUNES[letter % RUNES.length].forEach((stroke) => {
  context.beginPath();
  stroke.forEach(([x, y]) => context.lineTo(x, y));
  context.stroke();
});

/** The same letters, on a band that goes round something: its two ends meet. */
export const paintRuneBand = (light: string, letters = 26) => paintTexture(2048, (context, radius) => {
  const pen = context;
  Object.assign(pen, {
    strokeStyle: `rgb(${light})`, shadowColor: `rgb(${light})`, shadowBlur: 12, lineCap: 'round', lineJoin: 'round',
  });
  for (const [y, width] of [[-54, 5], [-45, 2], [45, 2], [54, 5]]) {
    pen.lineWidth = width;
    pen.beginPath();
    pen.moveTo(-radius, y);
    pen.lineTo(radius, y);
    pen.stroke();
  }
  for (let letter = 0; letter < letters; letter += 1) {
    pen.save();
    pen.translate(-radius + ((letter + 0.5) / letters) * radius * 2 - 18, -30);
    pen.scale(18, 20);
    pen.lineWidth = 0.32;
    drawRune(pen, letter * 3 + 1);
    pen.restore();
  }
}, 128);

/** A small circle for each branch of the star, with a letter in its middle. */
export const paintSeal = (light: string) => paintTexture(256, (context, radius) => {
  const pen = context;
  Object.assign(pen, {
    strokeStyle: `rgb(${light})`, shadowColor: `rgb(${light})`, shadowBlur: radius * 0.1, lineJoin: 'round', lineCap: 'round',
  });
  for (const [reach, width] of [[0.88, 0.035], [0.78, 0.015], [0.42, 0.02]]) {
    pen.lineWidth = radius * width;
    pen.beginPath();
    pen.arc(0, 0, radius * reach, 0, TAU);
    pen.stroke();
  }
  pen.lineWidth = radius * 0.02;
  // The same star as the large one.
  pen.beginPath();
  for (let corner = 0; corner <= 7; corner += 1) pen.lineTo(Math.cos(((corner * 3) / 7) * TAU) * radius * 0.78, Math.sin(((corner * 3) / 7) * TAU) * radius * 0.78);
  pen.stroke();
  pen.translate(-radius * 0.14, -radius * 0.23);
  pen.scale(radius * 0.14, radius * 0.155);
  pen.lineWidth = 0.4;
  drawRune(pen, 3);
});

/** What is traced on the ground before calling somebody: letters between two circles. */
export const paintRunes = (light: string) => paintTexture(1024, (context, radius) => {
  context.strokeStyle = `rgb(${light})`;
  context.shadowColor = `rgb(${light})`;
  context.shadowBlur = radius * 0.03;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  for (const [reach, width] of [[0.95, 0.007], [0.92, 0.003], [0.76, 0.005]]) {
    context.lineWidth = radius * width;
    context.beginPath();
    context.arc(0, 0, radius * reach, 0, TAU);
    context.stroke();
  }
  const letters = 30;
  for (let letter = 0; letter < letters; letter += 1) {
    context.save();
    context.rotate((letter / letters) * TAU);
    context.translate(-radius * 0.03, -radius * 0.895);
    context.scale(radius * 0.03, radius * 0.036);
    context.lineWidth = 0.3;
    drawRune(context, letter * 7);
    context.restore();
  }
});

/** The star inside of it, in one line that never lifts. */
export const paintStar = (light: string, points = 7, step = 3) => paintTexture(512, (context, radius) => {
  context.strokeStyle = `rgb(${light})`;
  context.shadowColor = `rgb(${light})`;
  context.shadowBlur = radius * 0.04;
  context.lineWidth = radius * 0.012;
  context.lineJoin = 'round';
  context.beginPath();
  for (let point = 0; point <= points; point += 1) context.lineTo(Math.cos((point * step * TAU) / points) * radius * 0.93, Math.sin((point * step * TAU) / points) * radius * 0.93);
  context.stroke();
  context.beginPath();
  context.arc(0, 0, radius * 0.93, 0, TAU);
  context.stroke();
});

/** Traces the circle under the die, its two halves turning against each other. */
export function addCircle({ sheet }: Theatre, {
  runes, star, size, from, to, strength = 1,
}: { runes: Texture; star: Texture; size: number; from: number; to: number; strength?: number }) {
  const lit = (seconds: number) => strength * envelope(seconds, [from, from + 0.35, to - 0.4, to]) * (0.86 + 0.14 * Math.sin(seconds * 9));
  sheet({
    map: runes, additive: true, order: 0, z: 0.006,
  }, (seconds, span) => ({ width: fitted(size, span) * (0.7 + 0.3 * easeOut((seconds - from) / 0.6)), turn: seconds * 0.32, opacity: lit(seconds) }));
  sheet({
    map: star, additive: true, order: 0, z: 0.007,
  }, (seconds, span) => ({ width: fitted(size, span) * 0.77 * (0.7 + 0.3 * easeOut((seconds - from) / 0.6)), turn: -seconds * 0.22, opacity: lit(seconds) * 0.6 }));
}

/** A small flame that nothing feeds: its foot is down. */
const paintWisp = (light: string) => paintTexture(64, (context, radius) => {
  for (const [share, alpha] of [[1, 0.35], [0.68, 0.6], [0.36, 1]]) {
    const foot = radius * (0.92 - (1 - share) * 0.3);
    context.fillStyle = share < 0.4 ? 'rgb(255 255 255 / 0.95)' : `rgb(${light} / ${alpha})`;
    context.beginPath();
    context.moveTo(0, foot - radius * 1.8 * share);
    context.bezierCurveTo(radius * 0.1 * share, foot - radius * 1.1 * share, radius * 0.56 * share, foot - radius * 0.8 * share, radius * 0.42 * share, foot - radius * 0.3 * share);
    context.bezierCurveTo(radius * 0.3 * share, foot, -radius * 0.3 * share, foot, -radius * 0.42 * share, foot - radius * 0.3 * share);
    context.bezierCurveTo(-radius * 0.56 * share, foot - radius * 0.8 * share, -radius * 0.1 * share, foot - radius * 1.1 * share, 0, foot - radius * 1.8 * share);
    context.fill();
  }
});

/** Candles, or what burns in their place, on the letters of a circle as wide as `circle`. */
export function addWisps({ swarm }: Theatre, count: number, {
  light, circle, from, to, size = 0.8, turning = 0,
}: { light: string; circle: number; from: number; to: number; size?: number; turning?: number }) {
  swarm(count, {
    map: paintWisp(light), additive: true, order: 3, z: 0.4,
  }, (index) => {
    const [first, start, pace] = [(index / count) * TAU + TAU / 4, from + (index / count) * 0.4, between(9, 15)];
    return (seconds, span) => {
      const reach = fitted(circle, span) * 0.43;
      const left = envelope(seconds, [start, start + 0.16, to - 0.3, to]);
      if (!left) return null;
      const angle = first + turning * seconds;
      const high = size * left * (1 + Math.sin(seconds * pace + index * 2) * 0.14);
      return {
        x: Math.cos(angle) * reach, y: Math.sin(angle) * reach + high * 0.4, turn: Math.sin(seconds * 6 + index) * 0.12, width: size * left * 0.72, height: high * 1.25,
      };
    };
  });
}

/** Mist that hangs over the table, one large puff over another. */
export function addMist({ swarm }: Theatre, count: number, {
  light, reach: [near, far], from, to, strength, size: [small, large] = [2.4, 4.6], map = paintDisc(128, [[0, `rgb(${light} / 0.7)`], [0.4, `rgb(${light} / 0.32)`], [1, `rgb(${light} / 0)`]]),
}: { light: string; reach: [number, number]; from: number; to: number; strength: number; size?: [number, number]; map?: Texture }) {
  swarm(count, {
    map, additive: true, order: 1, z: 0.02,
  }, (index) => {
    const [angle, away, own, drift] = [index * 2.39996, between(near, far), between(small, large), between(0.12, 0.4) * (index % 2 ? 1 : -1)];
    return (seconds) => ({ x: Math.cos(angle + drift * seconds) * away, y: Math.sin(angle + drift * seconds) * away, width: own * (0.8 + seconds * 0.12) });
  }, (seconds) => strength * envelope(seconds, [from, from + 0.5, to - 0.6, to]));
}
