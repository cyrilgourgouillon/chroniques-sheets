import {
  BufferGeometry, CustomBlending, Float32BufferAttribute, MaxEquation, Mesh, OneFactor, Vector3,
} from 'three';
import { cloudMapOnce } from '../cloudMap';
import { TAU } from '../criticalEffect';
import type { Point } from '../ribbons';
import {
  arrange, circle, CRACK_STEPS, wanders, type Broken, type Fragment, type Placement,
} from './pieces';
import { createPainting } from './shaders';
import { breakUp, cracksOf } from './shards';
import type { Span, Theatre } from './theatre';

/** The dish under the die, from its middle to its rim. */
export const DISH = 4.3;
/** How thick it is, and how much of its edge the blow has taken away. */
const [THICK, CHIPPED] = [0.24, 0.055];
/** Shorter than this, a side belongs to the rim. */
const RIM_SIDE = 0.45;

/** A dish in pieces that have a thickness, and the lines where they touch. */
export function breakDish(hearts: readonly Point[]) {
  const polygons = breakUp(circle(DISH), hearts);
  const [places, normals, plate, parts, order]: number[][] = [[], [], [], [], []];
  const facing = new Vector3();
  const pieces = polygons.map((polygon): Fragment => {
    const from = places.length / 3;
    const add = (x: number, y: number, z: number, normal: Vector3, part = 0) => {
      places.push(x, y, z);
      normals.push(...normal.normalize().toArray());
      plate.push(x / DISH, y / DISH);
      parts.push(part);
    };
    const [middleX, middleY] = [0, 1].map((axis) => polygon.reduce((sum, point) => sum + point[axis], 0) / polygon.length);
    const closed = [...polygon, polygon[0]];
    // The rim is round enough: only the cracks need points along their way.
    const edge = wanders(closed, DISH).filter((_, index) => {
      const side = Math.floor(index / CRACK_STEPS);
      return index % CRACK_STEPS === 0 || Math.hypot(closed[side + 1][0] - closed[side][0], closed[side + 1][1] - closed[side][1]) > RIM_SIDE;
    });
    const last = edge.length;
    add(middleX, middleY, 0, facing.set(0, 0, 1));
    edge.forEach(([x, y], index) => {
      const [[fromX, fromY], [toX, toY]] = [edge[(index + last - 1) % last], edge[(index + 1) % last]];
      const long = Math.hypot(toX - fromX, toY - fromY) || 1;
      const [outX, outY] = [(toY - fromY) / long, -(toX - fromX) / long];
      // The glaze, where it gives way, then the clay that nobody was meant to see.
      add(x - outX * CHIPPED, y - outY * CHIPPED, 0, facing.set(0, 0, 1));
      add(x, y, -CHIPPED * 0.8, facing.set(outX, outY, 0.75));
      add(x, y, -CHIPPED * 0.8, facing.set(outX, outY, 0.1), 1);
      add(x, y, -THICK, facing.set(outX, outY, 0), 1);
    });
    edge.forEach((_, index) => {
      const [here, next] = [from + 1 + index * 4, from + 1 + ((index + 1) % last) * 4];
      order.push(from, here, next);
      for (const ring of [0, 2]) order.push(here + ring, here + ring + 1, next + ring + 1, here + ring, next + ring + 1, next + ring);
    });
    return { from, to: places.length / 3, middle: new Vector3(middleX, middleY, 0) };
  });
  const geometry = new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(places, 3))
    .setAttribute('normal', new Float32BufferAttribute(normals, 3))
    .setAttribute('aPlate', new Float32BufferAttribute(plate, 2))
    .setAttribute('aPart', new Float32BufferAttribute(parts, 1))
    .setIndex(order);
  const broken: Broken = {
    geometry, places, normals, pieces,
  };
  return { ...broken, polygons, seams: cracksOf(polygons).map((line) => [...wanders(line, DISH), line[line.length - 1]]) };
}

/** What everything polished reflects here: a window at the top left, a paler one across the room, and the dark of the rest. */
const STUDIO = /* glsl */`
float studioAt(vec3 ray) {
  vec2 at = ray.xy / max(ray.z, .2);
  vec2 off = abs(at - vec2(-.42, .54)) - vec2(.34, .26);
  float window = smoothstep(.14, -.06, max(off.x, off.y));
  float strip = smoothstep(.34, 0., abs(dot(at, vec2(.62, -.78)) - .95));
  return .14 + .3 * smoothstep(-.7, .9, ray.y) + 1.1 * window + .45 * strip;
}`;

/** Polished gold, which is the colour of what it reflects. `heat` is what is left of the fire that melted it. */
export const GOLD = /* glsl */`
${STUDIO}
vec3 goldOf(vec3 normal, vec3 eye, float heat) {
  float shine = studioAt(reflect(-eye, normal));
  vec3 color = mix(vec3(.42, .24, .05), vec3(.93, .69, .21), smoothstep(.1, .3, shine));
  color = mix(color, vec3(1., .88, .5), smoothstep(.28, .6, shine));
  color = mix(color, vec3(1., .98, .88), smoothstep(.7, 1.2, shine));
  // It goes from white to yellow as it cools down, and never by a dull orange.
  return max(color, mix(vec3(1., .72, .2), vec3(1., .96, .78), clamp(heat * 1.3 * normal.z, 0., 1.)) * smoothstep(.12, .7, heat));
}`;

const DISH_VERTEX = /* glsl */`
attribute vec2 aPlate;
attribute float aPart;
varying vec2 vPlate;
varying float vPart;
varying vec3 vFacing;
varying vec3 vAt;
void main() {
  vPlate = aPlate;
  vPart = aPart;
  vFacing = normal;
  vAt = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;

/** Celadon: waves that a potter carved, and a glaze that is pale where it is thin and deep where it has gathered. */
const CELADON = /* glsl */`
${GOLD}
varying vec2 vPlate;
varying float vPart;
varying vec3 vFacing;
varying vec3 vAt;
uniform sampler2D uClouds;
uniform float uShown;
uniform float uLift;
uniform float uGlow;
uniform float uGilt;
uniform float uSweep;
uniform float uWhole;

/** Scales that cover each other, the lowest in front. Gives how the ground leans, how high it is, and what hides the light. */
vec4 wavesAt(vec2 at) {
  float row = ceil((at.y - 1.) * 2.), covered = 9.;
  for (int step_ = 0; step_ < 4; step_++) {
    float shift = mod(row, 2.);
    vec2 off = at - vec2(floor((at.x - shift) * .5 + .5) * 2. + shift, row * .5);
    float away = length(off);
    if (away < 1.) {
      // Three ridges to a wave, softer towards its foot.
      float turn = away * 3. * ${TAU.toFixed(5)};
      return vec4(off / max(away, .001) * sin(turn) * .62, .5 + .5 * cos(turn), exp(-max(0., covered - 1.) * 7.));
    }
    covered = min(covered, away);
    row += 1.;
  }
  return vec4(0., 0., .5, 0.);
}

void main() {
  // Until the blow, nobody can tell where it will give way.
  vec3 facing = normalize(mix(vFacing, vec3(0., 0., 1.), uWhole * step(length(vPlate), .975))), eye = normalize(vec3(-vAt.xy * .035, 1.));
  vec3 sun = normalize(vec3(-.55, .75, 1.1));
  vec3 color;
  if (vPart > .5) {
    if (uWhole > .5 && length(vPlate) < .975) discard;
    // Under the glaze: clay, or the gold that was waiting for it.
    float grit = texture2D(uClouds, vPlate * 5. + vAt.z).b;
    vec3 clay = vec3(.8, .69, .53) * (.72 + .4 * grit) * (.42 + .62 * max(0., dot(facing, sun)));
    clay = mix(clay, vec3(.42, .25, .11) * (.5 + .5 * max(0., dot(facing, sun))), smoothstep(.975, .985, length(vPlate)));
    color = mix(clay, goldOf(normalize(facing + vec3(0., 0., .35) + (grit - .5) * .5), eye, .2), uGilt * step(length(vPlate), .98));
  } else {
    float away = length(vPlate);
    vec2 out_ = vPlate / max(away, .001);
    // It is hollow: a flat middle, a side that rises, then a wide rim.
    float slope = .1 * smoothstep(0., .36, away) + .42 * smoothstep(.36, .42, away) * smoothstep(.5, .43, away) + .13 * smoothstep(.42, .9, away) - .9 * smoothstep(.95, 1., away);
    vec2 lean = -out_ * slope;
    float thin = .5, hidden = 0.;
    float carved = smoothstep(.455, .47, away) * smoothstep(.815, .8, away);
    if (carved > 0.) {
      vec4 waves = wavesAt(vPlate * 10.5);
      lean += waves.xy * carved * .85;
      thin = mix(thin, waves.z, carved);
      hidden = waves.w * carved;
    }
    // Two furrows on each side of the waves.
    for (int line = 0; line < 2; line++) {
      float off = (away - (line == 0 ? .455 : .815)) * 90.;
      lean += out_ * off * exp(-off * off) * .7;
      thin -= .5 * exp(-off * off);
    }
    // How the piece lies, found again from one point of the screen to the next.
    vec3 alongX = dFdx(vAt), alongY = dFdy(vAt);
    vec2 plateX = dFdx(vPlate), plateY = dFdy(vPlate);
    float turned = sign(plateX.x * plateY.y - plateX.y * plateY.x);
    vec3 right = normalize((alongX * plateY.y - alongY * plateX.y) * turned), up = normalize((alongY * plateX.x - alongX * plateY.x) * turned);
    // The very edge is too thin for that.
    vec3 normal = away > .982 ? facing : normalize(right * lean.x + up * lean.y + facing);

    float cloudy = texture2D(uClouds, vPlate * .55 + .2).r;
    vec3 deep = mix(vec3(.17, .38, .32), vec3(.25, .47, .4), cloudy), pale = mix(vec3(.68, .83, .73), vec3(.8, .91, .82), cloudy);
    color = mix(deep, pale, clamp(.18 + .62 * thin + .2 * smoothstep(.8, .95, away) + .12 * smoothstep(.42, .1, away), 0., 1.));
    color *= .42 + .78 * max(0., dot(normal, sun));
    color *= 1. - .5 * hidden;
    // Iron in the clay, here and there, and a rim where the glaze has run.
    color *= 1. - .35 * smoothstep(.83, .95, texture2D(uClouds, vPlate * 2.3).b);
    color = mix(color, vec3(.42, .25, .11) * (.6 + .6 * max(0., dot(normal, sun))), smoothstep(.968, .985, away));
    float grazing = 1. - max(0., dot(normal, eye));
    color += (studioAt(reflect(-eye, normal)) - .3) * (.3 + .7 * grazing * grazing) * vec3(.96, 1., .98);
    // The die is on it, or above it.
    vec2 under = (vAt.xy - vec2(.12, -.16) * (1. + uLift)) / (1.12 + .3 * uLift);
    color *= 1. - .62 / (1. + .8 * uLift) * exp(-pow(dot(under, under), 1.6));
    color += vec3(1., .62, .2) * uGlow * exp(-away * 2.6) * (.35 + .65 * thin);
    float band = (dot(vAt.xy, vec2(.78, -.62)) - uSweep) * 1.1;
    color += vec3(1., .97, .88) * exp(-band * band) * (.16 + .5 * max(0., dot(normal.xy, vec2(-.6, .75))));
  }
  gl_FragColor = vec4(max(color, 0.) * uShown, uShown);
}`;

/** What the pieces throw on the page: further, the higher they are. */
const CAST = {
  vertex: /* glsl */`
void main() {
  vec3 at = vec3(position.xy + vec2(.2, -.27) * (.55 + max(0., position.z) * 1.6), 0.);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.);
}`,
  fragment: /* glsl */`
uniform float uCast;
void main() {
  gl_FragColor = vec4(0., 0., 0., uCast);
}`,
};

/** At a time after the landing. */
export interface Ware {
  shown: number;
  /** How far the die is above it. */
  lift: number;
  /** The light of what melts in its middle. */
  glow?: number;
  /** How much of its broken sides has been gilded. */
  gilt?: number;
  /** Where a light that runs over it has got to, from its middle. */
  sweep?: number;
  /** Nothing has happened to it yet. */
  isWhole?: boolean;
}

/** Puts the dish under the die, with its shadow. `place` says where each piece is, unless nothing `moves` any more. */
export function layDish(theatre: Theatre, broken: Broken, at: (seconds: number, span: Span) => Ware, place: (placement: Placement, index: number, seconds: number) => void, moves: (seconds: number) => boolean) {
  const held = <Kind>(value: Kind) => ({ value });
  const uniforms = {
    uClouds: held(cloudMapOnce()), uShown: held(0), uLift: held(0), uGlow: held(0), uGilt: held(0), uSweep: held(-99), uWhole: held(0),
  };
  const glaze = createPainting(CELADON, uniforms, { vertexShader: DISH_VERTEX, meets: 'veil' });
  // Its own sides are behind it, even as it comes and goes.
  glaze.depthWrite = true;
  const uCast = held(0);
  const cast = createPainting(CAST.fragment, { uCast }, { vertexShader: CAST.vertex, meets: 'veil' });
  // Two shadows are not darker than one.
  Object.assign(cast, {
    blending: CustomBlending, blendEquation: MaxEquation, blendSrc: OneFactor, blendDst: OneFactor,
  });
  const [dish, shadow] = [new Mesh(broken.geometry, glaze), new Mesh(broken.geometry, cast)];
  let isStill = false;
  [dish, shadow].forEach((mesh) => Object.assign(mesh, { frustumCulled: false }));
  theatre.put(shadow, { order: 0, z: 0.008 }, [cast], () => {
    shadow.visible = uCast.value > 0;
    shadow.scale.copy(dish.scale);
  });
  theatre.put(dish, { order: 1, z: THICK + 0.02 }, [broken.geometry, glaze, uniforms.uClouds.value], (seconds, span) => {
    const {
      shown, lift, glow = 0, gilt = 0, sweep = -99, isWhole = false,
    } = at(seconds, span);
    dish.visible = shown > 0;
    uniforms.uShown.value = shown;
    uniforms.uLift.value = lift;
    uniforms.uGlow.value = glow;
    uniforms.uGilt.value = gilt;
    uniforms.uSweep.value = sweep;
    uniforms.uWhole.value = isWhole ? 1 : 0;
    uCast.value = 0.42 * shown;
    // Nothing is computed for pieces that lie where they were.
    if (isStill && !moves(seconds)) return;
    arrange(broken, (placement, index) => place(placement, index, seconds));
    isStill = !moves(seconds);
  });
  return dish;
}

const SEAM_VERTEX = /* glsl */`
attribute vec2 aOut;
varying vec2 vOut;
varying vec2 vAt;
void main() {
  vOut = aOut;
  vAt = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;

/** Gold laid by hand: a rounded line, never quite of one width, that has run a little where two cracks meet. */
const SEAM = /* glsl */`
${GOLD}
varying vec2 vOut;
varying vec2 vAt;
uniform sampler2D uClouds;
uniform float uRun;
uniform float uHeat;
uniform float uShown;
uniform float uSweep;
void main() {
  vec4 grain = texture2D(uClouds, vAt * .11);
  // It leaves from the die, and each crack takes it at its own pace.
  float behind = uRun - length(vAt) + (grain.r - .5) * 1.6;
  if (behind < 0.) discard;
  float aside = length(vOut);
  float wide = (.2 + .2 * grain.g) * smoothstep(0., .5, behind);
  float hot = clamp(uHeat + exp(-behind * 2.4) * .9, 0., 1.);
  float share = aside / wide, soft = fwidth(share);
  float bead = smoothstep(1. + soft, 1. - soft, share);
  float hammered = texture2D(uClouds, vAt * .8).b - .5;
  vec3 normal = normalize(vec3(vOut / max(aside, .001) * min(share, 1.) * .72 + hammered * .6, 1.1 - .5 * min(share, 1.)));
  vec3 color = goldOf(normal, normalize(vec3(-vAt * .035, 1.)), hot);
  float band = (dot(vAt, vec2(.78, -.62)) - uSweep) * 1.1;
  color += vec3(1., .9, .62) * exp(-band * band) * .8;
  // Around it, its light as long as it is hot, then the shade of its own thickness.
  float beyond = max(0., aside - wide) / max(.001, 1. - wide), fades = 1. - smoothstep(0., 1., beyond);
  vec3 halo = vec3(1., .58, .16) * hot * fades * fades * fades * .7;
  float shade = (1. - hot) * .55 * smoothstep(.3, 0., beyond);
  gl_FragColor = vec4(mix(halo, color, bead), mix(shade, 1., bead)) * uShown;
}`;

/** Lines raised as roofs: where two of them meet, the higher one hides the other, and they join by themselves. */
function raise(lines: readonly Point[][], width: number, height: number) {
  const places: number[] = [];
  const outs: number[] = [];
  const add = ([x, y]: Point, [outX, outY]: Point = [0, 0]) => {
    const isTop = !outX && !outY;
    places.push(x + outX * width, y + outY * width, isTop ? height : 0);
    outs.push(outX, outY);
  };
  lines.forEach((line) => {
    const across = line.map((_, index): Point => {
      const [[fromX, fromY], [toX, toY]] = [line[Math.max(0, index - 1)], line[Math.min(line.length - 1, index + 1)]];
      const long = Math.hypot(toX - fromX, toY - fromY) || 1;
      return [-(toY - fromY) / long, (toX - fromX) / long];
    });
    line.slice(1).forEach((to, index) => {
      const from = line[index];
      for (const side of [1, -1]) {
        const [own, next] = [across[index], across[index + 1]].map(([x, y]): Point => [x * side, y * side]);
        add(from);
        add(from, own);
        add(to, next);
        add(from);
        add(to, next);
        add(to);
      }
    });
    // Both ends are round.
    [line[0], line[line.length - 1]].forEach((end) => {
      const corners = circle(1, 10);
      corners.forEach((corner, index) => {
        add(end);
        add(end, corner);
        add(end, corners[(index + 1) % corners.length]);
      });
    });
  });
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(places, 3))
    .setAttribute('aOut', new Float32BufferAttribute(outs, 2));
}

/** The gold in the cracks: how far it has run from the middle, how hot it still is, and the light that goes over it. */
export function layGold(theatre: Theatre, seams: readonly Point[][], at: (seconds: number) => { run: number; heat: number; shown: number; sweep: number }) {
  const held = <Kind>(value: Kind) => ({ value });
  const uniforms = {
    uClouds: held(cloudMapOnce()), uRun: held(0), uHeat: held(1), uShown: held(0), uSweep: held(-99),
  };
  const gold = createPainting(SEAM, uniforms, { vertexShader: SEAM_VERTEX, meets: 'veil' });
  gold.depthWrite = true;
  const lines = new Mesh(raise(seams, 0.25, 0.12), gold);
  theatre.put(lines, { order: 2, z: THICK + 0.035 }, [lines.geometry, gold], (seconds) => {
    const {
      run, heat, shown, sweep,
    } = at(seconds);
    lines.visible = run > 0 && shown > 0;
    uniforms.uRun.value = run;
    uniforms.uHeat.value = heat;
    uniforms.uShown.value = shown;
    uniforms.uSweep.value = sweep;
  });
}

/** What shows inside of a die that breaks, when it is full of gold. */
export const giltOf = () => createPainting(/* glsl */`
${GOLD}
varying vec3 vFacing;
varying vec3 vAt;
uniform sampler2D uClouds;
void main() {
  // Broken as a stone is: no side of it is flat, and each of them shines somewhere.
  vec3 rough = texture2D(uClouds, vAt.xy * .16 + vAt.z * .1).rgb - .5;
  gl_FragColor = vec4(goldOf(normalize(normalize(vFacing) + vec3(0., 0., .3) + rough * vec3(1.1, 1.1, .3)), normalize(vec3(-vAt.xy * .16, 1.)), .1), 1.);
}`, { uClouds: { value: cloudMapOnce() } }, {
  vertexShader: /* glsl */`
varying vec3 vFacing;
varying vec3 vAt;
void main() {
  vFacing = normal;
  vAt = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`,
  meets: 'veil',
});
