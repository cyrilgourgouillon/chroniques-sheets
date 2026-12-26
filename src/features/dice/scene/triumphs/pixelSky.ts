import { addPlane, CHANCE } from './plane';
import { stageIn, type Theatre } from './theatre';

/** The size of a square of this screen, and the pictures it shows in a second. */
export const SQUARE = 0.24;
export const FRAMES_A_SECOND = 12;
const GRID = /* glsl */`
${CHANCE}
/** A pattern of dots for the tones that this screen does not have. */
float woven(vec2 cell) {
  vec2 four = mod(cell, 4.), two = floor(four / 2.), one = mod(four, 2.);
  return (mod(two.x * 2. + two.y * 3., 4.) + 4. * mod(one.x * 2. + one.y * 3., 4.) + .5) / 16.;
}`;

/** What turns behind a level that has just been cleared: broad rays in two tones, and stars that blink. All of it in squares. */
const CLEARED = /* glsl */`
${GRID}
void main() {
  float clock = floor(uTime * ${FRAMES_A_SECOND.toFixed(1)}) / ${FRAMES_A_SECOND.toFixed(1)};
  vec2 cell = floor(vAt / ${SQUARE.toFixed(2)} + .5), at = cell * ${SQUARE.toFixed(2)} / uSmall;
  float away = length(at), turn = atan(at.y, at.x) / TAU + clock * .035, dots = woven(cell);
  float front = uFront * 7.;
  // It has no edge: fewer and fewer squares.
  float there = step(dots, clamp((6.3 - away) * .42, 0., 1.)) * step(away, front);
  float ray = step(.5, fract(turn * 12.)), near = clamp(1.35 - away * .2, 0., 1.);
  vec3 dark = mix(vec3(.09, .07, .24), vec3(.2, .12, .46), step(dots, near)), pale = mix(vec3(.24, .16, .58), vec3(.5, .26, .86), step(dots, near * .8));
  vec3 color = mix(dark, pale, ray);
  // The light of the die, in three steps.
  color = mix(color, vec3(.98, .5, .72), step(dots, 1.5 - away * .62));
  color = mix(color, vec3(1., .87, .45), step(dots, 1.25 - away * .72));
  // A ring goes through it from time to time, as in the credits of these games.
  float ring = abs(away - mod(clock * 5., 9.));
  color = mix(color, vec3(.36, .92, 1.), step(ring, .2) * .8);
  float star = chanceOf(cell * 1.7 + 3.1), blinks = step(.35, fract(clock * (.8 + star) + star * 9.));
  color = mix(color, vec3(1.), step(.978, star) * blinks);
  gl_FragColor = vec4(color, 1.) * there * uShown;
}`;
export const addCleared = (theatre: Theatre, act: (seconds: number) => { front: number; shown: number }) => addPlane(theatre, CLEARED, { uFront: 0, uShown: 0, uSmall: 1 }, { size: 12.96, order: 0, z: 0.004 }, (seconds, span) => {
  const { front, shown } = act(seconds);
  return front > 0 && shown > 0 ? { uFront: front, uShown: shown, uSmall: stageIn(span) } : null;
});

/** An explosion of these times: four tones of fire, one of smoke, and holes in it more and more. */
const BLAST = /* glsl */`
${GRID}
void main() {
  float clock = floor(uTime * ${FRAMES_A_SECOND.toFixed(1)}) / ${FRAMES_A_SECOND.toFixed(1)};
  vec2 cell = floor(vAt / ${SQUARE.toFixed(2)} + .5), at = cell * ${SQUARE.toFixed(2)} / uSmall;
  float away = length(at), angle = atan(at.y, at.x), dots = woven(cell);
  vec2 heading = at / max(away, .01);
  float lump = texture2D(uClouds, at * .1 - heading * clock * .12).r * .7 + texture2D(uClouds, at * .23 - heading * clock * .2 + .3).g * .5;
  float reach = uBlast * (4.5 + .9 * sin(angle * 5. + 1.) + .5 * sin(angle * 9.));
  float heat = (reach - away) / max(reach, .1) + (lump - .6) * 1.1 - uCold * 1.15;
  heat += (dots - .5) * .12;
  vec3 color = vec3(.17, .13, .2);
  float there = step(-.02, heat + .24 * (1. - uCold)) * step(uCold * 1.05 - .1, lump + dots * .25);
  color = mix(color, vec3(.72, .14, .24), step(.02, heat));
  color = mix(color, vec3(1., .42, .13), step(.16, heat));
  color = mix(color, vec3(1., .82, .27), step(.32, heat));
  color = mix(color, vec3(1.), step(.52, heat));
  // The air that it pushes away: one square wide.
  float ring = step(abs(away - uBlast * 5.6 - uCold * 1.2), .16) * step(uCold, .4) * step(away, 6.3);
  color = mix(color, vec3(1., .95, .75), ring);
  gl_FragColor = vec4(color, 1.) * max(there * step(away, reach + 1.), ring) * step(.01, uBlast);
}`;
export const addBlast = (theatre: Theatre, act: (seconds: number) => { blast: number; cold: number }) => addPlane(theatre, BLAST, { uBlast: 0, uCold: 0, uSmall: 1 }, { size: 14.4, order: 6, z: 2.05 }, (seconds, span) => {
  const { blast, cold } = act(seconds);
  return blast > 0 && cold < 1 ? { uBlast: blast, uCold: cold, uSmall: stageIn(span) } : null;
});
