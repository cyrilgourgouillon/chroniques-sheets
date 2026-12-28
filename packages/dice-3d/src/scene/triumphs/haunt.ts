import { between, TAU } from '../criticalEffect';
import { addGrains, type Speck } from './grains';
import { addPlane } from './plane';
import { stageIn, type Theatre } from './theatre';

/** What a phylactery is full of: breaths that wind around it, in or out, and a heart that is not dead. */
const BREATHS = /* glsl */`
void main() {
  vec2 at = vAt / uSmall;
  float away = max(length(at), .05), turn = atan(at.y, at.x) / TAU, deep = log(away);
  // The way in is the way out, the other way round.
  float wound = turn + deep * .3;
  vec4 broad = texture2D(uClouds, vec2(wound * 3., deep * .34 + uFlow));
  vec4 thin = texture2D(uClouds, vec2(wound * 6. + .3 + (broad.g - .5) * .3, deep * .62 + uFlow * 1.7));
  float body = smoothstep(.42, .9, broad.r * .72 + thin.g * .42), thread = pow(1. - abs(2. * thin.r - 1.), 9.);
  float inside = smoothstep(6.3, 3.6, away) * smoothstep(.5, 1.5, away);
  vec3 light = mix(vec3(.42, .01, .07), vec3(1., .22, .36), body) * body * .85 + vec3(1., .7, .78) * thread * (.15 + body) * .75;
  light = mix(light, vec3(dot(light, vec3(.33))) * vec3(.9, .82, .86), uDead) * inside * uPower;
  // Each beat goes through all of it.
  float off = away - uFront, beat = exp(-off * off * (off > 0. ? 14. : 1.6)) * uBeat * smoothstep(6.4, 4., away);
  light += vec3(1., .3, .42) * beat * (.35 + body) + vec3(1., .16, .28) * uBeat * exp(-away * .75) * .6;
  gl_FragColor = vec4(light, .3 * light.r);
}`;
interface Haunting { power: number; flow: number; beat: number; front: number; dead?: number }
export const addBreaths = (theatre: Theatre, act: (seconds: number) => Haunting) => addPlane(theatre, BREATHS, {
  uPower: 0, uFlow: 0, uBeat: 0, uFront: 0, uDead: 0, uSmall: 1,
}, { size: 12.8, order: 0, z: 0.004 }, (seconds, span) => {
  const {
    power, flow, beat, front, dead = 0,
  } = act(seconds);
  return power > 0 || beat > 0 ? {
    uPower: power, uFlow: flow, uBeat: beat, uFront: front, uDead: dead, uSmall: stageIn(span),
  } : null;
});
/** A heart that beats at these moments: twice in a row, each time. */
export const beatsAt = (moments: readonly number[]) => {
  const beats = moments.flatMap((at) => [[at, 1], [at + 0.17, 0.65]] as const);
  return (seconds: number) => beats.reduce((last, [at, strength]) => (seconds >= at ? { beat: strength * Math.exp(-3.4 * (seconds - at)), front: 0.8 + (seconds - at) * 8 } : last), { beat: 0, front: 0 });
};

/** Sparks of souls, that go round and round, closer and closer. `after` says what happens to them. */
export const swirling = (after: string) => /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  float left = clamp(age / own.w, 0., 1.), away = mix(own.y, .5, left * left), turn = own.x + 5.5 * left * left + age * .8;
  vec2 way = vec2(cos(turn), sin(turn)), side = vec2(-way.y, way.x);
  at.xy = way * away;
  at.z = .4 + left;
  trail = (side * .5 - way * .3) * left * .9;
  size *= smoothstep(0., .12, left) * smoothstep(1., .9, left);
  light = vec4(mix(vec3(.9, .16, .3), vec3(1.5, .9, 1.), left * left), 0.);
${after}
}`;
export const sparksOfSouls = (count: number, [from, to]: readonly [number, number]) => Array.from({ length: count }, (): Speck => ({
  from: [0, 0, 0.4], start: between(from, to), own: [between(0, TAU), between(3, 5.6), Math.random(), between(0.5, 0.95)], tone: 0xffffff, size: 0.07 + 0.13 * Math.random() ** 2,
}));
/** Out of the die, in long threads that rise as they turn. */
export const ESCAPING = /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  float line = floor(own.x * 9.) / 9. * 6.2832, late = own.y * .75, time = max(0., age - late);
  float away = .6 + 3.6 * time + .5 * time * time, turn = line + 1.5 * time + .35 * sin(time * 5. + line * 3.);
  vec2 way = vec2(cos(turn), sin(turn));
  at.xy = way * away + vec2(0., .9 * time * time) + (vec2(fract(own.z * 7.), own.z) - .5) * .22 * (1. + time);
  trail = (way * 3.6 + vec2(-way.y, way.x) * away * 1.5) * .05;
  size *= step(late, age) * max(0., 1. - time / own.w);
  light = vec4(mix(vec3(.95, .14, .3), vec3(1.5, 1., 1.1), 1. - time / own.w), 0.);
}`;
export const escapees = (count: number, at: number) => Array.from({ length: count }, (): Speck => ({
  from: [0, 0, 0.8], start: at, own: [Math.random(), Math.random(), Math.random(), between(0.6, 1.15)], tone: 0xffffff, size: 0.1 + 0.16 * Math.random() ** 2,
}));
