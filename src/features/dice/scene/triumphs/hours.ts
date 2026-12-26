import { stageIn, type Theatre } from './theatre';
import { addPlane } from './plane';

/** What turns behind the hours: the sand of all of them, the wake of the hand, and the light of the one that it stops on. */
const HOURS = /* glsl */`
void main() {
  vec2 at = vAt / uSmall;
  float away = length(at), turn = atan(at.x, at.y) / TAU, worn = texture2D(uClouds, at * .09).r;
  // Two arms of sand, that wind towards the die.
  float wound = log(max(away, .2)) * .55 + uTime * .16 * uRuns;
  float arms = pow(.5 + .5 * cos((turn * 2. + wound * 1.6) * TAU), 2.6);
  float grit = texture2D(uClouds, vec2(turn * 3. + wound * 1.4, away * .12 - uTime * .04)).b * texture2D(uClouds, vec2(turn * 5. - wound, away * .21)).g;
  float inside = smoothstep(5.1, 4.2, away) * smoothstep(.6, 1.6, away);
  vec3 sand = mix(vec3(.85, .42, .1), vec3(1., .86, .5), grit * 1.8);
  vec3 light = sand * (arms * (.12 + 1.7 * grit) + .1 * worn) * inside * uShown;
  // The hand leaves a wake, as anything that goes fast.
  float behind = fract(uHand - turn);
  light += vec3(1., .74, .32) * exp(-behind * 5.5) * smoothstep(.9, 2.2, away) * smoothstep(4.95, 4.7, away) * uRuns * .75 * uShown;
  // It strikes: every hour sends out its light, and that one more than all of the others.
  float rays = pow(.5 + .5 * cos(turn * TAU * 20.), 10.), hour = exp(-pow(abs(fract(turn - uHour + .5) - .5) * 20., 2.) * 1.6);
  light += mix(vec3(1., .8, .42), vec3(1., .16, .1), uWrong) * uStruck * (rays * .8 * smoothstep(6.3, 3., away) * smoothstep(1., 2.4, away) + hour * 1.7 * smoothstep(5.6, 2., away) * smoothstep(.9, 1.6, away));
  // Wrong: the glass of the dial cracks, from the hour to the other side.
  vec2 from = 4.45 * vec2(sin(uHour * TAU), cos(uHour * TAU)), off = at - from;
  float far = length(off), spoke = atan(off.y, off.x) + (texture2D(uClouds, off * .16).r - .5) * 1.1 + (texture2D(uClouds, off * .5).g - .5) * .3;
  float line = abs(fract(spoke / TAU * 11. + .5) - .5) * far * .58, crack = smoothstep(.045, .012, line) * smoothstep(uCrack * 11., uCrack * 11. - 1., far) * smoothstep(5.2, 5., away) * smoothstep(.1, .5, far);
  light += vec3(1., .62, .56) * crack * .85;
  light = mix(light, light * vec3(1., .45, .4), uWrong * .6);
  gl_FragColor = vec4(light, .35 * max(light.r, max(light.g, light.b)));
}`;

/** `hand` and `hour` in turns, from the top. */
export const addHours = (theatre: Theatre, act: (seconds: number) => { hand: number; hour: number; runs: number; shown: number; struck: number; wrong: number; crack: number }) => addPlane(theatre, HOURS, {
  uHand: 0, uHour: 0, uRuns: 0, uShown: 0, uStruck: 0, uWrong: 0, uCrack: 0, uSmall: 1,
}, { size: 12.8, order: 0, z: 0.004 }, (seconds, span) => {
  const {
    hand, hour, runs, shown, struck, wrong, crack,
  } = act(seconds);
  return shown > 0 ? {
    uHand: hand, uHour: hour, uRuns: runs, uShown: shown, uStruck: struck, uWrong: wrong, uCrack: crack, uSmall: Math.min(1, stageIn(span) * 1.18),
  } : null;
});

/** Sand that turns with the hours, and goes where they go. `after` says what it does in the end. */
export const sandFlight = (after: string) => /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  float away = own.x, turn = own.y + age * (2.6 / (.6 + away * .4)) ;
  at.xy = vec2(cos(turn), sin(turn)) * away;
  at.z = .5 + .3 * sin(own.z + age * 2.);
  trail = vec2(-sin(turn), cos(turn)) * .2;
  float wave = pow(.5 + .5 * sin(own.z * 7. + uTime * 4.), 3.);
  size *= smoothstep(0., .4, age);
  light = vec4(vec3(.6 + 1.1 * wave), .1);
${after}
}`;
