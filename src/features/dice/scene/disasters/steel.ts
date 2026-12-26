import { OctahedronGeometry } from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { addShockwave } from '../triumphs/decor';
import { addGrains, type Speck } from '../triumphs/grains';
import { addGlints, paintSpot } from '../triumphs/props';
import { ease } from '../triumphs/sky';
import { addSolids, matterOf } from '../triumphs/solids';
import { pourMetal } from '../triumphs/steel';
import { pop, type Triumph } from '../triumphs/theatre';

/** The star of blades of the 20, already forged. It opens, it shines, it turns. Then it rusts, it jams, and it falls to pieces. */
const [OPENS, RUSTS, JAMS, CRUMBLES] = [0.46, 1.05, 1.95, 2.1];
const [FLAKES, CHIPS] = [150, 9];

/** `own`: how far aside, how fast it falls, its phase, and how long it lasts. */
const FLAKE = /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  // Light ones: they do not fall straight.
  at.xy += vec2(own.x * age + sin(own.z + age * 5.) * .16, -own.y * age * age);
  float spin = own.z + age * 7.;
  trail = vec2(cos(spin), sin(spin)) * .06;
  size *= smoothstep(0., .08, age) * max(0., 1. - age / own.w);
  light = vec4(vec3(.8 + .35 * sin(spin * 2.)), .95);
}`;

/** How far it has turned: fast, then slower and slower as it seizes up, in jerks, and then not at all. */
const turnAt = (seconds: number) => {
  const age = Math.max(0, seconds - OPENS);
  const free = Math.min(age, RUSTS + 0.15 - OPENS);
  const stuck = clamp01((seconds - RUSTS - 0.15) / (JAMS - RUSTS - 0.15));
  // Three times, it still finds the strength.
  const jerks = [0.12, 0.45, 0.8].reduce((sum, at) => sum + ease((stuck - at) / 0.09), 0);
  return -1.4 * (1 - easeOut(age / 0.5)) + 0.75 * free + 0.085 * jerks;
};

export const rusted: Triumph = (theatre) => {
  theatre.lasts(3.45);
  theatre.lead((seconds) => {
    const progress = clamp01(seconds / OPENS);
    const age = seconds - JAMS;
    return {
      lift: 4 * progress * (1 - progress) * 2.2,
      // It is the axle of the whole thing: what jams the star shakes it.
      turn: TAU * easeOut(progress) + (age > 0 ? 0.1 * Math.sin(age * 42) * Math.exp(-8 * age) : 0),
    };
  });
  theatre.strike({ at: OPENS, shake: 0.14 }, { at: JAMS, shake: 0.12 });

  theatre.sheet({ map: paintSpot('0 0 0', 0.55), order: 0, z: 0.005 }, (seconds) => ({ y: -0.18, width: 11 * easeOut((seconds - OPENS) / 0.4), opacity: 0.62 * clamp01((seconds - OPENS) / 0.2) }));
  pourMetal(theatre, (seconds) => ({
    pool: seconds > OPENS ? 0.02 : 0,
    star: pop((seconds - OPENS) / 0.34),
    ripple: 0,
    turn: turnAt(seconds),
    heat: 0,
    rust: clamp01((seconds - RUSTS) / (JAMS + 0.35 - RUSTS)),
    eaten: 0.48 * easeOut((seconds - CRUMBLES) / 1.1),
  }), true);
  addShockwave(theatre, {
    at: OPENS, light: '220 232 255', reach: 12, lasts: 0.4, strength: 0.6,
  });
  // It was so beautiful.
  addGlints(theatre, 5, { color: '#ffffff', reach: [2, 4.4], from: OPENS + 0.1 });

  // What comes off it: some flakes, from where it is eaten, and a few pieces of blade.
  addGrains(theatre, Array.from({ length: FLAKES }, (_, index): Speck => {
    const [angle, away] = [between(0, TAU), between(0.9, 4.2)];
    return {
      from: [Math.cos(angle) * away, Math.sin(angle) * away, 0.5], start: index % 5 ? between(CRUMBLES - 0.1, CRUMBLES + 0.45) : between(RUSTS + 0.3, CRUMBLES), own: [between(-0.5, 0.5), between(3, 6.5), between(0, TAU), between(0.55, 0.88)], tone: [0xb4561c, 0x7a3110, 0xd9853c][index % 3], size: between(0.05, 0.13),
    };
  }), {
    flight: FLAKE, until: 3.44, isChip: true, order: 3,
  });
  const chips = Array.from({ length: CHIPS }, (_, index) => ({
    angle: ((index + between(-0.3, 0.3)) / CHIPS) * TAU, away: between(3, 4.4), start: CRUMBLES + 0.08 + index * 0.035 + between(0, 0.04), spin: between(-7, 7), wide: between(0.1, 0.2), tall: between(0.26, 0.5),
  }));
  addSolids(theatre, CHIPS, {
    geometry: new OctahedronGeometry(1, 0),
    matter: matterOf(theatre, {
      color: 0x8a3d16, metalness: 0.1, roughness: 0.95, flatShading: true,
    }),
    order: 3,
  }, (index) => (piece, seconds) => {
    const {
      angle, away, start, spin, wide, tall,
    } = chips[index];
    const age = seconds - start;
    if (age <= 0 || age > 0.95) return false;
    piece.position.set(Math.cos(angle) * away + Math.cos(angle) * age * 0.6, Math.sin(angle) * away - 6.5 * age ** 2, 0.6);
    piece.rotation.set(spin * age * 0.5, spin * age * 0.3, angle - Math.PI / 2 + spin * age);
    piece.scale.set(wide, tall, 0.05).multiplyScalar(envelope(age, [0, 0.05, 0.6, 0.95]) || 0.0001);
    return true;
  });
};
