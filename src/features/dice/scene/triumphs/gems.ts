import { Color, LatheGeometry, Vector2 } from 'three';
import { GEM_NAMES, GEMS } from '../../model/gems';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { tossed } from '../disasters/mishaps';
import { addShockwave } from './decor';
import { addGleam } from './gleam';
import { addGrains, type Speck } from './grains';
import { addPlane } from './plane';
import { addGlints, paintSpot } from './props';
import { addSolids, matterOf } from './solids';
import { ease } from './sky';
import { around, type Theatre, type Triumph } from './theatre';

/** The die falls back, and the light goes through it: a rose of panes opens on the table, and stones of every colour jump out of it. */
const LANDS = 0.52;
const [LEAVES, GONE] = [2.75, 3.36];

/** What a cut stone does to the light that goes through it: fires that turn on the table, and shafts in the air. */
const FIRES = /* glsl */`
uniform vec3 uGem;
uniform vec3 uPale;
void main() {
  float away = length(vAt), angle = atan(vAt.y, vAt.x), side = TAU / 10.;
  float front = uFront * 7.5, there = smoothstep(front, front - .5, away) * smoothstep(6.6, 3.4, away);
  // Large panes of light, as those of a cut stone, that turn one over the other.
  vec3 light = vec3(0.);
  for (int layer = 0; layer < 2; layer++) {
    float rank = float(layer), around = angle + uTime * (rank > 0. ? -.5 : .34), pane = floor(around / side);
    float off = abs(fract(around / side) - .5), rim = away * cos((fract(around / side) - .5) * side) / (3.1 + rank * 1.9);
    float tone = .5 + .5 * sin(pane * 2.4 + rank * 2. + uTime * 2.2);
    light += mix(uGem, uPale, tone) * (.12 + .5 * tone) * smoothstep(1.02, 1., rim) * smoothstep(.1, 1., rim) * (1. - rank * .35);
    light += uPale * smoothstep(.04, .0, abs(rim - 1.)) * .7;
  }
  // The shafts, as broad as in any treasure room.
  float broad = smoothstep(.35, .5, abs(fract((angle + uTime * .3) / TAU * 9.) - .5)), thin = smoothstep(.4, .5, abs(fract((angle - uTime * .42) / TAU * 14.) - .5));
  light += vec3(1., .8, .38) * (broad * .75 + thin * .5) * exp(-away * .16);
  light = light * there + mix(vec3(1., .86, .6), uGem, .3) * .8 * exp(-away * .8);
  light *= uShown;
  gl_FragColor = vec4(light, .3 * min(1., max(light.r, max(light.g, light.b))));
}`;

const toneOf = (color: string) => {
  const { r, g, b } = new Color(color).convertLinearToSRGB();
  return { value: new Color().setRGB(r, g, b) };
};
/** The rose of light around the die: how far it has opened, and how bright it is. */
function addRose(theatre: Theatre, act: (seconds: number) => { front: number; shown: number } | null) {
  const { gem: { ramp } } = theatre;
  addPlane(theatre, FIRES, { uFront: 0, uShown: 0 }, { size: 14, uniforms: { uGem: toneOf(ramp[2] ?? ramp[0]), uPale: toneOf(ramp[4] ?? ramp[0]) } }, (seconds) => {
    const rose = act(seconds);
    return rose && { uFront: rose.front, uShown: rose.shown };
  });
}

/** They leave with the light, and are still turning in it when they fall. */
const DUST = /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  float gone = 1. - exp(-3.4 * age);
  vec2 side = vec2(cos(own.x), sin(own.x));
  at.xy += side * own.y * gone + vec2(sin(own.z + age * 1.9), cos(own.z * 1.6 + age * 1.4)) * .2 * age - vec2(0., .5) * age * age;
  at.z += 1.2 * gone;
  trail = side * own.y * .16 * exp(-5.5 * age);
  float turning = pow(.5 + .5 * sin(own.z * 9. + uTime * (5. + 4. * sin(own.z))), 5.);
  size *= smoothstep(0., .04, age) * (1. - smoothstep(own.w, own.w + .5, uTime));
  light = vec4(vec3(.35 + 1.6 * turning), 0.);
}`;

/** A brilliant, seen from any side: its table, its crown, and what lies under. */
const brilliant = () => new LatheGeometry([[0, -0.62], [0.96, -0.02], [1, 0.05], [0.62, 0.36], [0, 0.36]].map(([x, y]) => new Vector2(x, y)), 8).rotateX(Math.PI / 2);
const STONES = 26;

/** One stone of each colour of the set, many times: they are thrown up, fall back, and light the table around them. */
export const gems: Triumph = (theatre) => {
  const { gem: { ramp } } = theatre;
  theatre.strike({ at: LANDS, shake: 0.09 });
  theatre.lead((seconds) => {
    const flown = clamp01(seconds / LANDS);
    const leap = 4 * flown * (1 - flown);
    return { lift: 1.9 * leap, turn: TAU * easeOut(flown * 0.97), size: 1 + 0.12 * leap };
  });
  addRose(theatre, (seconds) => (seconds > LANDS && seconds < GONE ? {
    front: easeOut((seconds - LANDS) / 0.8), shown: envelope(seconds, [LANDS, LANDS + 0.05, LEAVES, GONE]) * (1 + 0.6 * Math.exp(-6 * (seconds - LANDS))),
  } : null));
  addShockwave(theatre, {
    at: LANDS, light: '255 214 120', reach: 15, strength: 0.8,
  });

  const colors = GEM_NAMES.map((name) => Number.parseInt(GEMS[name].ramp[2].slice(1), 16));
  const paths = Array.from({ length: STONES }, (_, index) => ({
    angle: around(index, STONES), size: between(0.3, 0.48), away: between(2, 5.4), up: between(3.6, 7.2), start: LANDS - 0.04 + between(0, 0.12), spin: [between(-7, 7), between(-7, 7), between(-4, 4)], lies: between(0, TAU), late: between(0, 0.3), pace: between(1.5, 3),
  }));
  const flightOf = ({
    angle, away, up, start, size,
  }: (typeof paths)[number], seconds: number) => {
    const age = seconds - start;
    if (age <= 0) return null;
    const { high, flown, landed } = tossed({
      up, from: 0.6, rest: size * 0.5, weight: 8, bounce: 0.36,
    }, age);
    // It slides a little further after its fall.
    const reach = 0.8 + (away - 0.8) * (flown * 0.86 + 0.14 * easeOut(landed / 0.6));
    return {
      x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, high, landed, age,
    };
  };
  const left = (seconds: number, late: number) => 1 - ease((seconds - LEAVES - late * 0.6) / 0.42);
  addSolids(theatre, STONES, {
    geometry: brilliant(),
    matter: matterOf(theatre, {
      metalness: 0.12, roughness: 0.05, envMapIntensity: 4.2, flatShading: true, emissive: 0xffffff, emissiveIntensity: 0.06,
    }),
    colors,
    order: 4,
  }, (index) => {
    const own = paths[index];
    return (piece, seconds) => {
      const place = flightOf(own, seconds);
      const shown = left(seconds, own.late);
      if (!place || !shown) return false;
      // It comes to rest on one of its sides.
      const still = clamp01(place.landed / 0.5);
      const age = Math.min(place.age, place.age - place.landed + 0.5 * easeOut(still));
      piece.position.set(place.x, place.y, place.high);
      piece.rotation.set(own.spin[0] * age, own.spin[1] * age, own.lies + own.spin[2] * age);
      piece.scale.setScalar(own.size * shown);
      return true;
    };
  });
  // What each of them lets through.
  theatre.swarm(STONES, {
    map: paintSpot('255 255 255', 0.12), colors, additive: true, order: 2, z: 0.03,
  }, (index) => {
    const own = paths[index];
    return (seconds) => {
      const place = flightOf(own, seconds);
      const shown = left(seconds, own.late);
      if (!place || !shown) return null;
      return { x: place.x, y: place.y, width: ((own.size * (4.6 + 1.6 * place.high)) / (1 + place.high * 0.5)) * shown * (1 + 0.06 * Math.sin(seconds * own.pace)) };
    };
  }, () => 0.85);

  addGrains(theatre, Array.from({ length: 220 }, (_, index): Speck => {
    const [angle, from] = [between(0, TAU), 0.95 * Math.sqrt(Math.random())];
    return {
      from: [Math.cos(angle) * from, Math.sin(angle) * from, 0.8],
      start: LANDS + between(0, 0.05) + (index % 4 === 0 ? between(0, 0.5) : 0),
      own: [angle + between(-0.3, 0.3), 0.6 + 6 * Math.random() ** 1.5, between(0, TAU), between(1.4, 2.7)],
      tone: index % 3 ? 0xffe2a0 : colors[index % colors.length],
      size: 0.08 + 0.2 * Math.random() ** 2.4,
    };
  }), { flight: DUST, until: GONE });
  addGlints(theatre, 18, { reach: [1.4, 5.2], from: LANDS });
  addGleam(theatre, {
    at: LANDS + 0.05, lasts: 0.55, light: ramp[4] ?? '#ffffff', strength: 0.6,
  });
  addGleam(theatre, {
    at: LANDS + 1.15, lasts: 0.7, light: ramp[4] ?? '#ffffff', strength: 0.5,
  });
};
