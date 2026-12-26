import { OctahedronGeometry } from 'three';
import {
  between, clamp01, easeOut, TAU,
} from '../criticalEffect';
import { addShockwave } from './decor';
import { addGrains, type Speck } from './grains';
import { addPlane } from './plane';
import { addGlints } from './props';
import { addSolids, matterOf } from './solids';
import { ease } from './sky';
import {
  around, pop, stageIn, type Triumph,
} from './theatre';

/** A snowflake as large as the scene slams down under the die, freezes what is around it, then bursts. */
const [LANDS, BURSTS, GONE] = [0.5, 2.72, 3.36];

/** Cut like a crystal: each branch has a bright side and a dark one. */
export const FLAKE = /* glsl */`
/** How far from a branch, and on which side of it. */
vec2 branchAt(vec2 at, vec2 from, vec2 way, float far, float wide) {
  vec2 off = at - from;
  float along = clamp(dot(off, way), 0., far);
  return vec2(length(off - way * along) - wide * (1. - .62 * along / far), way.x * off.y - way.y * off.x);
}
vec2 nearer(vec2 one, vec2 other) { return one.x < other.x ? one : other; }
void main() {
  vec2 at = vAt / uSmall;
  // What melts sags, further down in some places than in others.
  float runs = texture2D(uClouds, vec2(at.x * .23, .4)).r, thaw = uMelt * (.55 + .9 * texture2D(uClouds, at * .1 + .2).g);
  at.y += thaw * thaw * (.7 + 1.5 * runs) * smoothstep(6., -3., at.y);
  float away = length(at), angle = atan(at.y, at.x) + uTurn, side = TAU / 6.;
  float rank = floor(angle / side + .5), fold = angle - rank * side, soft = fwidth(at.x) * 1.2;
  vec2 place = away * vec2(cos(fold), abs(sin(fold))), slant = vec2(.5, .866);
  vec2 ice = branchAt(place, vec2(.6, 0.), vec2(1., 0.), 4.9, .4);
  ice = nearer(ice, branchAt(place, vec2(1.75, 0.), slant, 1.65, .3));
  ice = nearer(ice, branchAt(place, vec2(2.75, 0.), slant, 1.5, .27));
  ice = nearer(ice, branchAt(place, vec2(3.75, 0.), slant, 1., .22));
  // In its middle, a plate with six sides.
  float plate = place.x * .866 + place.y * .5 - 1.72;
  ice = nearer(ice, vec2(max(plate, place.x - 1.8), sin(fold * 6.) * .4));
  // Rounder and rounder, then thinner and thinner.
  ice.x += (thaw * .34 - .12 * smoothstep(0., .4, thaw)) + (texture2D(uClouds, at * .22).r - .5) * .34 * min(1., thaw);
  float front = uGrown * 7., there = smoothstep(soft, -soft, ice.x) * smoothstep(front, front - .35, away);
  // The light turns with it.
  float isUpper = step(0., ice.y) * 2. - 1., lit = .5 + .5 * isUpper * sign(sin(fold)) * sin(angle - uTurn + .9);
  vec3 color = mix(vec3(.2, .5, .84), vec3(.86, .97, 1.), smoothstep(.15, .85, lit * .8 + .25 * texture2D(uClouds, at * .2).b));
  color = mix(color, vec3(1.), smoothstep(-.11, -.03, ice.x) * .9);
  float sweep = dot(at, vec2(.8, -.6)) - uSweep;
  color += vec3(.8, .95, 1.) * exp(-sweep * sweep * 2.2) * .9;
  // Water has no sides: a light on its edge, and nothing else.
  float wet = smoothstep(.1, .8, thaw);
  color = mix(color, mix(vec3(.16, .4, .7), vec3(.92, .98, 1.), smoothstep(-.02, -.1, ice.x) * smoothstep(-.22, -.1, ice.x) * (.4 + .6 * step(0., at.x + at.y))), wet);
  // Frost creeps on the table, further in some places than in others.
  float creeps = away - uGrown * (4.6 + 1.5 * texture2D(uClouds, vec2(angle / TAU * 3., .37)).r + .9 * texture2D(uClouds, at * .13).g);
  float grit = texture2D(uClouds, at * .55).b * texture2D(uClouds, at * .31 + .4).b;
  float frost = smoothstep(.0, -1.6, creeps) * (.2 + 1.5 * grit) * .55 * (1. - min(1., uMelt * 1.3));
  vec3 light = vec3(.74, .9, 1.) * frost;
  float hides = frost * .6;
  light = mix(light, color, there);
  hides = max(hides, there * mix(.96, .72, wet));
  gl_FragColor = vec4(light, hides) * uShown;
}`;

/** Snow, only around the die. */
const SNOW = /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  at.xy += vec2(sin(own.x + age * 1.6) * .5, -own.y * age);
  float left = 1. - smoothstep(own.w - .5, own.w, uTime);
  size *= smoothstep(0., .25, age) * left * smoothstep(6.4, 5., length(at.xy));
  light = vec4(1., 1., 1., .6);
}`;

export const frost: Triumph = (theatre) => {
  theatre.strike({ at: LANDS, shake: 0.13 }, { at: BURSTS, shake: 0.09 });
  theatre.lead((seconds) => {
    const flown = clamp01(seconds / LANDS);
    return { lift: 4 * flown * (1 - flown) * 2.4, turn: TAU * easeOut(flown) };
  });
  addPlane(theatre, FLAKE, {
    uGrown: 0, uTurn: 0, uSweep: 0, uShown: 0, uMelt: 0, uSmall: 1,
  }, { size: 12.8, order: 1, z: 0.02 }, (seconds, span) => (seconds > LANDS - 0.14 && seconds < BURSTS + 0.22 ? {
    uGrown: easeOut((seconds - LANDS + 0.14) / 0.42),
    // It spins as it comes, then hardly moves.
    uTurn: 2.4 * (1 - easeOut((seconds - LANDS + 0.14) / 0.7)) + seconds * 0.12,
    uSweep: -7 + 14 * (((seconds - LANDS) / 1.05) % 1.6),
    uShown: 1 - ease((seconds - BURSTS) / 0.2),
    uMelt: 0,
    // Flat, and a little too large when it lands. It swells before it bursts.
    uSmall: stageIn(span) * (0.55 + 0.45 * pop((seconds - LANDS + 0.14) / 0.4)) * (1 + 0.06 * ease((seconds - BURSTS + 0.16) / 0.16)),
  } : null));
  addShockwave(theatre, {
    at: LANDS, light: '170 226 255', reach: 14, strength: 0.9,
  });
  addShockwave(theatre, {
    at: BURSTS, light: '200 238 255', reach: 12, strength: 0.6,
  });
  // What the blow sends up, then what is left of the flake.
  const ice = matterOf(theatre, {
    metalness: 0.25, roughness: 0.05, envMapIntensity: 3.2, flatShading: true,
  });
  addSolids(theatre, 72, {
    geometry: new OctahedronGeometry(1), matter: ice, colors: [0xdff6ff, 0x8fd0ff, 0xffffff, 0x5fb2f0], order: 4,
  }, (index) => {
    const isLast = index >= 26;
    const [angle, speed, up, size, spin] = [around(index, isLast ? 46 : 26), between(4, 10), between(3, 8), between(0.12, 0.34), between(-9, 9)];
    const [start, from] = isLast ? [BURSTS + 0.06, between(1.4, 5)] : [LANDS, 0.9];
    return (piece, seconds) => {
      const age = seconds - start;
      const left = 1 - ease((age - 0.22) / 0.4);
      if (age <= 0 || left <= 0) return false;
      const reach = from + (speed * (1 - Math.exp(-2.4 * age))) / 2.4;
      piece.position.set(Math.cos(angle) * reach, Math.sin(angle) * reach, 0.6 + up * age - 9 * age ** 2);
      piece.rotation.set(spin * age, spin * 0.7 * age, angle - TAU / 4);
      piece.scale.set(size * 0.5 * left, size * 1.7 * left, size * 0.5 * left);
      return true;
    };
  });
  addGrains(theatre, Array.from({ length: 260 }, (): Speck => ({
    from: [between(-6, 6), between(-2, 7.5), 1.9], start: LANDS + between(0, 1.4), own: [between(0, TAU), between(1.4, 3), 0, between(3, 3.36)], tone: 0xf2fbff, size: 0.1 + 0.2 * Math.random() ** 2,
  })), { flight: SNOW, until: GONE });
  addGlints(theatre, 14, { color: '#ffffff', reach: [1.6, 5.4], from: LANDS });
};
