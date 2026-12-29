import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { once } from '../textures';
import { addBlackHole, paintDisk } from '../triumphs/blackHole';
import { galaxyOnce } from '../triumphs/night';
import { paintGlint, paintSpot } from '../triumphs/props';
import { ease, lowered } from '../triumphs/sky';
import { pop, type Triumph } from '../triumphs/theatre';

/** The sky comes out as for a 20, then something eats it. */
const [OPENS, FEEDS, FULL, SPITS] = [0.45, 0.75, 2.2, 2.5];
const HOLE = 2.9;
/** Over the die, which is not there any more. */
const OVER = 1.9;

/** White close to it, then gold, then red. */
const diskOnce = once(() => paintDisk((heat) => `255 ${Math.round(70 + 170 * heat)} ${Math.round(20 + 190 * heat ** 2.2)}`));

export const blackHole: Triumph = (theatre) => {
  // Something still moves in it: it goes on until somebody sends it away, or it would freeze.
  theatre.lasts(Infinity);
  /** From nothing to its whole size, then to nothing, all at once. */
  const grown = (seconds: number) => Math.min(pop((seconds - OPENS) / 0.55), 1 + 0.1 * ease((seconds - 1.2) / 1) - 1.1 * ease((seconds - FULL) / 0.3) ** 2);
  theatre.lead((seconds) => {
    if (seconds < SPITS) {
      const caught = ease((seconds - OPENS) / 0.3);
      return {
        lift: 0.7 * ease(seconds / 0.4), turn: 9 * caught ** 2, size: Math.max(0.01, 1 - caught), isGone: caught >= 1,
      };
    }
    // It did not taste good.
    const age = seconds - SPITS;
    const fall = clamp01(age / 0.3);
    const hop = age > 0.3 ? Math.abs(Math.sin((age - 0.3) * 15)) * Math.exp(-9 * (age - 0.3)) * 0.5 : 0;
    return { lift: 3.4 * fall * (1 - fall) * 1.4 + hop, turn: TAU * easeOut(age / 0.45), size: Math.min(1, 0.2 + fall) };
  });
  theatre.strike({ at: FULL + 0.26, shake: 0.12 }, { at: SPITS + 0.3, shake: 0.05 });

  const spinning = (seconds: number) => 0.6 * seconds + 2.6 * Math.max(0, seconds - FEEDS) ** 2;
  theatre.sheet({
    map: galaxyOnce(), additive: true, order: 0, z: 0.005,
  }, (seconds) => {
    const eaten = ease((seconds - FEEDS) / (FULL - FEEDS - 0.1));
    return { width: (7 + 6 * easeOut(seconds / 0.8)) * (1 - 0.86 * eaten), turn: -spinning(seconds), opacity: envelope(seconds, [0, 0.4, FULL - 0.3, FULL]) };
  });

  // Every star goes in, the nearest first, thinner and thinner as it falls.
  const count = 190;
  theatre.swarm(count, {
    map: paintSpot('235 240 255', 0.3), colors: [0xffffff, 0xffffff, 0xbcd0ff, 0xffe6b0], additive: true, order: 1, z: 0.02,
  }, (index) => {
    const [left, top, size, late, pace] = [between(-0.5, 0.5), between(-0.5, 0.5), between(0.1, 0.34), between(0, 0.35), between(2, 6)];
    return (seconds, { width, height }) => {
      const [x, y] = [left * width * 1.05 - theatre.x, top * height * 1.05 - theatre.y];
      const [away, first] = [Math.hypot(x, y), Math.atan2(y, x)];
      const start = FEEDS - 0.2 + late + Math.min(0.7, away * 0.045);
      const placeAt = (time: number) => {
        const fallen = clamp01((time - start) / 0.85);
        const reach = away * (1 - fallen ** 2.6);
        const angle = first - (2.4 * fallen ** 2.2 * 6) / Math.max(1.6, reach);
        return [Math.cos(angle) * reach, Math.sin(angle) * reach, fallen, reach] as const;
      };
      const [nowX, nowY, fallen, reach] = placeAt(seconds);
      if (fallen >= 1 || (fallen > 0 && reach < HOLE * 0.4)) return null;
      const [thenX, thenY] = placeAt(seconds - 0.02);
      const shown = clamp01(seconds / 0.4) * size * (0.75 + 0.25 * Math.sin(seconds * pace + index));
      const stretched = fallen > 0 ? Math.min(2.6, Math.hypot(nowX - thenX, nowY - thenY) * 2.6) : 0;
      return {
        x: nowX, y: nowY, turn: Math.atan2(nowY - thenY, nowX - thenX), width: shown + stretched, height: shown * (1 - 0.45 * fallen),
      };
    };
  });

  addBlackHole(theatre, {
    disk: diskOnce(),
    light: '255 140 50',
    z: OVER,
    // At this height, it would be seen further from the middle than it is.
    placeAt: (span) => ({ x: theatre.x * (lowered(OVER, span) - 1), y: theatre.y * (lowered(OVER, span) - 1) }),
    sizeAt: (seconds) => HOLE * grown(seconds),
    glowAt: (seconds) => envelope(seconds, [OPENS, OPENS + 0.4, FULL, FULL + 0.3]),
    turnAt: (seconds) => -spinning(seconds) * 1.4,
  });
  // Closed: a line of light, then nothing.
  theatre.sheet({
    map: paintGlint('#fff4dc'), additive: true, order: 7, z: OVER,
  }, (seconds) => {
    const age = (seconds - FULL - 0.22) / 0.3;
    return age > 0 && age < 1 ? { width: 7 * (1 - age), height: 2.2 * (1 - age), turn: -0.2 } : null;
  });
  // One star comes back with the die. It is not very sure of what has happened.
  theatre.sheet({
    map: paintGlint('#fff6d8'), additive: true, order: 7, z: 1,
  }, (seconds) => {
    const age = seconds - SPITS - 0.08;
    if (age <= 0) return null;
    const way = easeOut(age / 0.5);
    return {
      x: 2.1 * way, y: 1.2 * way + 1.1 * Math.sin(way * Math.PI) - 0.2, turn: age * 0.5, width: 0.85 * pop(age / 0.2) * (0.86 + 0.14 * Math.sin(age * 16)),
    };
  });
};
