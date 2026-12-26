import { Mesh, PlaneGeometry, Vector2 } from 'three';
import { cloudMapOnce } from '../cloudMap';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { EMBLEMS } from '../emblems';
import { paintTexture } from '../textures';
import { addShockwave } from './decor';
import { addGleam } from './gleam';
import { addGrains, type Speck } from './grains';
import { ivyOnce, IVY } from './ivy';
import { GOLD_LEAF, MINIATURE } from './miniature';
import { addGlints } from './props';
import { createPainting, FRAMED } from './shaders';
import { ease } from './sky';
import {
  fitted, STAGE, stageIn, type Theatre, type Triumph,
} from './theatre';

/** The page is painted around it while it is in the air. It lands in the middle of a miniature, and the ivy takes the whole margin. */
const [PAINTS, LANDS, GROWN, LEAVES, GONE] = [0.06, 0.86, 2.15, 2.85, 3.36];

const PAGE = /* glsl */`
varying vec2 vAt;
uniform sampler2D uIvy;
uniform sampler2D uChart;
uniform sampler2D uClouds;
uniform float uTime;
uniform float uPainted;
uniform float uGrown;
uniform float uSweep;
uniform float uShown;
uniform float uSmall;
${MINIATURE}
${GOLD_LEAF}
/** The page is a quarter of itself, four times. */
mat2 quarterAt(vec2 at, out float rank) {
  if (at.x >= 0.) {
    rank = at.y >= 0. ? 0. : 3.;
    return at.y >= 0. ? mat2(1., 0., 0., 1.) : mat2(0., 1., -1., 0.);
  }
  rank = at.y >= 0. ? 1. : 2.;
  return at.y >= 0. ? mat2(0., -1., 1., 0.) : mat2(-1., 0., 0., -1.);
}
void main() {
  float soft = fwidth(vAt.x) * .9, rank;
  mat2 turn = quarterAt(vAt, rank);
  vec2 at = turn * vAt / (${IVY.toFixed(2)} * uSmall), across = turn * dFdx(vAt) / (${IVY.toFixed(2)} * uSmall), down = turn * dFdy(vAt) / (${IVY.toFixed(2)} * uSmall);
  vec4 crinkled = texture2D(uClouds, vAt * .21);
  vec3 toLight = normalize(vec3(cos(uTime * .9 + 2.2) * .8, sin(uTime * .9 + 2.2) * .8, 1.));
  // A light that goes over the whole page once it is finished.
  float off = dot(vAt, vec2(.8, -.6)) - uSweep + (crinkled.r - .5) * 1.2, sweep = exp(-off * off * .9);

  vec4 painted = textureGrad(uIvy, at, across, down);
  vec3 chart = textureGrad(uChart, at, across, down).rgb;
  float near = .0036;
  vec2 slope = vec2(texture2D(uChart, at + vec2(near, 0.)).b - texture2D(uChart, at - vec2(near, 0.)).b, texture2D(uChart, at + vec2(0., near)).b - texture2D(uChart, at - vec2(0., near)).b);
  // Back from the quarter to the page.
  slope = slope * turn * 1.5 + (crinkled.bg - .5) * .5;
  float age = uGrown - chart.r - rank * .035;
  float there = painted.a * smoothstep(0., .02, age) * step(max(at.x, at.y), .998);
  vec3 color = mix(painted.rgb, goldLeaf(slope, toLight, sweep), chart.g);
  // The brush has just left it: it is still wet, and it shines.
  color += vec3(1., .8, .42) * exp(-max(0., age) * 26.) * .9;

  // The miniature, from its middle to its frame. The brush leaves an uneven edge.
  vec2 frame = vAt / mix(1., uSmall, .7);
  float inside = frameOf(frame);
  float front = uPainted * 4.2 - length(frame) + (crinkled.g - .5) * 1.1;
  float laid = smoothstep(soft, -soft, inside) * smoothstep(0., .1, front);
  vec2 rise;
  vec4 tile = miniature(frame, inside, soft, vec3(.33, .095, .24), vec3(.17, .4, .38), rise);
  vec3 mosaic = mix(tile.rgb * (.86 + .3 * crinkled.r), goldLeaf(rise + (crinkled.bg - .5) * .5, toLight, sweep), tile.a) + vec3(1., .8, .42) * exp(-max(0., front) * 6.) * .7;
  color = mix(color, mosaic, laid);
  there = max(there, laid);
  // The die throws its shadow on it.
  color *= 1. - .55 * exp(-dot(vAt, vAt) * .55) * laid;
  // A little of the light of the gold hangs over the page.
  float halo = .16 * exp(-abs(length(vAt) - 3.) * .7) * uPainted + .12 * chart.g * painted.a * there;
  gl_FragColor = vec4(color * there + vec3(1., .72, .32) * halo, there) * uShown;
}`;

const held = <Kind>(value: Kind) => ({ value });

function addPage({ put, x, y }: Theatre) {
  const { paint: ivy, chart } = ivyOnce();
  const uniforms = {
    uIvy: held(ivy), uChart: held(chart), uClouds: held(cloudMapOnce()), uTime: held(0), uPainted: held(0), uGrown: held(0), uSweep: held(-20), uShown: held(1), uSmall: held(1), uSpan: held(new Vector2()),
  };
  const plane = new PlaneGeometry(1, 1);
  const paint = createPainting(PAGE, { ...uniforms, uCentre: held(new Vector2()) }, { vertexShader: FRAMED, meets: 'veil' });
  const page = new Mesh(plane, paint);
  put(page, { order: 0, z: 0.008 }, [plane, paint, ivy, chart, uniforms.uClouds.value], (seconds, span) => {
    // As large as a scene may be. The miniature has the size of the die.
    const size = Math.min(IVY * 2, fitted(STAGE + 0.6, span));
    page.scale.setScalar(size);
    uniforms.uSpan.value.setScalar(size);
    uniforms.uSmall.value = size / (IVY * 2);
    page.visible = seconds > PAINTS && seconds < GONE;
    uniforms.uTime.value = seconds;
    uniforms.uPainted.value = easeOut((seconds - PAINTS) / 0.7);
    // Faster at first, as what has been waiting for its turn.
    uniforms.uGrown.value = 1.22 * (1 - (1 - clamp01((seconds - 0.42) / (GROWN - 0.42))) ** 1.7);
    uniforms.uSweep.value = -13 + 26 * clamp01((seconds - 1.75) / 1.15);
    uniforms.uShown.value = 1 - ease((seconds - LEAVES) / (GONE - LEAVES));
    page.position.set(x, y, 0.008);
  });
}

/** The one that lives in the margin. It climbs on the frame, at its own pace. */
const paintSnail = () => paintTexture(256, (pen) => {
  const path = new Path2D(EMBLEMS.forgotten.path);
  pen.scale(4.6, 4.6);
  pen.translate(-24, -26);
  Object.assign(pen, { lineCap: 'round', lineJoin: 'round' });
  const draw = (strokeStyle: string, lineWidth: number) => {
    Object.assign(pen, { strokeStyle, lineWidth });
    pen.stroke(path);
  };
  draw('#1d0d12', 7.4);
  Object.assign(pen, { fillStyle: '#8c3530' });
  pen.arc(20.5, 23.5, 14.5, 0, TAU);
  pen.fill();
  draw('#efcf94', 4);
  draw('#fff6dc', 1.2);
});

/** Leaf of gold, thinner than a breath: it hangs in the air, and turns there. */
const FLAKES = /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  float gone = 1. - exp(-2.7 * age);
  vec2 side = vec2(cos(own.x), sin(own.x));
  at.xy += side * own.y * gone + smoothstep(.2, 1.2, age) * vec2(sin(own.z + age * 1.7), cos(own.z * 1.7 + age * 1.3)) * .3 - vec2(0., .16) * age * age;
  at.z += 1.5 * gone;
  trail = side * own.y * .07 * exp(-5. * age);
  float turning = abs(sin(own.z * 7. + age * (4. + 2.5 * sin(own.z))));
  size *= smoothstep(0., .05, age) * (.35 + .65 * turning) * (1. - smoothstep(own.w, own.w + .6, uTime));
  light = vec4(vec3(.6 + .9 * pow(turning, 3.)), 1.);
}`;

export const forgotten: Triumph = (theatre) => {
  const { gem: { metal } } = theatre;
  theatre.strike({ at: LANDS, shake: 0.1 });
  theatre.lead((seconds) => {
    const flown = clamp01(seconds / LANDS);
    const leap = 4 * flown * (1 - flown);
    return { lift: 1.9 * leap, turn: TAU * easeOut(flown * 0.96), size: 1 + 0.14 * leap };
  });
  addShockwave(theatre, {
    at: LANDS, light: '255 206 110', reach: 14, strength: 0.7,
  });
  addPage(theatre);
  addGrains(theatre, Array.from({ length: 620 }, (_, index): Speck => {
    const [angle, isLate] = [between(0, TAU), index % 3 === 0];
    const from = isLate ? between(2, 5.4) : 0.9 * Math.sqrt(Math.random());
    return {
      from: [Math.cos(angle) * from, Math.sin(angle) * from, isLate ? 0.1 : 0.7],
      start: isLate ? between(0.9, 2.1) : LANDS + between(0, 0.05),
      own: [angle + between(-0.4, 0.4), isLate ? between(0.2, 1) : 0.8 + 6.5 * Math.random() ** 1.6, between(0, TAU), between(2, 2.72)],
      tone: [0xe9b84c, 0xffdf8c, 0xd29a34, 0xfff0b8][index % 4],
      size: 0.05 + 0.15 * Math.random() ** 2.4,
    };
  }), { flight: FLAKES, until: GONE, isChip: true });
  theatre.sheet({ map: paintSnail(), order: 2, z: 0.03 }, (seconds, span) => {
    const small = 1 - 0.7 * (1 - (stageIn(span) * STAGE) / (IVY * 2));
    const [since, left] = [seconds - 1.05, envelope(seconds, [1.05, 1.25, LEAVES, GONE])];
    if (!left) return null;
    // It pulls itself forward, then gathers.
    const pace = Math.sin(since * 7) * 0.06;
    const angle = 2.28 - 0.3 * since - pace * 0.3;
    return {
      x: Math.cos(angle) * 1.86 * small, y: (1.72 + Math.sin(angle) * 1.86) * small, turn: angle - TAU / 4, width: 0.95 * (1 + pace), height: 0.95 * (1 - pace * 0.7), opacity: left,
    };
  });
  addGlints(theatre, 16, { color: '#fff2c8', reach: [1.6, 5.4], from: LANDS + 0.1 });
  addGleam(theatre, {
    at: LANDS + 0.04, lasts: 0.6, light: metal[1], strength: 0.5,
  });
  addGleam(theatre, {
    at: 1.95, lasts: 0.7, light: metal[1], strength: 0.5,
  });
};
