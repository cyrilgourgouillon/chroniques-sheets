import { Color } from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { paintTexture } from '../textures';
import { addFlames, addLava } from '../triumphs/ember';
import { paintSpot } from '../triumphs/props';
import type { Triumph } from '../triumphs/theatre';
import { addPuff } from './mishaps';

/** The ground gives way as for a 20, it rumbles, everybody steps back. Then it goes out. */
const [LANDS, FIZZLES] = [0.6, 1.36];
const COUGHS = [FIZZLES + 0.02, FIZZLES + 0.36, FIZZLES + 0.66];

/** Smoke in a ring, as somebody who has time blows it. */
const paintRing = () => paintTexture(256, (context, radius) => {
  for (let puff = 0; puff < 90; puff += 1) {
    const angle = (puff / 90) * TAU;
    const [away, size] = [radius * between(0.68, 0.76), radius * between(0.12, 0.23)];
    const [x, y] = [Math.cos(angle) * away, Math.sin(angle) * away];
    const light = context.createRadialGradient(x, y, 0, x, y, size);
    const tone = Math.round(between(170, 235));
    light.addColorStop(0, `rgb(${tone} ${tone} ${tone} / 0.34)`);
    light.addColorStop(1, `rgb(${tone} ${tone} ${tone} / 0)`);
    context.fillStyle = light;
    context.fillRect(x - size, y - size, size * 2, size * 2);
  }
});

export const fizzle: Triumph = (theatre) => {
  theatre.lasts(3);
  /** What is about to burst, from 0 to 1. Nothing does. */
  const pressure = (seconds: number) => (seconds < LANDS ? 0 : clamp01((seconds - LANDS) / (FIZZLES - LANDS)) ** 1.6 * (1 - clamp01((seconds - FIZZLES) / 0.1)));
  theatre.lead((seconds) => {
    const progress = clamp01(seconds / LANDS);
    const cough = COUGHS.reduce((sum, at, index) => sum + (seconds > at ? Math.sin(Math.min(Math.PI, (seconds - at) * 13)) * [0.5, 0.26, 0.13][index] : 0), 0);
    const tremble = 0.075 * pressure(seconds);
    return {
      lift: 4 * progress * (1 - progress) * 3.2 + cough, turn: TAU * easeOut(seconds / 0.9) + Math.sin(seconds * 61) * tremble, x: Math.sin(seconds * 83) * tremble, y: Math.cos(seconds * 71) * tremble,
    };
  });
  theatre.strike({ at: LANDS, shake: 0.2 }, ...[0.86, 1.04, 1.18, 1.28].map((at, index) => ({ at, shake: 0.03 + index * 0.025 })));

  const [cold, warm, hot] = [new Color(0.05, 0.06, 0.09), new Color(0.8, 0.2, 0.06), new Color(1.9, 1.6, 1.2)];
  addLava(theatre, (seconds, heat) => {
    const age = seconds - LANDS;
    if (age <= 0 || seconds > 2.98) return null;
    const share = pressure(seconds);
    if (seconds < FIZZLES) heat.lerpColors(warm, hot, share);
    else heat.lerpColors(cold, warm, share);
    return { width: 10 * (0.35 + 0.65 * easeOut(age / 0.28)) * (1 + share * 0.05), opacity: 0.9 * (1 - clamp01((seconds - 2.5) / 0.46)) };
  });
  addFlames(theatre, (seconds) => ({ power: seconds < LANDS ? 0.14 * clamp01(seconds / 0.3) : (0.16 + 0.34 * pressure(seconds)) * (1 - clamp01((seconds - FIZZLES) / 0.09)) }));
  theatre.sheet({
    map: paintSpot('255 150 60', 0.2), additive: true, order: 0, z: 0.006,
  }, (seconds) => ({ width: 5 + 9 * pressure(seconds), opacity: 0.8 * pressure(seconds) }));

  // Pfff.
  const grey = [0x9a938f, 0x7e7875, 0xb4adA8];
  COUGHS.forEach((at, index) => addPuff(theatre, [15, 8, 5][index], {
    at, colors: grey, reach: [0.9, 2.9 - index * 0.7], size: [1.9, 3.8 - index * 0.8], strength: 0.75 - index * 0.14, lasts: 1.15 - index * 0.15, rises: 0.9,
  }));
  theatre.sheet({ map: paintRing(), order: 6, z: 2 }, (seconds) => {
    const age = (seconds - FIZZLES - 0.1) / 1.4;
    if (age <= 0 || age >= 1) return null;
    return {
      x: 0.3 * age + Math.sin(age * 9) * 0.06, y: 0.4 + 3.2 * age, turn: age * 1.4, width: 1.2 + 3.6 * easeOut(age), height: (1.2 + 3.6 * easeOut(age)) * (0.86 + 0.06 * Math.sin(age * 12)), opacity: 0.95 * envelope(age, [0, 0.08, 0.45, 1]),
    };
  });
  // Three sparks, and that is all there was.
  theatre.swarm(3, {
    map: paintSpot('255 206 120', 0.25), colors: [0xffffff, 0xffb070, 0xff8a50], additive: true, order: 7, z: 2,
  }, (index) => (seconds) => {
    const age = seconds - FIZZLES - 0.06 - index * 0.13;
    const left = 1 - age / 0.72;
    if (age <= 0 || left <= 0) return null;
    return { x: [-1.7, 0.7, 2.1][index] * age * 1.5, y: 0.7 + [3.4, 4.6, 3][index] * age - 5.4 * age ** 2, width: 0.62 * left ** 0.5 };
  });
};
