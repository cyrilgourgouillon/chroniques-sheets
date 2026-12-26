import {
  between, clamp01, easeOut, TAU,
} from '../criticalEffect';
import { addMist, addShockwave } from '../triumphs/decor';
import { FLAKE } from '../triumphs/frost';
import { addGrains, type Speck } from '../triumphs/grains';
import { addPlane } from '../triumphs/plane';
import { ease } from '../triumphs/sky';
import { pop, stageIn, type Triumph } from '../triumphs/theatre';

/** The same snowflake comes down, just as beautiful. It is too warm in here. */
const [LANDS, MELTS, POOLS] = [0.46, 0.95, 1.5];

/** What is left of it: water, with a ring for each drop that falls in. */
const POOL = /* glsl */`
void main() {
  vec2 at = (vAt / uSmall - vec2(0., -2.5)) / vec2(4.3, 1.75) / max(uPool, .02);
  vec4 worn = texture2D(uClouds, vAt * .13);
  float edge = length(at) + (worn.r - .5) * .42, water = smoothstep(1., .955, edge);
  float rings = 0.;
  for (int ring = 0; ring < 7; ring++) {
    float rank = float(ring), round = uTime * 1.5 + rank / 7., age = fract(round), salt = floor(round) * 1.7 + rank * 2.9;
    vec2 place = vec2(fract(sin(salt * 12.9) * 437.5) - .5, fract(sin(salt * 78.2) * 437.5) - .5) * vec2(5.4, 1.9) + vec2(0., -2.4);
    float off = length((vAt / uSmall - place) * vec2(1., 2.3)) - age * 1.1;
    rings += exp(-off * off * 110.) * (1. - age) * (1. - age);
  }
  vec3 color = mix(vec3(.09, .24, .44), vec3(.3, .62, .9), smoothstep(.1, 1., edge));
  color += vec3(.85, .96, 1.) * (smoothstep(.035, .0, abs(edge - .93)) * .75 + rings * .8 + .35 * smoothstep(.62, .75, texture2D(uClouds, vAt * vec2(.17, .42) + uTime * .03).g));
  gl_FragColor = vec4(color, .84) * water * uShown;
}`;

/** It drips, from everywhere at once. */
const DROPS = /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  float hangs = min(age, .3), falls = max(0., age - .3), down = 7.5 * falls * falls;
  float ground = -1.6 - 1.7 * own.x;
  at.y -= .12 * hangs + down;
  trail = vec2(0., -min(.5, falls * 1.1));
  size *= smoothstep(0., .25, age) * step(ground, at.y);
  light = vec4(1., 1., 1., .8);
}`;

export const thawed: Triumph = (theatre) => {
  // Something still moves in it: it goes on until somebody sends it away, or it would freeze.
  theatre.lasts(Infinity);
  theatre.strike({ at: LANDS, shake: 0.1 });
  theatre.lead((seconds) => {
    const flown = clamp01(seconds / LANDS);
    // It sinks a little, as in slush.
    return { lift: 4 * flown * (1 - flown) * 2.2, turn: TAU * easeOut(flown) + 0.03 * Math.sin(seconds * 2.6) * ease((seconds - POOLS) / 0.5) };
  });
  addPlane(theatre, POOL, { uPool: 0, uShown: 0, uSmall: 1 }, { size: 12.8, order: 0, z: 0.01 }, (seconds, span) => (seconds > POOLS - 0.3 ? { uPool: easeOut((seconds - POOLS + 0.3) / 1.5), uShown: 1, uSmall: stageIn(span) } : null));
  addPlane(theatre, FLAKE, {
    uGrown: 0, uTurn: 0, uSweep: 0, uShown: 0, uMelt: 0, uSmall: 1,
  }, { size: 12.8, order: 1, z: 0.02 }, (seconds, span) => (seconds > LANDS - 0.14 && seconds < 2.75 ? {
    uGrown: easeOut((seconds - LANDS + 0.14) / 0.42),
    uTurn: 2.4 * (1 - easeOut((seconds - LANDS + 0.14) / 0.6)) + 0.08,
    uSweep: -7 + 14 * ((seconds - LANDS) / 1.05),
    uShown: 1 - ease((seconds - MELTS - 0.75) / 0.6),
    uMelt: 1.05 * ease((seconds - MELTS) / 1.35),
    uSmall: stageIn(span) * (0.55 + 0.45 * pop((seconds - LANDS + 0.14) / 0.4)),
  } : null));
  addShockwave(theatre, {
    at: LANDS, light: '170 226 255', reach: 13, strength: 0.7,
  });
  addGrains(theatre, Array.from({ length: 130 }, (): Speck => {
    const [arm, away] = [(Math.floor(Math.random() * 6) / 6) * TAU + 0.52, between(1, 5)];
    return {
      from: [Math.cos(arm) * away, Math.sin(arm) * away * 0.9, 0.3], start: MELTS + 0.1 + between(0, 1.3), own: [Math.random(), 0, 0, 0], tone: 0xbfe6ff, size: between(0.1, 0.2),
    };
  }), { flight: DROPS, until: 3.8, order: 3 });
  // It steams.
  addMist(theatre, 7, {
    light: '190 220 240', reach: [0.8, 3.4], from: MELTS + 0.2, to: 3.1, strength: 0.17,
  });
};
