import {
  Mesh, PlaneGeometry, Vector2, type IUniform,
} from 'three';
import { clamp01, easeOut } from '../criticalEffect';
import { createPainting, FRAMED } from './shaders';
import type { Span, Theatre } from './theatre';

/** What both eclipses need to know: the clouds that everything is made of, the course of what hides the sun, and the time. */
export const SKY_WIDE = /* glsl */`
#define TAU 6.2831853
varying vec2 vAt;
uniform vec2 uSpan;
uniform vec2 uCentre;
uniform sampler2D uClouds;
uniform vec2 uCourse;
uniform float uClock;
float turnOf(vec2 side) { return atan(side.y, side.x) / TAU; }`;

/** How far the rays turn in a second, in turns. */
const DRIFT = 0.016;
/** How far the crown goes, in radii of the sun. */
export const FARTHEST = 3.6;

/** What surrounds a hidden sun. `far` is how far one is from what hides it, in radii of the sun, and `grown` how much of it has come out. */
export const CROWN = /* glsl */`
vec3 crownAt(vec2 side, float turned, float far, float grown) {
  // It turns, as slowly as a sky does.
  float drift = uClock * ${DRIFT.toFixed(3)};
  turned += drift;
  side = mat2(cos(drift * TAU), sin(drift * TAU), -sin(drift * TAU), cos(drift * TAU)) * side;
  // Longer along the course of the moon and the planets, and combed by what nobody can see.
  float along = abs(dot(side, uCourse));
  float broad = texture2D(uClouds, vec2(turned * 2. + .1, .23 + uClock * .005)).r;
  float bent = turned + .012 * (texture2D(uClouds, vec2(turned * 3., far * .16 - uClock * .01)).g - .5) * min(far, 2.);
  float strands = texture2D(uClouds, vec2(bent * 7., far * .04 - uClock * .012)).r;
  float threads = texture2D(uClouds, vec2(bent * 9. + .3, far * .02 - uClock * .014)).b;
  float goes = (.26 + 1.25 * along * along * along) * (.5 + 1.1 * broad) * (.2 + .8 * grown);
  float combed = .22 + 1.15 * smoothstep(.22, .82, strands) * (.25 + 1.05 * threads);
  float glow = 1.1 * exp(-far * 8.) + .85 * exp(-far * 1.4 / goes) * combed + .06 * exp(-far * .5);
  // Nobody sees where it ends.
  return grown * glow * smoothstep(${FARTHEST.toFixed(1)}, 2., far) * mix(vec3(1., .97, .93), vec3(.66, .78, 1.), smoothstep(0., 1.2, far));
}`;

/** The light of day around the sun: a haze, and a few shafts. */
export const DAYLIGHT = /* glsl */`
vec3 dayAt(float turned, float far) {
  float haze = .62 * exp(-far * 2.4) + .2 * exp(-far * .55);
  float shafts = pow(texture2D(uClouds, vec2((turned + uClock * ${(DRIFT * 1.6).toFixed(3)}) * 3., .87 + uClock * .02)).r, 2.6) * exp(-far * .36) * .62;
  return vec3(1., .69, .3) * (haze + shafts);
}`;

/** What daylight hides: clouds of gas, where stars are born. They drift, the near ones a little faster than the far ones. */
export const NEBULA = /* glsl */`
vec3 nebulaAt(vec2 at, float clock) {
  vec2 far = at * .034 + vec2(clock * .006, .2), bent = texture2D(uClouds, far * 1.7 + .4).rg - .5;
  float cloud = texture2D(uClouds, far + bent * .16).r, veil = texture2D(uClouds, at * .061 - vec2(clock * .009, clock * .003) + bent * .22).g, fine = texture2D(uClouds, at * .13 + bent * .3).r;
  float dense = smoothstep(.34, 1.08, cloud * .72 + veil * .5), folds = 1. - abs(2. * veil - 1.);
  vec3 gas = mix(vec3(.16, .05, .42), vec3(.78, .16, .52), smoothstep(.3, .8, veil)) * dense + vec3(.04, .42, .55) * smoothstep(.5, .95, cloud * .4 + fine * .75) * .7;
  // Where it is thickest, it hides itself. On its folds, it glows.
  gas *= .72 + .36 * fine;
  gas += vec3(1., .62, .56) * pow(folds, 9.) * dense * .12;
  // The dust of stars that are too far to be told apart.
  float grit = texture2D(uClouds, at * .9).b * texture2D(uClouds, at * 1.37 + .5).b;
  gas += vec3(.86, .9, 1.) * smoothstep(.46, .7, grit) * (.25 + dense) * .8;
  return gas * .27;
}`;

/** The shadow of the moon comes over the page, and goes: `uShadow` is where it begins and where it ends, along its course. It is dusk on every side at once. */
export const NIGHTFALL = /* glsl */`
uniform float uShade;
uniform vec2 uShadow;
${NEBULA}
vec4 nightWith(vec3 light) {
  float ahead = dot(vAt, uCourse) + 5. * (texture2D(uClouds, vAt * .02).r - .5);
  float under = smoothstep(uShadow.x - 3.5, uShadow.x + 3.5, ahead) * (1. - smoothstep(uShadow.y - 3.5, uShadow.y + 3.5, ahead));
  float low = length((vAt + uCentre) / uSpan) * 1.42;
  vec3 dusk = vec3(.01, .013, .042) + vec3(.1, .045, .13) * smoothstep(.55, 1., low) + vec3(.62, .25, .08) * .5 * pow(smoothstep(.72, 1.08, low), 2.);
  if (under > .01) dusk += nebulaAt(vAt, uClock);
  float dark = max(uShade, under * .97);
  float lit = min(1., max(light.r, max(light.g, light.b)));
  return vec4(mix(vec3(.02, .02, .045) * uShade, dusk, under) * dark * (1. - lit * .6) + light, 1. - (1. - dark) * (1. - lit));
}`;

/** The blow of a sun that goes out: how far its front has gone from what hides it, in die radii, and how strong it still is. */
export type Shock = readonly [away: number, strength: number];

/** It leaves at once, and slows down as it fades. */
export function shockOf(seconds: number, { at, reach, lasts }: { at: number; reach: number; lasts: number }): Shock {
  const progress = clamp01((seconds - at) / lasts);
  return progress > 0 && progress < 1 ? [reach * easeOut(progress), (1 - progress) ** 1.1] : [0, 0];
}

/** `off` is how far one is from what hides the sun, in die radii: the front has the shape of whatever it leaves from. */
export const SHOCK = /* glsl */`
uniform vec2 uShock;
vec3 shockAt(float turned, float off) {
  float behind = uShock.x - off;
  // Nothing ahead of it, and the air that it has pushed right behind. It gets wider on its way.
  float wide = .1 + .028 * uShock.x;
  float front = behind > 0. ? exp(-behind / (wide * 1.6)) : exp(-behind * behind / (wide * wide * .16));
  float wake = behind > 0. ? exp(-behind / (wide * 9.)) : 0.;
  float combed = .55 + .9 * texture2D(uClouds, vec2(turned * 6., off * .05)).r;
  return uShock.y * (vec3(1., .98, .95) * front * 1.15 + vec3(.5, .66, 1.) * wake * .34 * combed);
}`;

/** What dazzles: the last point of the sun, then the first one. */
const GLARE = /* glsl */`
varying vec2 vAt;
uniform float uGlare;
uniform float uTilt;
void main() {
  float away = length(vAt);
  vec2 turned = mat2(cos(uTilt), sin(uTilt), -sin(uTilt), cos(uTilt)) * vAt;
  vec2 arms = abs(turned);
  float rays = exp(-arms.x * arms.y * 34.) * exp(-away * 1.15);
  float small = exp(-abs(arms.x * arms.x - arms.y * arms.y) * 26.) * exp(-away * 2.6);
  float streak = exp(-abs(vAt.y) * 15.) * exp(-abs(vAt.x) * .5);
  float edge = smoothstep(7., 4., away);
  vec3 light = vec3(1., .98, .93) * (1.6 * exp(-away * away * 13.) + rays * .95 + small * .5) + vec3(1., .82, .54) * (.75 * exp(-away * 2.3) + .15 * exp(-away * .6)) + vec3(.8, .88, 1.) * streak * .55;
  light *= uGlare * edge;
  gl_FragColor = vec4(light, min(1., max(light.r, light.b)));
}`;

/** How much of the view the glare may take, in die radii. */
const DAZZLED = 14;

/** A single point of the sun is left, on its edge. `placeAt` is measured from the middle of it. */
export function addGlare(theatre: Theatre, { glare, placeAt, tilt }: {
  glare: (seconds: number) => number;
  placeAt: (seconds: number, span: Span) => readonly [x: number, y: number];
  tilt: (span: Span) => number;
}) {
  const plane = new PlaneGeometry(1, 1);
  const own = { uGlare: { value: 0 }, uTilt: { value: 0 } };
  const frame = { uSpan: { value: new Vector2(DAZZLED, DAZZLED) }, uCentre: { value: new Vector2() } };
  const dazzle = createPainting(GLARE, { ...frame, ...own }, { vertexShader: FRAMED, meets: 'veil' });
  // It is in the eye of who looks at it: in front of everything.
  dazzle.depthTest = false;
  const point = new Mesh(plane, dazzle);
  point.scale.setScalar(DAZZLED);
  theatre.put(point, { order: 8, z: 0.002 }, [plane, dazzle], (seconds, span) => {
    own.uGlare.value = glare(seconds);
    own.uTilt.value = tilt(span) + 0.08 * seconds;
    const [aside, up] = placeAt(seconds, span);
    point.position.set(theatre.x + aside, theatre.y + up, 0.002);
    point.visible = own.uGlare.value > 0;
  });
}

/** The whole view, computed at once, and drawn under everything else. `change` gives back whether there is something to see. */
export function addBackdrop(theatre: Theatre, fragment: string, uniforms: Record<string, IUniform>, release: readonly { dispose: () => void }[], change: (seconds: number, span: Span) => boolean) {
  const plane = new PlaneGeometry(1, 1);
  const view = { uSpan: { value: new Vector2(1, 1) }, uCentre: { value: new Vector2(theatre.x, theatre.y) } };
  const paint = createPainting(fragment, { ...uniforms, ...view }, { vertexShader: FRAMED, meets: 'veil' });
  const backdrop = new Mesh(plane, paint);
  theatre.put(backdrop, { isWide: true, order: -2, z: 0.002 }, [plane, paint, ...release], (seconds, span) => {
    // A little more than the view: the whole table shakes.
    view.uSpan.value.set(span.width + 1, span.height + 1);
    backdrop.scale.set(span.width + 1, span.height + 1, 1);
    backdrop.visible = change(seconds, span);
  });
}
