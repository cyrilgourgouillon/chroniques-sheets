import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { addShockwave } from '../triumphs/decor';
import {
  addEmbers, addEye, addJets, addLooseSigns, addTears, LANDS, LOOSE_KINDS, OPENS,
} from '../triumphs/horus';
import { addSparks } from '../triumphs/props';
import { ease } from '../triumphs/sky';
import type { Triumph } from '../triumphs/theatre';
import { addPuff } from './mishaps';

/** The same eye, but somebody should have let it sleep. It opens at once, red, it weeps embers, and it draws all of the light in before it closes. */
const [WAKES, DRAWS, CLOSES] = [0.95, 1.8, 2.5];
/** How many of each sign fall. */
const LOOSE = 5;

export const cursed: Triumph = (theatre) => {
  theatre.lasts(3.45);
  theatre.strike({ at: LANDS, shake: 0.14 }, { at: CLOSES + 0.16, shake: 0.12 });
  theatre.lead((seconds) => {
    const flown = clamp01(seconds / LANDS);
    // It is held in there, and shivers.
    const held = envelope(seconds, [OPENS, OPENS + 0.3, CLOSES, CLOSES + 0.15]);
    return { lift: 4 * flown * (1 - flown) * 2.3, turn: TAU * easeOut(flown) + 0.035 * held * Math.sin(seconds * 31) };
  });
  addEye(theatre, { isCursed: true, from: OPENS }, (seconds) => {
    const drawn = ease((seconds - DRAWS) / (CLOSES - DRAWS));
    return {
      opened: easeOut((seconds - OPENS) / 0.16) * (1 - ease((seconds - CLOSES) / 0.18)),
      glow: easeOut((seconds - OPENS) / 0.2) * (1 - 0.35 * drawn) * (1 - 0.85 * ease((seconds - CLOSES) / 0.2)),
      reach: 0.3 + 0.7 * easeOut((seconds - OPENS) / 0.4) - 0.72 * drawn,
      // They go to sleep in the order in which they woke up, the last ones first.
      awake: clamp01((seconds - 0.04) / 0.4) - 1.1 * clamp01((seconds - DRAWS) / (CLOSES - DRAWS + 0.1)),
      wave: seconds > OPENS ? 0.8 * Math.exp(-4 * (seconds - OPENS)) : 0,
      shown: 1 - ease((seconds - CLOSES - 0.3) / 0.5),
      veins: easeOut((seconds - OPENS - 0.1) / 0.9),
    };
  });
  addShockwave(theatre, {
    at: OPENS, light: '255 70 40', reach: 12, strength: 0.6,
  });
  addSparks(theatre, 60, [0xffb070, 0xff4a22, 0xc01c10], OPENS);
  addEmbers(theatre, OPENS, CLOSES + 0.12);
  // The signs go out, and what is left of them falls.
  addLooseSigns(theatre, '255 74 40', LOOSE, (index) => {
    const share = (index + 0.5) / (LOOSE * LOOSE_KINDS);
    // The bottom of the circle first, on both sides.
    const angle = -TAU / 4 + (index % 2 ? 1 : -1) * share * TAU * 0.5;
    const [size, start, spin, aside] = [between(0.6, 0.9), DRAWS + share * (CLOSES - DRAWS) + between(0, 0.05), between(-3.5, 3.5), between(-0.7, 0.7)];
    return (seconds) => {
      const age = seconds - start;
      if (age <= 0 || age >= 0.75) return null;
      return {
        x: Math.cos(angle) * 5.35 + aside * age, y: Math.sin(angle) * 5.35 - 5.5 * age ** 2, turn: spin * age, width: size * (1 - age / 0.75) ** 0.7,
      };
    };
  });
  // It closes on a last breath.
  addPuff(theatre, 16, {
    at: CLOSES + 0.1, colors: [0x6a2a20, 0x8a4030, 0x4a3030], reach: [1, 3.4], size: [1.6, 3], strength: 0.6, lasts: 0.8, rises: 0.9,
  });
  // What was kept in there gets out, and the eye weeps for it.
  addJets(theatre, WAKES, CLOSES);
  addTears(theatre, WAKES - 0.2, CLOSES);
};
