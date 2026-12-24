import { Mesh } from 'three';
import { THINGS } from '../caught';
import {
  between, clamp01, envelope, TAU,
} from '../criticalEffect';
import { paintTexture } from '../textures';
import { inSceneColor } from '../tinted';
import {
  createCube, GREEN, jellyOf, lootOf, paintDrop, pressed,
} from '../triumphs/jelly';
import { ease } from '../triumphs/sky';
import type { Span, Triumph } from '../triumphs/theatre';
import { paintShade } from './mishaps';

/** A larger one comes by, and it is hungry. It takes its time to digest. */
const [NOTICED, CLOSES, MELTS, MELTED] = [0.34, 0.98, 1.2, 1.95];
const [CUBE, TALL] = [3.35, 0.84];
/** It moves as a slug does: it reaches forwards, then what is behind catches up. */
const PULSES = 3;

const paintOne = () => paintTexture(256, (context, radius) => {
  context.font = '700 236px "Palatino Linotype", Palatino, "Times New Roman", serif';
  context.textAlign = 'center';
  const { actualBoundingBoxAscent: ascent, actualBoundingBoxDescent: descent } = context.measureText('1');
  context.lineJoin = 'round';
  context.lineWidth = radius * 0.2;
  context.strokeStyle = inSceneColor('rgb(240 255 200 / 0.9)');
  context.strokeText('1', 0, (ascent - descent) / 2);
  context.fillStyle = inSceneColor('#123e09');
  context.fillText('1', 0, (ascent - descent) / 2);
});

/** What it leaves behind, wet and shiny. */
const paintTrail = () => paintTexture(256, (context, radius) => {
  const wet = context.createLinearGradient(0, -radius / 2, 0, radius / 2);
  ([[0, 'rgb(130 210 60 / 0)'], [0.12, 'rgb(96 176 36 / 0.5)'], [0.3, 'rgb(150 226 80 / 0.42)'], [0.42, 'rgb(236 255 190 / 0.5)'], [0.54, 'rgb(140 216 70 / 0.38)'], [0.88, 'rgb(84 160 30 / 0.5)'], [1, 'rgb(84 160 30 / 0)']] as const).forEach(([at, tone]) => wet.addColorStop(at, inSceneColor(tone)));
  context.fillStyle = wet;
  context.fillRect(-radius, -radius / 2, radius * 2, radius);
}, 128);

export const digested: Triumph = (theatre) => {
  const { x, y, gem: { ramp } } = theatre;
  theatre.lasts(3);
  const awayFrom = ({ width }: Span) => -(width / 2 + CUBE);
  /** How far it still is, and how much it stretches on its way. */
  const courseAt = (seconds: number, span: Span) => {
    const share = clamp01(seconds / CLOSES) * PULSES;
    const pulse = Math.floor(share);
    const step = share - pulse;
    return { left: awayFrom(span) * (1 - (pulse + ease(step)) / PULSES), reaching: seconds < CLOSES ? 0.3 * Math.sin(step * TAU) : 0 };
  };
  /** What it does to itself, as it stops, then as it digests. */
  const swayAt = (seconds: number) => {
    const stopped = seconds - CLOSES;
    return (stopped > 0 ? 0.2 * Math.exp(-3.6 * stopped) * Math.cos(stopped * 17) : 0)
      + 0.05 * Math.sin(seconds * 13) * envelope(seconds, [MELTS, MELTS + 0.2, MELTED + 0.1, MELTED + 0.7]);
  };
  theatre.strike({ at: CLOSES, shake: 0.06 });

  theatre.lead((seconds) => {
    const [fear, inside, eaten] = [envelope(seconds, [NOTICED, NOTICED + 0.12, CLOSES - 0.1, CLOSES]), ease((seconds - CLOSES + 0.12) / 0.5), clamp01((seconds - MELTS) / (MELTED - MELTS))];
    return {
      lift: 0.9 * envelope(seconds, [NOTICED - 0.12, NOTICED, NOTICED, NOTICED + 0.14]) + 0.5 * inside,
      turn: Math.sin(seconds * 61) * 0.06 * fear + Math.sin((seconds - CLOSES) * 2.6) * 0.3 * inside,
      x: Math.sin(seconds * 83) * 0.05 * fear,
      y: 0.1 * Math.sin(seconds * 3.4) * inside,
      size: Math.max(0.05, 1 - ease(eaten) * 0.95),
      isGone: eaten >= 1,
    };
  });

  theatre.sheet({ map: paintTrail(), order: 1, z: 0.01 }, (seconds, span) => {
    const [from, { left }] = [awayFrom(span), courseAt(seconds, span)];
    return left > from + 0.1 ? {
      x: (from + left) / 2, width: left - from, height: CUBE * 0.92, opacity: 0.9 - 0.4 * ease((seconds - CLOSES) / 2),
    } : null;
  });
  theatre.sheet({ map: paintShade(0.62), order: 1, z: 0.014 }, (seconds, span) => ({ x: courseAt(seconds, span).left + 0.3, y: -0.34, width: CUBE * 1.62 }));

  const [matter, shape] = [jellyOf(theatre, GREEN.map(inSceneColor)), createCube(0.16)];
  const cube = new Mesh(shape, matter);
  theatre.put(cube, { order: 3 }, [shape, matter], (seconds, span) => {
    const { left, reaching } = courseAt(seconds, span);
    const { x: wide, y: long, z: tall } = pressed(swayAt(seconds));
    cube.position.set(x + left, y, 0);
    cube.scale.set(CUBE * wide * Math.exp(reaching), CUBE * long * Math.exp(-reaching * 0.5), CUBE * TALL * tall * Math.exp(-reaching * 0.5));
  });

  // Those who came before.
  const loot = lootOf(theatre);
  const [bone, sword, coin] = [THINGS.bone(), THINGS.sword(), THINGS.coin()];
  ([[bone, -1.12, 1.0, 1.05, 0.7], [sword, 1.14, -0.72, 1.35, -0.5], [coin, -1.1, -1.08, 0.66, 0.2], [coin, 1.02, 1.16, 0.52, 0.9]] as const).forEach(([solid, aside, up, long, lean], index) => {
    const thing = new Mesh(solid, loot);
    theatre.put(thing, { order: 2 }, [solid, loot], (seconds, span) => {
      // They tremble a little after it.
      const [{ left, reaching }, late] = [courseAt(seconds, span), swayAt(seconds - 0.07)];
      const { x: wide, y: high, z: tall } = pressed(late);
      thing.position.set(x + left + aside * wide * Math.exp(reaching), y + up * high + 0.05 * Math.sin(seconds * 2.6 + index * 2), 1.1 * tall);
      thing.rotation.set(0.35 * Math.sin(index), 0.3 * Math.cos(index * 2), lean + 0.12 * Math.sin(seconds * 1.9 + index));
      thing.scale.setScalar(long);
    });
  });

  const bubbles = 26;
  theatre.swarm(bubbles, { map: paintDrop(ramp), order: 4, z: 2.4 }, (index) => {
    const [angle, reach, size, start] = [index * 2.39996, between(0.3, 1.25), between(0.09, 0.3), MELTS - 0.1 + (index / bubbles) * (MELTED - MELTS + 0.1)];
    return (seconds) => {
      const age = (seconds - start) / 0.55;
      if (age <= 0 || age >= 1) return null;
      return { x: Math.cos(angle) * reach * (0.4 + 0.6 * age), y: Math.sin(angle) * reach * (0.4 + 0.6 * age) + 0.35 * age, width: size * Math.sin(Math.min(1, age * 1.15) * Math.PI * 0.86) };
    };
  }, () => 0.8);
  // All that it could not digest.
  theatre.sheet({ map: paintOne(), order: 5, z: 2.3 }, (seconds) => {
    const left = ease((seconds - MELTS - 0.3) / 0.45);
    const { x: wide, y: long } = pressed(swayAt(seconds) * 0.8);
    return left > 0 ? {
      y: 0.09 * Math.sin(seconds * 2.4), turn: 0.1 * Math.sin(seconds * 1.7), width: 1.75 * wide, height: 1.75 * long, opacity: left,
    } : null;
  });
};
