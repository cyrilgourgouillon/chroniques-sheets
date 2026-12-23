import {
  CanvasTexture, Color, MirroredRepeatWrapping, SRGBColorSpace, Vector4, type IUniform, type MeshPhysicalMaterial,
} from 'three';
import type { Depth, Gem, Matter } from '../model/gems';
import { TAU } from './criticalEffect';
import { once } from './textures';

/** The time of the last picture, in seconds: what burns or drifts inside a die only does so while the dice are drawn. */
export const CLOCK = { value: 0 };

/** Always the same sky, whoever looks at it. */
function createChance(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const SKY_SIZE = 1024;
function paintSky(paint: (context: CanvasRenderingContext2D, chance: () => number) => void, seed: number) {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width: SKY_SIZE, height: SKY_SIZE });
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D unavailable');
  context.fillStyle = '#000';
  context.fillRect(0, 0, SKY_SIZE, SKY_SIZE);
  // Light adds up.
  context.globalCompositeOperation = 'lighter';
  paint(context, createChance(seed));
  const texture = new CanvasTexture(canvas);
  return Object.assign(texture, {
    wrapS: MirroredRepeatWrapping, wrapT: MirroredRepeatWrapping, colorSpace: SRGBColorSpace, anisotropy: 4,
  });
}

function shine(context: CanvasRenderingContext2D, x: number, y: number, size: number, tone: string, strength = 1) {
  const pen = context;
  const light = pen.createRadialGradient(x, y, 0, x, y, size);
  light.addColorStop(0, `rgb(${tone} / ${strength})`);
  light.addColorStop(0.28, `rgb(${tone} / ${strength * 0.5})`);
  light.addColorStop(1, `rgb(${tone} / 0)`);
  pen.fillStyle = light;
  pen.fillRect(x - size, y - size, size * 2, size * 2);
}

/** Figures that nobody has named yet, on a sky a unit wide. */
const FIGURES = [
  [[0.1, 0.74], [0.17, 0.66], [0.26, 0.7], [0.35, 0.63], [0.44, 0.69], [0.41, 0.81]],
  [[0.6, 0.1], [0.69, 0.17], [0.8, 0.13], [0.88, 0.24], [0.77, 0.31], [0.69, 0.17]],
  [[0.7, 0.62], [0.76, 0.73], [0.87, 0.75], [0.91, 0.86], [0.8, 0.9], [0.76, 0.73]],
  [[0.12, 0.16], [0.22, 0.22], [0.3, 0.14], [0.36, 0.25]],
] as const;

/** A galaxy whose heart is that of the die, small ones far behind it, and a few constellations. */
const skyOnce = once(() => paintSky((context, chance) => {
  const pen = context;
  const galaxy = (x: number, y: number, size: number, tilt: number, flat: number, stars: number) => {
    pen.save();
    pen.translate(x, y);
    pen.rotate(tilt);
    pen.scale(1, flat);
    shine(pen, 0, 0, size * 0.95, '70 80 200', 0.2);
    for (let star = 0; star < stars; star += 1) {
      const away = chance() ** 0.72;
      const turn = away * 6.6 + (star % 2) * Math.PI + (chance() - 0.5) * (1.05 - away * 0.55);
      const [left, up] = [Math.cos(turn) * away * size, Math.sin(turn) * away * size];
      if (star % 9 === 0) shine(pen, left, up, size * (0.06 + chance() * 0.09), ['92 120 255', '214 96 232', '96 190 255'][star % 3], 0.075 * (1.25 - away));
      const tone = away < 0.26 ? '255 236 206' : ['176 196 255', '255 255 255', '255 184 226'][star % 3];
      pen.fillStyle = `rgb(${tone} / ${(0.22 + 0.7 * chance()) * (1.15 - away)})`;
      const dot = 0.7 + chance() ** 5 * 2.6;
      pen.fillRect(left, up, dot, dot / flat);
    }
    shine(pen, 0, 0, size * 0.34, '255 214 160', 0.6);
    shine(pen, 0, 0, size * 0.1, '255 250 236', 1);
    pen.restore();
  };
  galaxy(SKY_SIZE * 0.5, SKY_SIZE * 0.5, SKY_SIZE * 0.4, 0.5, 0.62, 9000);
  galaxy(SKY_SIZE * 0.14, SKY_SIZE * 0.44, SKY_SIZE * 0.075, -0.6, 0.4, 700);
  galaxy(SKY_SIZE * 0.87, SKY_SIZE * 0.52, SKY_SIZE * 0.06, 1.2, 0.55, 500);
  for (let star = 0; star < 1300; star += 1) shine(pen, chance() * SKY_SIZE, chance() * SKY_SIZE, 1.2 + chance() ** 9 * 7, ['255 255 255', '190 212 255', '255 232 196'][star % 3], 0.5 + 0.5 * chance());
  pen.strokeStyle = 'rgb(168 196 255 / 0.62)';
  pen.lineWidth = 2;
  FIGURES.forEach((figure) => {
    pen.beginPath();
    figure.forEach(([x, y], index) => (index ? pen.lineTo(x * SKY_SIZE, y * SKY_SIZE) : pen.moveTo(x * SKY_SIZE, y * SKY_SIZE)));
    pen.stroke();
    figure.forEach(([x, y]) => shine(pen, x * SKY_SIZE, y * SKY_SIZE, 15, '214 228 255', 1));
  });
}, 11));

/** What is nearer: stars in red, and the clouds that the die gives its own colour in green. */
const nearSkyOnce = once(() => paintSky((context, chance) => {
  for (let star = 0; star < 340; star += 1) shine(context, chance() * SKY_SIZE, chance() * SKY_SIZE, 2.4 + chance() ** 7 * 15, '255 0 0', 0.4 + 0.6 * chance());
  for (let cloud = 0; cloud < 150; cloud += 1) {
    const [turn, away] = [chance() * TAU, chance() ** 0.6];
    shine(context, SKY_SIZE * (0.5 + Math.cos(turn) * away * 0.5), SKY_SIZE * (0.5 + Math.sin(turn) * away * 0.5), SKY_SIZE * (0.05 + chance() * 0.17), '0 255 0', 0.05 + 0.2 * chance() ** 2);
  }
}, 29));

const VERTEX = {
  common: /* glsl */`
varying vec3 vInAt;
varying vec3 vInFace;
varying vec3 vInRay;
varying vec3 vOnAt;
varying vec3 vOnFace;
varying vec2 vOnHeart;
varying float vOnHigh;`,
  main: /* glsl */`
vInAt = position;
vInFace = normal;
vec3 onTable = (modelMatrix * vec4(position, 1.)).xyz;
vOnAt = onTable;
vOnHeart = modelMatrix[3].xy;
vOnHigh = modelMatrix[3].z;
vOnFace = mat3(modelMatrix) * normal;
vInRay = transpose(mat3(modelMatrix)) * (onTable - cameraPosition);`,
};

/** The veins of `marble`, as the graphics card computes them, and numbers that look drawn at random. */
const COMMON = /* glsl */`
varying vec3 vInAt;
varying vec3 vInFace;
varying vec3 vInRay;
varying vec3 vOnAt;
varying vec3 vOnFace;
varying vec2 vOnHeart;
varying float vOnHigh;
uniform float uClock;
float swirl(vec3 p) {
  float bend = sin(p.x * 2.3 + p.z * 1.7) + sin(p.y * 2.9 - p.x * 1.3);
  float vein = sin(p.x * 3.1 + p.y * 2.2 - p.z * 2.6 + bend * 1.35);
  return vein * .6 + sin(vein * 2.4 + p.z * 3.7 + bend) * .4;
}
vec3 scatter(vec3 p) {
  return fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
}`;

/** The way of the light once it has gone through the face, in the space of the die. */
const INWARDS = (bent: number, face = 'vInFace') => `vec3 inwards = refract(normalize(vInRay), normalize(${face}), ${bent.toFixed(2)});`;
/** As if it went through a ball: what is inside goes on from one face to the next. */
const THROUGH_BALL = 'vInAt';

interface Inside {
  /** What the graphics card runs for each point, once it knows the colour and the finish of the face. */
  main: string;
  common?: string;
  uniforms: (gem: Gem, matter: Matter) => Record<string, IUniform>;
}

const tone = (hex: string) => ({ value: new Color(hex) });

/** What is really under the faces. `kept` is 1 on the numerals, which stay on the surface. */
const INSIDES: Record<Depth, Inside> = {
  // The sky does not turn with the die: it is a window.
  space: {
    common: /* glsl */`
uniform sampler2D uSky;
uniform sampler2D uNear;
uniform vec3 uCloud;`,
    main: /* glsl */`
vec3 beyond = refract(normalize(vOnAt - cameraPosition), normalize(vOnAt - vec3(vOnHeart, vOnHigh)), .74);
vec2 slide = beyond.xy / max(.32, -beyond.z);
vec2 here = vOnAt.xy - vOnHeart;
vec2 place = (here + slide * .55) * .4 + vec2(.38, .43) + vOnHeart * .004;
vec3 sky = texture2D(uSky, place).rgb * .9;
sky += uCloud * pow(texture2D(uNear, place * .9 + .05).g, 1.3) * 1.75;
sky += vec3(.82, .9, 1.) * (texture2D(uNear, (here + slide * .3) * .34 + .31 + vOnHeart * .02).r * 1.1 + texture2D(uNear, (here.yx + slide.yx * .1) * .5 + .63 + vOnHeart * .035).r * .7);
diffuseColor.rgb = mix(vec3(.003, .004, .02), diffuseColor.rgb, kept);
totalEmissiveRadiance = mix(sky, totalEmissiveRadiance, kept);`,
    uniforms: ({ stain }) => ({ uSky: { value: skyOnce() }, uNear: { value: nearSkyOnce() }, uCloud: tone(stain?.[0] ?? '#3a48c8') }),
  },
  // Somebody is in there.
  soul: {
    common: /* glsl */`
uniform vec3 uTone;
uniform vec3 uLight;`,
    main: /* glsl */`
${INWARDS(0.72, THROUGH_BALL)}
vec3 at = vInAt;
vec3 heart = .26 * vec3(sin(uClock * .8), cos(uClock * .63), sin(uClock * .47 + 2.));
float wisps = 0.;
float light = 0.;
for (int step = 0; step < 7; step++) {
  at += inwards * .2;
  float inside = smoothstep(1., .5, length(at));
  vec3 aside = at - heart;
  float turned = 1. - abs(swirl(vec3(at.x * 1.1, at.y * .8 - uClock * .16, at.z * 1.1) + .5 * swirl(at * .55 + 3.)));
  wisps += inside * pow(turned, 11.) * .3;
  light += exp(-17. * dot(aside, aside)) * .3;
}
diffuseColor.rgb = mix(diffuseColor.rgb * .14, diffuseColor.rgb, kept);
totalEmissiveRadiance = mix(uTone * (wisps * .95 + light * .55) + uLight * (light * light * 1.1 + pow(wisps, 3.) * .9), totalEmissiveRadiance, kept);`,
    uniforms: ({ ramp }) => ({ uTone: tone(ramp[3]), uLight: tone(ramp[4]) }),
  },
  // Plates of colour at several depths: each of them only burns for who looks at it from the right side.
  fires: {
    common: /* glsl */`
uniform vec3 uFires[7];
vec3 fireAt(float hue) {
  float place = fract(hue) * 7.;
  int one = int(place);
  return mix(uFires[one % 7], uFires[(one + 1) % 7], smoothstep(.3, .7, fract(place)));
}`,
    main: /* glsl */`
${INWARDS(0.66)}
vec3 fires = vec3(0.);
for (int layer = 0; layer < 3; layer++) {
  float deep = float(layer);
  vec3 p = (vInAt + inwards * (.05 + deep * .24)) * (3.7 - deep * .5) + deep * 5.;
  vec3 base = floor(p - .5);
  vec3 plate = vec3(0.);
  float near = 9.;
  float next = 9.;
  for (int corner = 0; corner < 8; corner++) {
    vec3 cell = base + vec3(corner & 1, (corner >> 1) & 1, corner >> 2);
    vec3 own = scatter(cell);
    vec3 apart = p - cell - own;
    float away = dot(apart, apart);
    if (away < near) { next = near; near = away; plate = own; } else next = min(next, away);
  }
  vec3 side = normalize(plate * 2. - 1.);
  float facing = dot(side, inwards);
  float lit = smoothstep(.3, .95, abs(facing));
  fires += fireAt(plate.x + plate.y * .5 + facing * .34) * (.3 + lit) * smoothstep(0., .3, sqrt(next) - sqrt(near)) * (1. - deep * .24);
}
diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .62 * clamp(max(fires.r, max(fires.g, fires.b)), 0., 1.)) + fires * .34, diffuseColor.rgb, kept);
totalEmissiveRadiance = mix(totalEmissiveRadiance * .55 + fires * fires * .62, totalEmissiveRadiance, kept);`,
    uniforms: ({ stain = ['#ffffff'] }) => ({ uFires: { value: Array.from({ length: 7 }, (_, index) => new Color(stain[index % stain.length])) } }),
  },
  // Clear at the edges and cloudy in its heart, as any ice cube, with a crack or two and a little air.
  ice: {
    main: /* glsl */`
${INWARDS(0.77, THROUGH_BALL)}
float aside = length(cross(vInAt, inwards));
float cloudy = .27 * smoothstep(.72, .08, aside + .12 * swirl(vInAt * 1.7));
float cracked = 0.;
for (int plane = 0; plane < 2; plane++) {
  vec3 own = scatter(vec3(float(plane) * 3.7 + 1.3, 2.1, 5.9));
  vec3 side = normalize(own * 2. - 1.);
  float across = dot(side, inwards);
  float reach = ((own.y - .5) * .9 - dot(side, vInAt)) / (abs(across) < .04 ? .04 : across);
  vec3 at = vInAt + inwards * reach;
  float sheet = smoothstep(.72, .3, length(at)) * step(.03, reach) * step(reach, 1.8);
  cracked += sheet * (.06 + .5 * pow(1. - abs(swirl(at * 2.6 + own * 5.)), 6.));
}
float air = 0.;
for (int bubble = 0; bubble < 3; bubble++) {
  vec3 own = scatter(vec3(float(bubble) * 5.1 + .7, 7.3, 1.9));
  float away = length(cross((own * 2. - 1.) * .5 - vInAt, inwards)) / (.05 + .05 * own.x);
  air += smoothstep(1., .82, away) * (.2 + .6 * smoothstep(.45, .95, away));
}
float white = clamp(cloudy + cracked + air * .7, 0., 1.) * (1. - kept);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .95, 1.), white);
diffuseColor.a = mix(diffuseColor.a, 1., white * .8);
totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(.4, .78, 1.), white * .7);`,
    uniforms: () => ({}),
  },
  // The crust floats on something that is still liquid.
  lava: {
    common: /* glsl */`
uniform vec3 uFire[3];
float crust(vec3 p) { return swirl(p * 1.35) * .74 + swirl(p * 3.6) * .26; }`,
    main: /* glsl */`
${INWARDS(0.8)}
float split = abs(crust(vInAt));
float opened = 1. - smoothstep(.012, .165, split);
float flow = swirl((vInAt + inwards * .3) * 2.6 + vec3(0., uClock * .22, uClock * .1));
float heat = opened * (.86 + .34 * flow) + .5 * pow(opened, 5.);
vec3 molten = mix(uFire[0], uFire[1], smoothstep(.12, .62, heat));
molten = mix(molten, uFire[2], smoothstep(.72, 1.3, heat));
float around = 1. - smoothstep(.1, .62, split);
diffuseColor.rgb = mix(diffuseColor.rgb * mix(.8, .12, opened), diffuseColor.rgb, kept);
totalEmissiveRadiance = mix(molten * heat * 2.6 + uFire[0] * around * .17, totalEmissiveRadiance, kept);`,
    uniforms: ({ stain = ['#c8330f', '#ff7a1c', '#fff0c0'] }) => ({ uFire: { value: stain.slice(0, 3).map((hex) => new Color(hex)) } }),
  },
  // It boils, and it is redder where it turns away: a star has no sides.
  star: {
    common: /* glsl */`
uniform vec3 uHeat[4];`,
    main: /* glsl */`
float ahead = abs(dot(normalize(vInAt), normalize(vInRay)));
float boils = .5 * swirl(vInAt * 3.1 + vec3(0., uClock * .2, 0.)) + .5 * swirl(vInAt * 7.3 - vec3(uClock * .13));
float heat = clamp(.04 + .84 * pow(ahead, .9) + boils * .13, 0., 1.) * 3.;
vec3 burning = mix(uHeat[0], uHeat[1], clamp(heat, 0., 1.));
burning = mix(burning, uHeat[2], clamp(heat - 1., 0., 1.));
burning = mix(burning, uHeat[3], clamp(heat - 2., 0., 1.));
diffuseColor.rgb = mix(burning * .4, diffuseColor.rgb, kept);
totalEmissiveRadiance = mix(burning * .82, totalEmissiveRadiance, kept);`,
    uniforms: ({ ramp }) => ({ uHeat: { value: ramp.slice(0, 4).map((hex) => new Color(hex)) } }),
  },
  // Nothing solid down there: only belts of cloud that go round, each at its own pace.
  gas: {
    common: /* glsl */`
uniform vec3 uBelts[6];
uniform vec4 uWeather;`,
    main: /* glsl */`
float ahead = abs(dot(normalize(vInAt), normalize(vInRay)));
float torn = .6 * swirl(vec3(vInAt.x * 1.4 + uClock * .05, vInAt.y * 4.6, vInAt.z * 1.4)) + .4 * swirl(vInAt * 5.3);
float belt = dot(vInAt, vec3(.26, .93, .24)) * uWeather.x + torn * uWeather.y + swirl(vInAt * 1.05) * uWeather.z;
float place = 5. * (.64 * (.5 + .5 * sin(belt)) + .36 * (.5 + .5 * sin(belt * 2.7 + 1.3)));
vec3 cloud = uBelts[0];
for (int one = 1; one < 6; one++) cloud = mix(cloud, uBelts[one], clamp(place - float(one) + 1., 0., 1.));
vec3 off = normalize(vInAt) - normalize(vec3(.6, -.36, .7));
float storm = length(vec3(off.x, off.y * 1.9, off.z)) + .03 * torn;
cloud = mix(cloud, mix(vec3(.62, .09, .03), uBelts[5], smoothstep(.2, .34, storm)), uWeather.w * smoothstep(.42, .3, storm));
diffuseColor.rgb = mix(cloud * .5, diffuseColor.rgb, kept);
totalEmissiveRadiance = mix(cloud * (.16 + .6 * ahead), totalEmissiveRadiance, kept);`,
    uniforms: ({ ramp, weather = [6, 0.3, 0, 0] }) => ({ uBelts: { value: Array.from({ length: 6 }, (_, index) => new Color(ramp[Math.min(index, ramp.length - 1)])) }, uWeather: { value: new Vector4(...weather) } }),
  },
  // Seas, lands, two caps of ice, and the weather over all of it. Nobody has checked the map.
  ocean: {
    common: /* glsl */`
uniform vec3 uGround[4];`,
    main: /* glsl */`
float ahead = abs(dot(normalize(vInAt), normalize(vInRay)));
float high = .62 * swirl(vInAt * 1.25 + 4.1) + .3 * swirl(vInAt * 2.7 + 1.) + .13 * swirl(vInAt * 6.4);
vec3 ground = mix(uGround[0], uGround[1], smoothstep(-.55, -.1, high));
ground = mix(ground, mix(uGround[2], uGround[3], smoothstep(.1, .75, swirl(vInAt * 2.1 + 9.) + .5 * high)), smoothstep(-.1, -.05, high));
ground = mix(ground, vec3(.94, .97, 1.), smoothstep(.7, .8, abs(vInAt.y) + .06 * swirl(vInAt * 4.6)));
float clouds = smoothstep(.3, .85, .72 * swirl(vec3(vInAt.x * 1.8 + uClock * .06, vInAt.y * 3.4, vInAt.z * 1.8) + 2.) + .42 * swirl(vInAt * 5.7 + 3.));
ground = mix(ground, vec3(1.), clouds * .85);
ground += vec3(.2, .55, .8) * pow(1. - ahead, 2.6) * .8;
diffuseColor.rgb = mix(ground * .5, diffuseColor.rgb, kept);
totalEmissiveRadiance = mix(ground * (.2 + .5 * ahead), totalEmissiveRadiance, kept);`,
    uniforms: ({ ramp }) => ({ uGround: { value: ramp.slice(0, 4).map((hex) => new Color(hex)) } }),
  },
  // Gold that has been polished for days: it gives back all the light, and a thousand sparks with it.
  gilt: {
    common: /* glsl */`
uniform vec3 uGold;
uniform float uShine;`,
    main: /* glsl */`
float gold = smoothstep(.28, .6, texelMetalness.b) * (1. - kept);
vec3 toEye = -normalize(vInRay);
vec3 p = vInAt * 13.;
vec3 own = scatter(floor(p));
float spark = pow(abs(dot(normalize(own * 2. - 1.), toEye)), 70.) * smoothstep(.5, .1, length(fract(p) - .5));
vec3 thrownBack = reflect(normalize(vOnAt - cameraPosition), normalize(vOnFace + .36 * vec3(swirl(vInAt * 2.4), swirl(vInAt.yzx * 2.4), 0.)));
float lit = pow(max(0., dot(thrownBack, normalize(vec3(-.42, .5, .76)))), 9.) + .7 * pow(max(0., dot(thrownBack, normalize(vec3(.55, -.3, .78)))), 16.);
totalEmissiveRadiance += uGold * gold * (lit * 1.1 + uShine) + vec3(1., .95, .78) * gold * (spark * 3. + pow(lit, 3.) * .9);`,
    // A seam is too thin to have the room in it: it needs some light of its own.
    uniforms: (_, { relief }) => ({ uGold: tone('#ffc648'), uShine: { value: relief ? 0.42 : 0.03 } }),
  },
};

/** Nothing in there: an edge only has to shine as much as the faces next to it. */
const PLAIN: Inside = { main: '', uniforms: () => ({}) };

/** Gives a die something to see under its faces. The numerals are marked in red on the picture of its finish: an edge has none. */
export function deepen(material: MeshPhysicalMaterial, gem: Gem, matter: Matter, isEdge = false) {
  const depth = gem.inside ?? matter.inside;
  if (!depth && !isEdge) return material;
  const { main, common = '', uniforms } = depth ? INSIDES[depth] : PLAIN;
  const own = { uClock: CLOCK, ...uniforms(gem, matter) };
  const start = isEdge ? `float kept = 0.;\ntotalEmissiveRadiance = diffuseColor.rgb * ${matter.glow.toFixed(3)};` : 'float kept = smoothstep(.12, .55, texelRoughness.r);';
  return Object.assign(material, {
    onBeforeCompile: (shader: { uniforms: Record<string, IUniform>; vertexShader: string; fragmentShader: string }) => {
      Object.assign(shader.uniforms, own);
      Object.assign(shader, {
        vertexShader: shader.vertexShader.replace('#include <common>', `#include <common>${VERTEX.common}`).replace('#include <begin_vertex>', `#include <begin_vertex>${VERTEX.main}`),
        fragmentShader: shader.fragmentShader
          .replace('#include <common>', `#include <common>${COMMON}${common}`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${start}\n${main}`),
      });
    },
    customProgramCacheKey: () => `depth-${depth ?? 'none'}-${isEdge ? matter.glow : ''}${isEdge ? '-edge' : ''}`,
  });
}
