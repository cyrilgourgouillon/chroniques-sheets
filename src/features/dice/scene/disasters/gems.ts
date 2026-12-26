import { Color } from 'three';
import {
  between, clamp01, easeOut, TAU,
} from '../criticalEffect';
import { jaggedLine, paintBeam, type Point } from '../ribbons';
import { addGrains, type Speck } from '../triumphs/grains';
import { addPlane, CHANCE } from '../triumphs/plane';
import { pop, STAGE, type Triumph } from '../triumphs/theatre';
import { addPuff } from './mishaps';

/** No rose of light for this one: a small cloud comes for it at once, and for nobody else. It strikes, then rains on it for as long as it lies there. */
const [COMES, STRIKES] = [0.3, 0.5];
/** How high it hangs over the die. */
const HIGH = 3.75;

const CLOUD = /* glsl */`
float puff(vec2 at, vec2 middle, float size) { return length(at - middle) - size; }
void main() {
  vec4 worn = texture2D(uClouds, vAt * .11 + vec2(uTime * .03, 0.)), fine = texture2D(uClouds, vAt * .26 - vec2(uTime * .05, 0.));
  vec2 at = vAt - vec2(uAside, ${HIGH.toFixed(2)});
  at.y *= 1. + .05 * uShakes;
  float edge = min(min(puff(at, vec2(-2.05, -.15), .85), puff(at, vec2(-1.05, .4), 1.1)), min(min(puff(at, vec2(.25, .65), 1.3), puff(at, vec2(1.45, .2), 1.05)), puff(at, vec2(2.35, -.2), .75)));
  edge = max(edge, -at.y - .75) + (worn.r - .5) * .55 + (fine.g - .5) * .3;
  float cloud = smoothstep(.06, -.1, edge);
  // Pale above, heavy below, and its lumps are round.
  float lit = clamp(.42 + at.y * .3 + (fine.r - .5) * .9 - edge * .1, 0., 1.);
  vec3 color = mix(vec3(.13, .15, .23), vec3(.62, .68, .84), lit * lit) + vec3(.6, .68, 1.) * uFlash * (.35 + .8 * fine.g);
  gl_FragColor = vec4(color * cloud, cloud) * uShown;
}`;

const RAIN = /* glsl */`
${CHANCE}
uniform vec3 uStone;
void main() {
  // Only under the cloud. Three depths of drops, thick enough to be seen from afar.
  float under = smoothstep(2.75, 2.2, abs(vAt.x)) * smoothstep(${(HIGH - 0.55).toFixed(2)}, ${(HIGH - 0.9).toFixed(2)}, vAt.y) * smoothstep(-1.75, -1.2, vAt.y + .036 * vAt.x * vAt.x);
  float rain = 0.;
  for (int depth = 0; depth < 3; depth++) {
    float rank = float(depth);
    vec2 cell = vec2((vAt.x + vAt.y * .1) * (2.2 + rank * 1.4) + rank * 5., vAt.y * .5 + uTime * (3.4 - rank * .5));
    cell.y += chanceOf(vec2(floor(cell.x), rank)) * 7.;
    float drop = chanceOf(floor(cell)), off = fract(cell.x) - .5, along = fract(cell.y);
    rain += step(.38, drop) * smoothstep(.13, .05, abs(off)) * smoothstep(.1, .3, along) * smoothstep(.62, .55, along) * (1. - rank * .25);
  }
  // It has made a puddle, where each drop leaves a ring.
  vec2 pooled = (vAt - vec2(0., -1.15)) / vec2(3.1, 1.35) / max(.05, uWet);
  float pool = smoothstep(1., .94, length(pooled) + (texture2D(uClouds, vAt * .11).g - .5) * .3), rings = 0.;
  for (int ring = 0; ring < 6; ring++) {
    float rank = float(ring), round = uTime * 1.6 + rank / 6., age = fract(round);
    vec2 place = (chancesOf(vec2(floor(round), rank)) - .5) * vec2(4.6, 1.9) + vec2(0., -1.15);
    float off = length((vAt - place) * vec2(1., 2.1)) - age * .8;
    rings += exp(-off * off * 160.) * (1. - age);
  }
  vec2 below = vAt + vec2(0., 1.5);
  vec3 water = mix(vec3(.1, .14, .24), vec3(.34, .42, .62), smoothstep(.2, 1., length(pooled))) + uStone * .45 * exp(-dot(below, below) * .9) + vec3(.7, .8, 1.) * (rings * .8 + uFlash * .6);
  float hides = pool * .85, drops = min(1., rain) * under * uRain * .75;
  gl_FragColor = vec4(mix(water * hides, vec3(.68, .8, 1.) + uFlash, drops), max(hides, drops));
}`;

/** Where the lightning goes in, sparks come out. */
const SPARKS = /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  float gone = (1. - exp(-3.2 * age)) / 3.2;
  vec2 way = vec2(cos(own.x), sin(own.x)) * own.y;
  at.xy += way * gone - vec2(0., 5.) * age * age;
  trail = (way * exp(-3.2 * age) - vec2(0., 10.) * age) * .05;
  float left = max(0., 1. - age / own.w);
  size *= left;
  light = vec4(mix(vec3(.35, .45, 1.), vec3(1.5), left * left), 0.);
}`;

export const storm: Triumph = (theatre) => {
  const { gem: { ramp } } = theatre;
  // It does not stop before somebody sends it away.
  theatre.lasts(Infinity);
  theatre.strike({ at: STRIKES, shake: 0.18 });
  theatre.lead((seconds) => {
    const struck = seconds - STRIKES;
    const start = struck > 0 ? Math.exp(-7 * struck) : 0;
    return { lift: struck > 0 ? 0.9 * start * Math.sin(Math.min(1, struck / 0.2) * Math.PI) : 0, turn: 0.12 * Math.sin(struck * 46) * start, x: 0.07 * Math.sin(struck * 70) * start };
  });
  const { r, g, b } = new Color(ramp[2] ?? ramp[0]).convertLinearToSRGB();
  // A single flash, softened: repeated ones are unsafe for photosensitive players.
  addPlane(theatre, RAIN, { uWet: 0, uRain: 0, uFlash: 0 }, {
    size: STAGE, order: 4, z: 0.01, uniforms: { uStone: { value: new Color().setRGB(r, g, b) } },
  }, (seconds) => (seconds > STRIKES ? {
    uWet: easeOut((seconds - STRIKES) / 1.4),
    uRain: clamp01((seconds - STRIKES - 0.1) / 0.25),
    uFlash: Math.exp(-5 * (seconds - STRIKES)),
  } : null));
  addPlane(theatre, CLOUD, {
    uShown: 0, uAside: 0, uShakes: 0, uFlash: 0,
  }, { size: STAGE, order: 5, z: 0.05 }, (seconds) => (seconds > COMES - 0.3 ? {
    uShown: clamp01((seconds - COMES + 0.3) / 0.12),
    // It arrives in a hurry, and goes a little too far.
    uAside: -6 * (1 - pop((seconds - COMES + 0.3) / 0.34)) + 0.12 * Math.sin(seconds * 1.3),
    uShakes: seconds > STRIKES ? Math.sin((seconds - STRIKES) * 40) * Math.exp(-6 * (seconds - STRIKES)) : 0,
    uFlash: seconds > STRIKES ? Math.exp(-5 * (seconds - STRIKES)) : 0,
  } : null));

  // From the cloud to the die.
  const strike = jaggedLine([between(-0.7, 0.7), HIGH - 0.6], [0, 0.35], 8, 0.42);
  const branches = [2, 4, 6].map((step) => {
    const [fromX, fromY] = strike[step];
    const side = step % 4 ? 1 : -1;
    return jaggedLine([fromX, fromY], [fromX + side * between(1.2, 2.2), fromY - between(0.6, 1.5)], 4, 0.24);
  });
  const [halo, core] = [paintBeam('rgb(150 170 255 / 0.5)', 'rgb(96 110 255'), paintBeam('rgb(255 255 255)', 'rgb(196 212 255')];
  const lit = (seconds: number) => {
    const struck = seconds - STRIKES;
    return struck > -0.03 && (struck < 0.07 || (struck > 0.12 && struck < 0.42)) ? 1 - Math.max(0, struck) * 2.1 : 0;
  };
  ([[[strike], 1], [branches, 0.5]] as const).forEach(([lines, share]) => {
    theatre.strokes(lines as Point[][], {
      map: halo, additive: true, width: 2 * share, taper: share < 1 ? 1 : 0, order: 6, z: 1.8,
    }, (seconds) => ({ drawn: lit(seconds) > 0 ? 1 : 0, opacity: 0.85 * lit(seconds) }));
    theatre.strokes(lines as Point[][], {
      map: core, additive: true, width: 0.42 * share, taper: share < 1 ? 0.95 : 0.3, order: 7, z: 1.85,
    }, (seconds) => ({ drawn: lit(seconds) > 0 ? 1 : 0, opacity: lit(seconds) }));
  });
  addGrains(theatre, Array.from({ length: 130 }, (): Speck => ({
    from: [between(-0.4, 0.4), 0.35 + between(-0.3, 0.3), 1.5],
    start: STRIKES + between(0, 0.09),
    own: [between(0, TAU), between(4, 15), 0, between(0.3, 0.95)],
    tone: 0xffffff,
    size: between(0.08, 0.17),
  })), { flight: SPARKS, until: STRIKES + 1.1, order: 6 });
  // It smokes for a while, in the rain.
  addPuff(theatre, 14, {
    at: STRIKES + 0.05, colors: [0x5b6478, 0x7d879c, 0x434a5b], reach: [0.5, 1.7], size: [1.1, 2.4], strength: 0.5, lasts: 2.1, rises: 2.4,
  });
};
