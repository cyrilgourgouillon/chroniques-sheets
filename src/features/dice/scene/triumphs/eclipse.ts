import { clamp01, envelope, TAU } from '../criticalEffect';
import { shockOf } from './crown';
import { addPlanets } from './planets';
import { addStars, ease } from './sky';
import { pop, type Span, type Triumph } from './theatre';
import { addHeaven, HIDDEN, uncovered } from './totality';

/** The die is the heart of the sun. It rises, the moon comes over it, and for a moment it is night in the middle of the day. */
const [RISES, BITES, TOTAL, RETURNS, SETS, OVER] = [0.42, 0.2, 1.3, 2.6, 3.08, 3.5];
const SUN = 2.45;

/** The course of the moon and of the planets: along the longest side of the view, and nearly flat on a phone that lies down. */
const course = ({ width, height }: Span) => {
  if (width < height) return 0.95;
  return width > height * 1.95 ? 0.18 : 0.46;
};

export const eclipse: Triumph = (theatre) => {
  theatre.lasts(OVER);
  // It has settled by the time the moon gets there.
  theatre.lead((seconds) => ({ lift: Math.sin(clamp01(seconds / 0.5) * Math.PI) * 1.1, turn: TAU * (1 - (1 - clamp01(seconds / 0.8)) ** 3) }));
  theatre.strike({ at: TOTAL, shake: 0.06 });
  const moonAt = (seconds: number) => {
    // It slows down as it gets there, as if it meant to stay.
    if (seconds < TOTAL) return HIDDEN + 2.3 * (1 - clamp01((seconds - BITES) / (TOTAL - BITES))) ** 1.5;
    if (seconds < RETURNS) return HIDDEN * (1 - (2 * (seconds - TOTAL)) / (RETURNS - TOTAL));
    return -HIDDEN - 2.6 * clamp01((seconds - RETURNS) / 0.72) ** 1.4;
  };
  /** All of it is on the view, even on a phone that lies down. */
  const fitting = ({ height }: Span) => Math.min(1, (height / 2 - Math.abs(theatre.y)) / (SUN * 1.14));
  const sunAt = (seconds: number, span: Span) => 0.8 + (SUN * fitting(span) * (1 + 0.12 * ease((seconds - TOTAL) / (RETURNS - TOTAL))) - 0.8) * Math.min(pop(seconds / RISES), 1 - ease((seconds - SETS) / 0.34));
  addHeaven(theatre, {
    course,
    at: (seconds, span) => {
      const moon = moonAt(seconds);
      const left = uncovered(Math.abs(moon));
      const shown = envelope(seconds, [0, 0.3, SETS, OVER - 0.06]);
      const [comes, goes] = [clamp01((seconds - TOTAL + 0.24) / 0.38), clamp01((seconds - RETURNS + 0.1) / 0.42)];
      return {
        sun: sunAt(seconds, span),
        moon,
        day: shown * left ** 0.55,
        shade: shown * (0.5 + 0.22 * (1 - left)),
        crown: envelope(seconds, [TOTAL - 0.05, TOTAL + 0.42, RETURNS - 0.1, RETURNS + 0.03]),
        shadow: [22 - 44 * comes, comes ? 26 - 52 * goes : 99],
        // The sun goes out, and the whole sky feels it.
        shock: shockOf(seconds, { at: TOTAL, reach: 15, lasts: 0.95 }),
        spots: shown * clamp01(left * 6) ** 0.7,
      };
    },
    sparks: [
      { side: -1, glare: (seconds) => 1.05 * envelope(seconds, [TOTAL - 0.32, TOTAL - 0.02, TOTAL + 0.02, TOTAL + 0.28]) },
      { side: 1, glare: (seconds) => 1.3 * envelope(seconds, [RETURNS - 0.1, RETURNS + 0.05, RETURNS + 0.1, RETURNS + 0.46]) },
    ],
  });
  const night = (seconds: number) => envelope(seconds, [TOTAL + 0.04, TOTAL + 0.3, RETURNS - 0.05, RETURNS + 0.22]);
  addStars(theatre, 90, night);
  addPlanets(theatre, {
    course, nearest: SUN * 1.75, light: night, aligned: [TOTAL - 0.1, TOTAL + 0.75],
  });
};
