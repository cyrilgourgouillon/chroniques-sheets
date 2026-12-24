import {
  CylinderGeometry, Mesh, SphereGeometry,
} from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { addMist } from '../triumphs/decor';
import { paintSpot } from '../triumphs/props';
import { ease } from '../triumphs/sky';
import {
  addSplash, chromeOf, heatUp, pourMetal,
} from '../triumphs/steel';
import { fitted, pop, type Triumph } from '../triumphs/theatre';

/** The die falls into the metal, which starts to set. It does not hold: everything melts, and runs down the page. */
const [SPLASH, SETS, FAILS] = [0.6, 1.02, 1.3];
const RUNS = FAILS + 0.12;

export const meltdown: Triumph = (theatre) => {
  theatre.lasts(3.2);
  theatre.lead((seconds) => {
    const progress = clamp01(seconds / SPLASH);
    // It goes under as everything else does: slowly, then a little faster.
    const under = ease((seconds - FAILS) / 1.5);
    return { lift: 4 * progress * (1 - progress) * 2.7 - 1.75 * under, turn: TAU * easeOut(seconds / 0.9), isGone: under >= 1 };
  });
  theatre.strike({ at: SPLASH, shake: 0.12 }, { at: SETS, shake: 0.05 });
  theatre.sheet({ map: paintSpot('0 0 0', 0.55), order: 0, z: 0.005 }, (seconds) => ({
    y: -0.3, width: 11 * easeOut(seconds / 0.9), opacity: 0.6 * clamp01(seconds / 0.4),
  }));

  /** How much of a star it manages to be. */
  const held = (seconds: number) => {
    if (seconds < FAILS) return 0.7 * pop((seconds - SETS + 0.16) / 0.34);
    const age = seconds - FAILS;
    return 0.7 * (1 - ease(age / 0.75)) + 0.06 * Math.sin(age * 26) * Math.exp(-4 * age);
  };
  const heat = (seconds: number) => (seconds < SETS ? clamp01((seconds - SETS + 0.24) / 0.24) ** 2 : Math.exp(-1.9 * (seconds - SETS))) * (seconds > SPLASH ? 1 : 0);
  pourMetal(theatre, (seconds) => {
    const [after, swallowed] = [seconds - SPLASH, seconds - FAILS - 1.42];
    return {
      // Once molten again, it spreads as far as it wants.
      pool: 2.5 * easeOut(seconds / 0.55) + (after > 0 ? 0.8 * easeOut(after / 0.3) : 0) + 0.35 * ease((seconds - FAILS) / 1.4),
      star: held(seconds),
      // The die goes in, then goes under.
      ripple: (after > 0 ? 0.36 * Math.exp(-4.2 * after) : 0) + (swallowed > 0 ? 0.11 * Math.exp(-5 * swallowed) : 0),
      turn: -1.1 * (1 - easeOut((seconds - SETS + 0.16) / 0.5)),
      heat: heat(seconds),
    };
  });
  addSplash(theatre, SPLASH);
  addMist(theatre, 6, {
    light: '176 192 216', reach: [1.2, 4], from: FAILS, to: 3.1, strength: 0.26,
  });

  // It runs: each trickle at its own pace, by fits and starts, with a drop at its end that is heavier than the rest.
  const [neck, head] = [new CylinderGeometry(1, 0.62, 1, 18, 1, true).translate(0, 0.5, 0), new SphereGeometry(1, 22, 14)];
  const matter = chromeOf(theatre);
  const trickles = Array.from({ length: 9 }, (_, index) => {
    const share = (index + between(0.2, 0.8)) / 9;
    return {
      side: (share - 0.5) * 5.6, long: between(1.2, 6.6) * (index % 3 === 1 ? 1.15 : 0.75), wide: between(0.15, 0.33), late: between(0, 0.75), beat: between(3, 6), sway: between(-0.05, 0.05),
    };
  });
  trickles.forEach(({
    side, long, wide, late, beat, sway,
  }) => {
    const [thread, drop] = [new Mesh(neck, matter), new Mesh(head, matter)];
    const top = -Math.sqrt(Math.max(0, 3.3 ** 2 - side ** 2)) + 0.75;
    const lengthAt = (seconds: number) => {
      const age = Math.max(0, seconds - RUNS - late);
      return long * (1 - Math.exp(-0.95 * age - 0.13 * (1 - Math.cos(age * beat)))) + 0.4 * ease(age / 0.3);
    };
    theatre.put(thread, { order: 1, z: 0 }, [neck, matter], (seconds, span) => {
      const reach = lengthAt(seconds);
      const share = fitted(9, span) / 9;
      thread.visible = reach > 0.01;
      thread.position.set(theatre.x + side * share, theatre.y + (top - reach) * share, 0.02);
      thread.rotation.z = sway;
      thread.scale.set(wide * 0.86, reach * share + 0.2, wide * 0.5);
      matter.envMapRotation.set(0.25 * Math.sin(seconds * 1.7), 0.3 * Math.cos(seconds * 1.3), seconds * 1.9);
      heatUp(matter, heat(seconds));
    });
    theatre.put(drop, { order: 1, z: 0 }, [head], (seconds, span) => {
      const reach = lengthAt(seconds);
      const share = fitted(9, span) / 9;
      drop.visible = thread.visible;
      drop.position.set(theatre.x + side * share, theatre.y + (top - reach) * share, 0.03);
      // Rounder when it waits, longer when it goes.
      const runs = clamp01((reach - lengthAt(seconds - 0.05)) * 5);
      drop.scale.set(wide * (1.12 - 0.12 * runs), wide * (1.3 + 0.5 * runs), wide * 0.72);
    });
  });
  // The light that it had for a moment.
  theatre.sheet({
    map: paintSpot('255 120 40', 0.22), additive: true, order: 0, z: 0.006,
  }, (seconds) => ({ width: 13, opacity: 0.55 * envelope(seconds, [SETS - 0.2, SETS, SETS + 0.1, SETS + 1.1]) }));
};
