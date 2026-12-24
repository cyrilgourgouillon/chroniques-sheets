import {
  between, clamp01, envelope, TAU,
} from '../criticalEffect';
import { CAMERA_HEIGHT } from '../diceStage';
import { paintTexture } from '../textures';
import { paintSpot } from './props';
import { around, type Span, type Theatre } from './theatre';

/** From 0 to 1, slow at both ends. */
export const ease = (share: number) => {
  const way = clamp01(share);
  return way * way * (3 - 2 * way);
};

/** The stars that daylight was hiding. */
export function addStars({ swarm }: Theatre, count: number, light: (seconds: number) => number) {
  swarm(count, {
    map: paintSpot('236 240 255', 0.32), additive: true, isWide: true, order: 0, z: 0.004,
  }, () => {
    const [left, top, size, pace] = [between(-0.5, 0.5), between(-0.5, 0.5), between(0.06, 0.24), between(2, 6)];
    return (seconds, { width, height }) => ({ x: left * width, y: top * height, width: size * (0.72 + Math.sin(seconds * pace + left * 40) * 0.28) });
  }, light);
}

/** By how much something at this height has to give way, to be seen where it would be on the table. */
export const lowered = (z: number, { width, height }: Span) => 1 - z / (Math.max(width, height) * CAMERA_HEIGHT);

const BATS_FLY = 1.95;
/** Drawn with the wings spread. */
const paintBat = () => paintTexture(128, (context, radius) => {
  context.scale(radius / 100, radius / 100);
  context.fillStyle = '#050106';
  context.beginPath();
  ([[0, -14], [7, -28], [11, -14], [30, -26], [62, -30], [98, -8], [74, -6], [66, 14], [46, 2], [34, 20], [18, 8], [0, 30], [-18, 8], [-34, 20], [-46, 2], [-66, 14], [-74, -6], [-98, -8], [-62, -30], [-30, -26], [-11, -14], [-7, -28]] as const).forEach(([x, y]) => context.lineTo(x, y));
  context.fill();
});

/** They cross the moon, and beat their wings. */
export function addBats({ swarm }: Theatre, count: number, from: number) {
  swarm(count, { map: paintBat(), order: 5, z: 0.03 }, (index) => {
    const [high, size, pace, late, sway] = [between(-2.4, 2.8), between(0.5, 1.15), between(13, 20), (index / count) * 0.5 + between(0, 0.15), between(0, TAU)];
    const way = index % 3 ? 1 : -1;
    return (seconds) => {
      const age = (seconds - from - late) / (BATS_FLY - late * 0.6);
      if (age <= 0 || age >= 1) return null;
      const shown = envelope(age, [0, 0.12, 0.82, 1]);
      return {
        x: way * (age * 13 - 6.5), y: high + Math.sin(sway + age * 9) * 0.5 + age * 0.9, turn: way * 0.12 + Math.sin(sway + age * 9) * 0.12, width: size * shown, height: size * shown * (0.45 + 0.55 * Math.abs(Math.sin(seconds * pace + sway))),
      };
    };
  });
}

/** Specks that hang in the light, and drift down. */
export function addAsh({ swarm }: Theatre, count: number, colors: number[], light: (seconds: number) => number) {
  swarm(count, {
    map: paintSpot('255 255 255', 0.3), colors, additive: true, order: 6, z: 0.6,
  }, (index) => {
    const [angle, away, size, fall, sway] = [around(index, count), between(1.2, 6.4), between(0.07, 0.22), between(0.3, 1.1), between(0, TAU)];
    return (seconds) => ({ x: Math.cos(angle) * away + Math.sin(sway + seconds * 1.6) * 0.3, y: Math.sin(angle) * away + 1.2 - fall * seconds, width: size * (0.7 + 0.3 * Math.sin(seconds * 4 + sway)) });
  }, light);
}
