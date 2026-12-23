import { DoubleSide, PlaneGeometry } from 'three';
import { between, clamp01, TAU } from '../criticalEffect';
import { addGlints, addRays, addSparks } from './props';
import { addSolids, matterOf } from './solids';
import { around, type Triumph } from './theatre';

const CONFETTI = [0xffc21f, 0xf8506e, 0x2ecb8c, 0xa06cff, 0x3fbcf8];

/** The party that everybody starts with: light, sparks, and confetti that shine as they turn. */
export const gems: Triumph = (theatre) => {
  addRays(theatre, ['255 214 120']);
  addSparks(theatre, 72, [0xfff4cf, 0xffc65a, 0xff9d3c]);
  addGlints(theatre, 14);
  const foil = matterOf(theatre, {
    metalness: 0.15, roughness: 0.32, envMapIntensity: 2, side: DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.07,
  });
  addSolids(theatre, 150, {
    geometry: new PlaneGeometry(0.15, 0.24), matter: foil, colors: CONFETTI, order: 3,
  }, (index) => {
    const [angle, speed] = [around(index, 150), between(2.8, 8.7)];
    const [turn, flip, over, sway] = [between(-5, 5), between(3, 10), between(-7, 7), between(0, TAU)];
    const delay = index % 3 === 0 ? 0.22 : 0;
    return (piece, seconds) => {
      const age = seconds - delay;
      const left = 1 - clamp01((seconds - 2.5) / 0.85);
      if (age <= 0 || !left) return false;
      const drift = (1 - Math.exp(-1.7 * age)) / 1.13;
      piece.position.set(Math.cos(angle) * speed * drift + Math.sin(sway + age * 3.4) * 0.3 * age, (Math.sin(angle) * speed + 3.1) * drift - 2.2 * age ** 2, 0.3);
      piece.rotation.set(sway + flip * age, over * age, turn * age);
      piece.scale.setScalar(left);
      return true;
    };
  });
};
