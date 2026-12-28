import { between, clamp01, envelope } from '../criticalEffect';
import { once, paintDisc, paintTexture } from '../textures';
import { around, type Span, type Theatre } from '../triumphs/theatre';

/** Thrown up from `from`, it falls back on the table, bounces once, and lies still. */
export function tossed({
  up, from = 0.4, rest = 0.05, weight = 12, bounce = 0.3,
}: { up: number; from?: number; rest?: number; weight?: number; bounce?: number }, age: number) {
  const flight = (up + Math.sqrt(up ** 2 + 4 * weight * (from - rest))) / (2 * weight);
  if (age < flight) return { high: from + up * age - weight * age ** 2, flown: clamp01(age / flight), landed: 0 };
  const landed = age - flight;
  return { high: rest + Math.max(0, up * bounce * landed - weight * landed ** 2), flown: 1, landed };
}

/** A cloud with its own light and shade: smoke, dust, steam. */
export const puffOnce = once(() => paintTexture(128, (context, radius) => {
  for (let puff = 0; puff < 34; puff += 1) {
    const [angle, away, size] = [puff * 2.39996 + between(-0.6, 0.6), radius * 0.66 * Math.sqrt(puff / 34), radius * between(0.14, 0.36)];
    const [x, y] = [Math.cos(angle) * away, Math.sin(angle) * away];
    const light = context.createRadialGradient(x, y, 0, x, y, size);
    const tone = Math.round(between(190, 255));
    light.addColorStop(0, `rgb(${tone} ${tone} ${tone} / 0.22)`);
    light.addColorStop(1, `rgb(${tone} ${tone} ${tone} / 0)`);
    context.fillStyle = light;
    context.fillRect(x - size, y - size, size * 2, size * 2);
  }
}));

/** A breath of smoke or of dust that leaves the die, spreads, and is no more. */
export function addPuff({ swarm }: Theatre, count: number, {
  at, colors, reach: [near, far] = [1.2, 3], size: [small, large] = [1.3, 2.6], strength = 0.6, lasts = 1.2, rises = 0,
}: {
  at: number; colors: number[]; reach?: [number, number]; size?: [number, number]; strength?: number; lasts?: number; rises?: number;
}) {
  swarm(count, {
    map: puffOnce(), colors, order: 5, z: 1.7,
  }, (index) => {
    const [angle, away, own, turn] = [around(index, count), between(near, far), between(small, large), between(-1, 1)];
    return (seconds) => {
      const age = (seconds - at) / lasts;
      if (age <= 0 || age >= 1) return null;
      const gone = 1 - (1 - age) ** 2.4;
      return {
        x: Math.cos(angle) * (0.5 + (away - 0.5) * gone), y: Math.sin(angle) * (0.5 + (away - 0.5) * gone) + rises * age, turn: turn * age * 2, width: own * (0.4 + 0.6 * gone),
      };
    };
  }, (seconds) => strength * envelope(seconds, [at, at + 0.06, at + lasts * 0.25, at + lasts]));
}

/** What a small thing throws on the ground, always a little to the right of it. */
export const paintShade = (strength = 0.5) => paintDisc(64, [[0, `rgb(0 0 0 / ${strength})`], [0.4, `rgb(0 0 0 / ${strength * 0.7})`], [1, 'rgb(0 0 0 / 0)']]);

/**
 * Room for words, from the middle of the view: away from the die, and from the card, which takes the half where the die
 * is not. `shape` is how wide the words are for their height.
 */
export function roomFor({ x, y }: Pick<Theatre, 'x' | 'y'>, { width, height }: Span, { shape, large }: { shape: number; large: number }) {
  const side = y < 0 ? -1 : 1;
  const half = height / 2;
  if (width > height) {
    // Beside the die, or between it and the edge.
    const [room, above] = [width / 2 + Math.abs(x) - 2.4, half - Math.abs(y) - 1.7];
    const wide = Math.min(large, room, (half - 0.8) * shape);
    if (above * shape > wide * 1.15) {
      const wider = Math.min(large, above * shape, width - 1.6);
      return { x: 0, y: side * (Math.abs(y) + 1.3 + above / 2), width: wider };
    }
    return { x: (x > 0 ? -1 : 1) * (width / 2 - 0.6 - Math.max(wide / 2, Math.min(room / 2, wide * 0.8))), y: side * Math.max(half * 0.42, wide / shape / 2 + 0.2), width: wide };
  }
  // On a phone, above the die or under it, wherever there is more room.
  const [outer, inner] = [half - Math.abs(y) - 1.5, Math.abs(y) - 1.3 + half * 0.25];
  const isOuter = outer >= inner;
  const wide = Math.min(large, width - 1, Math.max(outer, inner) * shape);
  const middle = isOuter ? Math.abs(y) + 1.4 + Math.min(outer, wide / shape + 0.8) / 2 : Math.abs(y) - 1.4 - wide / shape / 2;
  return { x: 0, y: side * middle, width: wide };
}
