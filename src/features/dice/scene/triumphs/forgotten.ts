import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { addPuff } from '../disasters/mishaps';
import { channelsOf } from '../paint';
import {
  addGlints, addRays, addSparks, paintSpot,
} from './props';
import { around, thrown, type Triumph } from './theatre';

/** It shakes the dust off, and it shines again, as on its first day. */
const [SHAKES, CLEAN, LANDS] = [0.06, 0.42, 1.16];

export const forgotten: Triumph = (theatre) => {
  const { gem: { metal }, renew } = theatre;
  const light = channelsOf(metal[1]);
  theatre.strike({ at: CLEAN, shake: 0.05 }, { at: LANDS, shake: 0.1 });
  theatre.lead((seconds) => {
    const [shaking, flown] = [envelope(seconds, [SHAKES, SHAKES + 0.08, CLEAN - 0.03, CLEAN + 0.06]), clamp01((seconds - CLEAN) / (LANDS - CLEAN))];
    const leap = 4 * flown * (1 - flown);
    return { lift: 0.3 * shaking + 2 * leap, turn: Math.sin(seconds * 54) * 0.34 * shaking + TAU * easeOut(flown), size: 1 + 0.16 * leap };
  });
  let isNew = false;
  theatre.sheet({ order: 0 }, (seconds) => {
    if (!isNew && seconds >= CLEAN) {
      isNew = true;
      renew();
    }
    return null;
  });
  addPuff(theatre, 16, {
    at: SHAKES + 0.1, colors: [0xcbbfa6, 0xb3a68c, 0xe2d8c2], reach: [1.7, 3.6], size: [1.1, 2.3], strength: 0.6, lasts: 1.05,
  });
  const crumbs = 48;
  theatre.swarm(crumbs, { colors: [0xe6dcc6, 0xbfb296, 0x8d826c], order: 5, z: 2 }, (index) => {
    const [angle, speed, size, start, spin] = [around(index, crumbs, 2), between(4, 11), between(0.04, 0.12), between(SHAKES, CLEAN), between(-9, 9)];
    return (seconds) => {
      const age = seconds - start;
      if (age <= 0 || age > 0.8) return null;
      return {
        ...thrown({
          angle, speed, drag: 3.4, weight: 1.6,
        }, age),
        turn: spin * age,
        width: size * (1 - age / 0.8) * 1.4,
      };
    };
  });
  addRays(theatre, [light, '255 236 196'], 0.95, CLEAN);
  addSparks(theatre, 60, [Number.parseInt(metal[0].slice(1), 16), Number.parseInt(metal[1].slice(1), 16), 0xfff4d6], CLEAN);
  addGlints(theatre, 16, { from: CLEAN + 0.1 });
  // The light runs over it once, from one side to the other.
  theatre.sheet({
    map: paintSpot('255 255 255', 0.12), additive: true, order: 6, z: 3.4,
  }, (seconds) => {
    const way = (seconds - LANDS - 0.1) / 0.55;
    return way > 0 && way < 1 ? {
      x: -1.5 + 3 * way, y: 0.7 - 1.4 * way, turn: -0.44, width: 0.8, height: 3.4, opacity: 0.8 * Math.sin(way * Math.PI),
    } : null;
  });
};
