import {
  between, easeOut, envelope, TAU,
} from '../criticalEffect';
import { EMBLEMS } from '../emblems';
import { paintDisc, paintTexture } from '../textures';
import type { DiceSetId } from '../../model/diceSets';
import {
  around, thrown, type Theatre,
} from './theatre';

/** A path drawn on the grid of 48 of the emblems, over the whole texture. */
export const paintEmblem = (set: DiceSetId, color: string, size = 64) => paintTexture(size, (context) => {
  const { path, pen } = EMBLEMS[set];
  const share = size / 52;
  context.scale(share, share);
  context.translate(-24, -24);
  context.fillStyle = color;
  context.strokeStyle = color;
  context.lineWidth = pen ?? 0;
  context.lineCap = 'round';
  if (pen) context.stroke(new Path2D(path));
  else context.fill(new Path2D(path), 'evenodd');
});

/** Soft, and gone at the edge. */
export const paintSpot = (light: string, core = 0.2) => paintDisc(64, [[0, `rgb(${light})`], [core, `rgb(${light} / 0.75)`], [1, `rgb(${light} / 0)`]]);

/** A four-pointed star. */
export const paintGlint = (color = '#fff8e0') => paintTexture(64, (context, radius) => {
  context.fillStyle = color;
  context.beginPath();
  for (let point = 0; point < 8; point += 1) {
    const reach = point % 2 === 0 ? radius : radius * 0.13;
    context.lineTo(Math.cos((point / 8) * TAU) * reach, Math.sin((point / 8) * TAU) * reach);
  }
  context.fill();
});

/** A sunburst of uneven beams, brighter near the die. One light for all of them, or one each. */
const paintRays = (beams: number, lights: readonly string[]) => paintTexture(512, (context, radius) => {
  for (let beam = 0; beam < beams; beam += 1) {
    const angle = (beam / beams) * TAU;
    const width = (TAU / beams) * (beam % 3 === 0 ? 0.34 : 0.17);
    const light = context.createRadialGradient(0, 0, radius * 0.08, 0, 0, radius);
    const color = lights[beam % lights.length];
    light.addColorStop(0, `rgb(${color} / 0.95)`);
    light.addColorStop(0.35, `rgb(${color} / 0.5)`);
    light.addColorStop(1, `rgb(${color} / 0)`);
    context.fillStyle = light;
    context.beginPath();
    context.moveTo(0, 0);
    context.arc(0, 0, radius, angle - width, angle + width);
    context.fill();
  }
});

export function addRays({ sheet }: Theatre, lights: readonly string[], strength = 1, from = 0) {
  [14, 9].forEach((beams, index) => sheet({
    map: paintRays(beams, lights), additive: true, order: 1, z: 0.01,
  }, (seconds) => ({
    turn: seconds * (index ? -0.42 : 0.3),
    width: easeOut((seconds - from) / 0.5) * (index ? 9.5 : 13.6),
    opacity: envelope(seconds, [from, from + 0.18, 1.8 + from * 0.5, 3 + from * 0.2]) * (index ? 0.75 : 0.6) * strength,
  })));
}

/** Drops of fire that fall back. */
export function addSparks({ swarm }: Theatre, count: number, colors: number[], from = 0) {
  swarm(count, { colors, additive: true, order: 4 }, () => {
    const [angle, speed, life, size] = [between(0, TAU), between(7, 24), between(0.45, 1.15), between(0.05, 0.12)];
    return (time) => {
      const seconds = time - from;
      const glow = 1 - seconds / life;
      if (seconds < 0 || glow <= 0) return null;
      const slow = Math.exp(-3.2 * seconds);
      return {
        ...thrown({
          angle, speed, drag: 3.2, weight: 5.5,
        }, seconds),
        turn: Math.atan2(Math.sin(angle) * speed * slow - 11 * seconds, Math.cos(angle) * speed * slow),
        width: size * (2 + speed * 0.32) * glow,
        height: size * glow,
      };
    };
  });
}

/** Here and there, a flash of light on something polished. */
export function addGlints({ swarm }: Theatre, count: number, { color, reach: [near, far] = [1.3, 4.6], from = 0.25 }: { color?: string; reach?: [number, number]; from?: number } = {}) {
  swarm(count, { map: paintGlint(color), additive: true, order: 5 }, (index) => {
    const [angle, reach, size] = [between(0, TAU), between(near, far), between(0.5, 1.15)];
    const start = from + (index / count) * (2.25 - from);
    return (seconds) => {
      const age = (seconds - start) / 0.55;
      if (age <= 0 || age >= 1) return null;
      return {
        x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, turn: age * 0.7, width: Math.sin(age * Math.PI) * size,
      };
    };
  });
}

interface Shower {
  colors?: number[];
  map?: ReturnType<typeof paintTexture>;
  additive?: boolean;
  /** The smallest and the largest, and how tall for their width. */
  size: [number, number];
  shape?: number;
  speed: [number, number];
  weight?: number;
  drag?: number;
  /** Turns a second on itself, and on its other axis. */
  spin?: number;
  flip?: number;
  order?: number;
}

/** Thrown in every direction, turning on themselves. */
export function addBurst({ swarm }: Theatre, count: number, {
  size, shape = 1, speed, weight = 2, drag = 1.7, spin = 3, flip = 0, ...look
}: Shower, end = 3.1) {
  swarm(count, look, (index) => {
    const [angle, pace, width] = [around(index, count), between(...speed), between(...size)];
    const [turn, start] = [between(-spin, spin), between(0, TAU)];
    const over = between(flip * 0.6, flip);
    return (seconds) => {
      const left = envelope(seconds, [0, 0.12, end - 0.7, end]);
      return left ? {
        ...thrown({
          angle, speed: pace, drag, weight,
        }, seconds),
        turn: start + turn * seconds,
        width: width * left,
        height: width * shape * left * (flip ? Math.cos(over * seconds + start) : 1),
      } : null;
    };
  });
}
