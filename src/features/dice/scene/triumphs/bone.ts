import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { addShockwave } from './decor';
import { addGleam } from './gleam';
import {
  addEye, addGoldenSand, addLooseSigns, LANDS, LOOSE_KINDS, OPENS,
} from './horus';
import { addGlints, addSparks } from './props';
import { ease } from './sky';
import { around, pop, type Triumph } from './theatre';

/** The signs wake up around the die, and an eye of gold opens on it. What it looks at lights up. */
const [LEAVES, GONE] = [2.8, 3.36];
/** The light comes out once the lids are out of the way. */
const SHINES = OPENS + 0.16;
/** How many of each sign come off. */
const LOOSE = 4;

export const bone: Triumph = (theatre) => {
  theatre.strike({ at: LANDS, shake: 0.12 }, { at: SHINES, shake: 0.12 });
  theatre.lead((seconds) => {
    const flown = clamp01(seconds / LANDS);
    return { lift: 4 * flown * (1 - flown) * 2.3 + 0.35 * envelope(seconds, [SHINES, SHINES + 0.6, LEAVES, LEAVES + 0.3]), turn: TAU * easeOut(flown) };
  });
  addEye(theatre, { from: SHINES }, (seconds) => {
    const leaving = ease((seconds - LEAVES) / (GONE - LEAVES));
    return {
      // It closes at the end, and the light goes with it.
      opened: pop((seconds - OPENS) / 0.42) * (1 - ease((seconds - LEAVES) / 0.42)),
      glow: easeOut((seconds - SHINES) / 0.35) * (1 - leaving),
      reach: 0.35 + 0.65 * easeOut((seconds - SHINES) / 0.6),
      awake: clamp01((seconds - 0.04) / 0.62),
      wave: seconds > SHINES ? Math.exp(-3.4 * (seconds - SHINES)) : 0,
      shown: 1 - ease((seconds - LEAVES - 0.1) / (GONE - LEAVES - 0.1)),
    };
  });
  addShockwave(theatre, {
    at: SHINES, light: '255 214 130', reach: 12, strength: 0.35,
  });
  addSparks(theatre, 80, [0xffe9a8, 0xffb83c, 0x7ff0e4], SHINES);
  addGoldenSand(theatre, SHINES, LEAVES, GONE);
  // Signs that the light has set free: they rise in it, and fade.
  addLooseSigns(theatre, '255 200 96', LOOSE, (index) => {
    const [angle, size, start, lasts, sway] = [around(index, LOOSE * LOOSE_KINDS), between(0.55, 0.95), SHINES + 0.15 + (((index * 7) % (LOOSE * LOOSE_KINDS)) / (LOOSE * LOOSE_KINDS)) * 1.15, between(0.9, 1.3), between(-0.5, 0.5)];
    return (seconds) => {
      const share = (seconds - start) / lasts;
      if (share <= 0 || share >= 1) return null;
      const away = 2.1 + 3.5 * easeOut(share);
      return {
        x: Math.cos(angle + sway * share) * away, y: Math.sin(angle + sway * share) * away, turn: sway * share, width: size * Math.sin(Math.PI * share ** 0.7),
      };
    };
  });
  addGlints(theatre, 18, { color: '#fff2c8', reach: [2, 5.4], from: SHINES });
  addGleam(theatre, { at: SHINES + 0.08, lasts: 0.5, light: '#ffe6a8' });
  addGleam(theatre, {
    at: SHINES + 1.15, lasts: 0.6, light: '#8ff0e6', strength: 0.8,
  });
};
