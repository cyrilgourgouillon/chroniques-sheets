import {
  CustomBlending, InstancedMesh, Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Vector2, ZeroFactor,
} from 'three';
import { cloudMapOnce } from '../cloudMap';
import { between } from '../criticalEffect';
import {
  addBackdrop, addGlare, CROWN, DAYLIGHT, FARTHEST, NIGHTFALL, SHOCK, SKY_WIDE, type Shock,
} from './crown';
import { createPainting, FRAMED } from './shaders';
import type { Span, Theatre } from './theatre';

/** A little larger than the sun: it has to hide it. */
export const MOON = 1.035;
/** How far its middle is from that of the sun when it starts to hide all of it. */
export const HIDDEN = MOON - 1;

/** How much of the sun is left to see, when the moon is this far from its middle. */
export function uncovered(away: number) {
  if (away >= 1 + MOON) return 1;
  if (away <= HIDDEN) return 0;
  const one = Math.acos((away * away + 1 - MOON * MOON) / (2 * away));
  const other = Math.acos((away * away + MOON * MOON - 1) / (2 * away * MOON));
  const kite = 0.5 * Math.sqrt((1 + MOON - away) * (away + 1 - MOON) * (away - 1 + MOON) * (away + 1 + MOON));
  return 1 - (one + MOON * MOON * other - kite) / Math.PI;
}

/** What the whole sky is at a time after the landing. Sizes are in die radii, and the place of the moon in radii of the sun. */
export interface Heaven {
  sun: number;
  /** From the middle of the sun to that of the moon, along its course. */
  moon: number;
  /** How much of the sun is left to see, from 0 to 1. */
  day: number;
  /** How dark the page is where nothing hides the sun. */
  shade: number;
  crown: number;
  /** The shadow of the moon on the page: where it begins and where it ends, along the course. */
  shadow: readonly [begins: number, ends: number];
  shock: Shock;
  /** The spots of light on the page, under the leaves. */
  spots: number;
}

const COMMON = /* glsl */`
${SKY_WIDE}
uniform float uSun;
uniform float uMoon;
uniform float uCrown;
/** 1 where the moon is. Its edge has mountains and valleys: the last rays go through these. */
float moonAt(vec2 at, float soft) {
  vec2 aside = at - uCourse * uMoon;
  float away = length(aside);
  if (away > 1.2) return 0.;
  float edge = ${MOON.toFixed(3)} + .011 * (texture2D(uClouds, vec2(turnOf(aside) * 4., .37)).b - .5);
  return smoothstep(edge + soft, edge - soft, away);
}`;

/**
 * The sun, what surrounds it and the night, in one picture: the moon is nowhere but where it hides something, and there
 * is no edge of it to be seen against the sky.
 */
const SKY = /* glsl */`
${COMMON}
${CROWN}
${DAYLIGHT}
${NIGHTFALL}
${SHOCK}
uniform float uDay;

vec3 heatOf(float heat) {
  vec3 color = mix(vec3(.62, .1, .01), vec3(1., .42, .06), smoothstep(0., .34, heat));
  color = mix(color, vec3(1., .76, .22), smoothstep(.3, .64, heat));
  return mix(color, vec3(1., .97, .84), smoothstep(.6, 1., heat));
}

void main() {
  float reach = length(vAt);
  vec2 side = vAt / max(reach, .0001);
  float away = reach / uSun;
  float soft = 1.2 * fwidth(away);
  float turned = turnOf(side);
  float far = max(0., away - 1.);
  float moon = moonAt(vAt / uSun, soft);
  float disc = smoothstep(1. + soft, 1. - soft, away);
  vec3 light = vec3(0.);

  if (disc > 0.) {
    // It is a ball, and it boils.
    float up = sqrt(max(0., 1. - away * away));
    vec2 at = side * asin(min(1., away)) * .5;
    vec2 slow = texture2D(uClouds, at * .7 + uClock * .006).rg - .5;
    float boils = texture2D(uClouds, at * 1.3 + slow * .12 + vec2(uClock * .012, 0.)).b * .6 + texture2D(uClouds, at * .9 - slow * .1).g * .4;
    light += disc * heatOf(.2 + .72 * pow(up, .55) + (boils - .5) * .62);
  }

  if (uCrown > 0. && far < ${FARTHEST.toFixed(1)} && moon < 1.) {
    light += crownAt(side, turned, far, uCrown);
    // All that is left of its fire: a few tongues, pink, on its edge.
    if (far < .4) {
      float jets = texture2D(uClouds, vec2(turned * 2. + .02 * sin(far * 20. + uClock), .61 + uClock * .006)).r;
      float grain = texture2D(uClouds, vec2(turned * 11. + far * .7, far * 1.3 - uClock * .05)).g;
      float high = .038 + .3 * pow(smoothstep(.66, .97, jets), 1.3);
      float flames = smoothstep(high, high * .45, far + (grain - .5) * .1) * (1. - disc) * (.45 + .75 * grain);
      light = mix(light, vec3(1., .1 + .42 * grain * grain, .26 + .3 * grain), min(1., flames * 1.25) * uCrown);
    }
  }
  if (uShock.y > 0.) light += shockAt(turned, reach - uSun * ${MOON.toFixed(3)});
  light *= 1. - moon;

  // By day, its edge melts into the air, where nothing hides it.
  float bare = length(side - uCourse * uMoon) - ${MOON.toFixed(3)};
  if (far < .4 && uCrown < 1.) light += (1. - disc) * (1. - uCrown) * smoothstep(0., .07, bare) * vec3(1., .62, .16) * exp(-far * (17. + 26. * texture2D(uClouds, vec2(turned * 7., .61 + uClock * .02)).g));
  // The air shines in front of the moon as well, but nobody sees it over the sun.
  if (uDay > 0. && disc < 1.) light += uDay * (1. - disc) * (.3 + .7 * smoothstep(-.25, .5, bare)) * dayAt(turned, far);
  gl_FragColor = nightWith(light);
}`;

/** The moon in front of the die, only over what shines behind it. Against the sun, nobody sees anything of its ground. */
const VEIL = /* glsl */`
${COMMON}
void main() {
  vec2 at = vAt / uSun;
  float away = length(at);
  float soft = 1.2 * fwidth(away);
  // Never further than its own width from the sun: beyond, there is nothing for it to hide.
  float hidden = moonAt(at, soft) * max(smoothstep(1. + soft, 1. - soft, away), uCrown * smoothstep(1.075, 1.05, away));
  // As dark as the sky, and no more.
  gl_FragColor = vec4(vec3(.007, .009, .026) * hidden, hidden);
}`;

/** Everything that hides the sun by pieces draws it: under the trees, each spot of light is a picture of it, upside down. */
const SPOTS = {
  vertex: /* glsl */`
varying vec2 vIn;
varying float vLit;
uniform float uClock;
void main() {
  vIn = position.xy * 2.;
  vec4 at = instanceMatrix * vec4(position, 1.);
  float own = instanceMatrix[3].x * 1.7 + instanceMatrix[3].y * 2.3;
  at.xy += .1 * vec2(sin(uClock * 1.3 + own), cos(uClock * 1.1 + own * 1.3));
  vLit = .62 + .38 * sin(uClock * 2.1 + own * 3.);
  gl_Position = projectionMatrix * modelViewMatrix * at;
}`,
  fragment: /* glsl */`
varying vec2 vIn;
varying float vLit;
uniform vec2 uCourse;
uniform float uMoon;
uniform float uSpots;
void main() {
  vec2 at = vIn * 1.25;
  float whole = smoothstep(1.12, .84, length(at));
  // Out of focus as well, and wide enough for nothing to be left around it.
  float bitten = smoothstep(${(MOON + 0.28).toFixed(3)}, ${(MOON + 0.02).toFixed(3)}, length(at + uCourse * uMoon));
  float lit = whole * (1. - bitten) * vLit * uSpots;
  gl_FragColor = vec4(vec3(1., .8, .46) * lit * .34, lit * .85);
}`,
};

const LEAVES = 130;

/** By chance, but none of them quite on another: each takes the emptiest of a few places. From -0.5 to 0.5. */
function scatter(count: number) {
  const places: (readonly [number, number])[] = [];
  const roomAt = ([x, y]: readonly [number, number]) => places.reduce((least, [left, up]) => Math.min(least, (x - left) ** 2 + (y - up) ** 2), 1);
  for (let place = 0; place < count; place += 1) {
    const tries = Array.from({ length: 4 }, () => [between(-0.5, 0.5), between(-0.5, 0.5)] as const);
    places.push(tries.reduce((best, one) => (roomAt(one) > roomAt(best) ? one : best)));
  }
  return places;
}

const held = <Kind>(value: Kind) => ({ value });

/** Everything there is in the sky but the stars and the planets. `sparks` are the moments when a single point of the sun is left, and on which side. */
export function addHeaven(theatre: Theatre, { course, at, sparks }: {
  course: (span: Span) => number;
  at: (seconds: number, span: Span) => Heaven;
  sparks: readonly { side: 1 | -1; glare: (seconds: number) => number }[];
}) {
  const { put, x, y } = theatre;
  const shared = {
    uClouds: held(cloudMapOnce()), uSun: held(1), uCourse: held(new Vector2(1, 0)), uMoon: held(2), uCrown: held(0), uClock: held(0),
  };
  const sky = {
    uDay: held(0), uShade: held(0), uShadow: held(new Vector2(99, 99)), uShock: held(new Vector2()),
  };
  addBackdrop(theatre, SKY, { ...shared, ...sky }, [shared.uClouds.value], (seconds, span) => {
    const {
      sun, moon, crown, day, shade, shadow, shock,
    } = at(seconds, span);
    const angle = course(span);
    shared.uSun.value = sun;
    shared.uMoon.value = moon;
    shared.uCrown.value = crown;
    shared.uClock.value = seconds;
    shared.uCourse.value.set(Math.cos(angle), Math.sin(angle));
    sky.uDay.value = day;
    sky.uShade.value = shade;
    sky.uShadow.value.set(...shadow);
    sky.uShock.value.set(...shock);
    return shade > 0;
  });

  const plane = new PlaneGeometry(1, 1);
  const disc = held(new Vector2());
  const veil = createPainting(VEIL, { ...shared, uSpan: disc, uCentre: held(new Vector2()) }, { vertexShader: FRAMED, meets: 'veil' });
  // Drawn over the die, but where the sun is: seen from above, anything higher would be further from the middle.
  veil.depthTest = false;
  const front = new Mesh(plane, veil);
  put(front, { order: 5, z: 0.002 }, [plane, veil], () => {
    const wide = shared.uSun.value * 2.3;
    disc.value.setScalar(wide);
    front.scale.setScalar(wide);
    front.visible = Math.abs(shared.uMoon.value) < 1 + MOON;
  });

  sparks.forEach(({ side, glare }) => addGlare(theatre, {
    glare,
    tilt: course,
    placeAt: (_, span) => [side * Math.cos(course(span)) * shared.uSun.value, side * Math.sin(course(span)) * shared.uSun.value],
  }));

  // The light that goes through the leaves makes holes in the shade.
  const uSpots = held(0);
  const spots = createPainting(SPOTS.fragment, { ...shared, uSpots }, { vertexShader: SPOTS.vertex, meets: 'veil' });
  Object.assign(spots, {
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
  });
  const leaves = scatter(LEAVES).map(([left, up]) => ({ left, up, size: 0.42 + 1.05 * Math.random() ** 2 }));
  const ground = new InstancedMesh(plane, spots, LEAVES);
  ground.frustumCulled = false;
  const matrix = new Matrix4();
  let laidFor = '';
  put(ground, { isWide: true, order: -1, z: 0.003 }, [spots, ground], (seconds, span) => {
    const { spots: strength } = at(seconds, span);
    uSpots.value = strength;
    ground.visible = strength > 0;
    const wanted = `${span.width} ${span.height}`;
    if (wanted === laidFor) return;
    laidFor = wanted;
    leaves.forEach(({ left, up, size }, index) => {
      const [across, high] = [left * span.width * 1.04, up * span.height * 1.04];
      // None of them on the sun itself.
      const isClear = Math.hypot(across - x, high - y) > 3.4;
      ground.setMatrixAt(index, matrix.makeScale(isClear ? size : 0, isClear ? size : 0, 1).setPosition(across, high, 0));
    });
    ground.instanceMatrix.needsUpdate = true;
  });
}
