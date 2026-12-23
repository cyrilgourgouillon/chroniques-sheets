import { clamp01, envelope, TAU } from '../criticalEffect';
import { addShockwave } from './decor';
import { paintSpot } from './props';
import {
  addAsh, addBats, addMoon, addStars, ease, playEclipse,
} from './sky';
import type { Triumph } from './theatre';

/** The die is the heart of the sun. It rises, the moon comes over it, and for a moment it is night in the middle of the day. The page goes dark by itself: see `Flash.css`. */
const [TOTAL, RETURNS] = [1.36, 2.62];
const SUN = 4.9;
/** Where the moon comes from, and goes on to. */
const COURSE = 0.52;

export const eclipse: Triumph = (theatre) => {
  // It has settled by the time the moon gets there.
  theatre.lead((seconds) => ({ lift: Math.sin(clamp01(seconds / 0.5) * Math.PI) * 0.9, turn: TAU * (1 - (1 - clamp01(seconds / 0.9)) ** 3) }));
  theatre.strike({ at: TOTAL, shake: 0.05 });
  const total = (seconds: number) => envelope(seconds, [TOTAL - 0.08, TOTAL + 0.22, RETURNS, RETURNS + 0.34]);
  addStars(theatre, 90, (seconds) => envelope(seconds, [1, TOTAL + 0.2, RETURNS, 3.2]));
  playEclipse(theatre, {
    size: SUN,
    moonAt: (seconds) => {
      // It slows down as it gets there, as if it meant to stay.
      const way = seconds < TOTAL ? 1.25 * (1 - ease((seconds - 0.15) / (TOTAL - 0.15))) : -1.1 * ease((seconds - RETURNS) / 1.1);
      return seconds > 0.15 && seconds < 3.3 ? [Math.cos(COURSE) * way, Math.sin(COURSE) * way] : null;
    },
    sunlight: (seconds) => {
      const before = envelope(seconds, [0, 0.32, 0.75, TOTAL]);
      return Math.max(before, 0.55 * envelope(seconds, [RETURNS, RETURNS + 0.16, RETURNS + 0.24, 3.3]));
    },
    corona: total,
    sparks: [[TOTAL - 0.04, COURSE + Math.PI], [RETURNS + 0.06, COURSE]],
  });
  addShockwave(theatre, {
    at: TOTAL, light: '255 226 186', reach: 28, lasts: 1.1, strength: 0.6,
  });
};

/** Its counterpart, for a natural 1: the moon goes into the shadow of the earth, and comes out of it red. */
export const bloodMoon: Triumph = (theatre) => {
  const REDDENS = 1.25;
  theatre.lead((seconds) => {
    // A start, no more.
    const start = Math.exp(-9 * seconds);
    return { lift: 0.3 * envelope(seconds, [0.3, 1.2, 2.5, 3.2]), turn: Math.sin(seconds * 50) * 0.05 * start, x: Math.sin(seconds * 70) * 0.05 * start };
  });
  theatre.strike({ at: REDDENS, shake: 0.1 });
  const shown = (seconds: number) => envelope(seconds, [0.02, 0.4, 2.8, 3.32]);
  addStars(theatre, 46, (seconds) => 0.7 * envelope(seconds, [0.1, 0.5, 0.9, 1.4]));
  const red = (seconds: number) => ease((seconds - 0.35) / (REDDENS - 0.35));
  theatre.sheet({
    map: paintSpot('255 46 22', 0.2), additive: true, order: 0, z: 0.006,
  }, (seconds) => ({ width: 13 * (1 + 0.03 * Math.sin(seconds * 5)), opacity: 0.62 * red(seconds) * shown(seconds) }));
  theatre.sheet({
    map: paintSpot('200 214 255', 0.22), additive: true, order: 0, z: 0.005,
  }, (seconds) => ({ width: 12, opacity: 0.5 * (1 - red(seconds)) * shown(seconds) }));
  addMoon(theatre, {
    width: 6.6,
    light: shown,
    tint: (seconds, color) => {
      const share = red(seconds);
      const beat = 1 + 0.16 * Math.sin(seconds * 5) * share;
      color.setRGB((0.92 - 0.02 * share) * beat, (0.94 - 0.86 * share) * beat, (1 - 0.955 * share) * beat);
    },
  });
  // The shadow of the earth comes over it, from the left.
  theatre.sheet({
    map: paintSpot('10 0 4', 0.72), order: 2, z: 0.014,
  }, (seconds) => ({
    x: -5.6 + 11 * ease((seconds - 0.2) / 2.1), y: -0.7, width: 8.4, opacity: 0.62 * envelope(seconds, [0.2, 0.45, 1.5, 2.3]),
  }));
  addShockwave(theatre, {
    at: REDDENS, light: '255 52 30', reach: 26, lasts: 0.9, strength: 0.75,
  });
  addBats(theatre, 11, 0.75);
  addAsh(theatre, 54, [0xff5a34, 0xff8a4a, 0xc81e10], (seconds) => envelope(seconds, [REDDENS - 0.2, REDDENS + 0.3, 2.6, 3.3]));
};
