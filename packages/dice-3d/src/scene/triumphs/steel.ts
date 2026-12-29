import {
  IcosahedronGeometry, InstancedMesh, Mesh, MeshStandardMaterial, Object3D, OctahedronGeometry, PlaneGeometry, Vector3,
} from 'three';
import { cloudMapOnce } from '../cloudMap';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { addMist, addShockwave } from './decor';
import { addGlints, addSparks, paintSpot } from './props';
import { addSolids, matterOf } from './solids';
import {
  around, fitted, pop, type Theatre, type Triumph,
} from './theatre';

const BLADES = 14;

/** The die falls back into the metal, then the metal sets, then it melts again. */
const [SPLASH, SETS, MELTS] = [0.6, 1.12, 2.62];
/** Steps around, a multiple of the points and of the hollows between them, and steps outwards. */
const [AROUND, OUTWARDS] = [192, 27];

/**
 * One sheet of metal, from a puddle to a star of blades. Each point is known by its angle and its share of the way
 * out: its place and the way it faces both come from here, so that the reflections stay true.
 */
const METAL = /* glsl */`
uniform float uTime, uPool, uStar, uRipple;
const float STEP = ${(TAU / 12).toFixed(8)};
float edgeAt(float angle) {
  float pool = uPool * (1. + .055 * sin(angle * 3. + uTime * 2.1) + .04 * sin(angle * 5. - uTime * 3.4) + .022 * sin(angle * 9. + uTime * 4.6));
  pool += uRipple * 1.5 * pow(max(0., sin(angle * 11. + 1.3)), 4.);
  float blade = floor(angle / STEP + .5);
  float off = abs(angle - blade * STEP), half_ = STEP * .5;
  float point = mod(blade, 2.) < .5 ? 4.6 : 3.2, hollow = 1.8;
  float star = point * hollow * sin(half_) / (point * sin(off) + hollow * sin(half_ - off));
  return max(.001, mix(pool, star, uStar));
}
vec3 metalAt(vec2 place) {
  float edge = edgeAt(place.x), reach = place.y * edge;
  float liquid = .34 * sqrt(max(0., 1. - pow(place.y, 5.)))
    + uRipple * sin(reach * 5. - uTime * 15.) * smoothstep(.2, 1.2, reach) * (1. - place.y * .6)
    + .02 * sin(reach * 3.1 + place.x * 4. + uTime * 3.) * smoothstep(.0, 1.1, reach) * (1. - uStar);
  // Hollow ground: each side bends a little, and holds more of the studio than a flat one.
  float set_ = .46 * pow(1. - place.y, 1.25) + .02;
  return vec3(cos(place.x) * reach, sin(place.x) * reach, mix(liquid, set_, clamp(uStar, 0., 1.)));
}
vec3 facingAt(vec2 place) {
  // In the very middle, there is no way out to compare with.
  place.y = max(place.y, .03);
  const vec2 turn = vec2(.006, 0.), out_ = vec2(0., .006);
  return normalize(cross(metalAt(place + out_) - metalAt(place - out_), metalAt(place + turn) - metalAt(place - turn)));
}`;

/**
 * What the damp does to it. It starts in the hub and wherever the metal was already weak, and in the end there are holes.
 * Rust is not a metal any more: it does not shine, and has no reflection.
 */
const RUST = /* glsl */`
uniform sampler2D uClouds;
uniform float uRust, uEaten;
varying vec2 vPlace, vSpot;
/** From 0, the good metal, to 1. */
float weakAt() { return smoothstep(.28, .72, .7 * texture2D(uClouds, vSpot * .11 + .3).r + .3 * texture2D(uClouds, vSpot * .31 + .6).r); }`;
const RUSTY = /* glsl */`
float weak = weakAt(), scale = texture2D(uClouds, vSpot * .24 + .1).r, grain = texture2D(uClouds, vSpot * .8).b;
float front = uRust * 1.95 - vPlace.y * .55 - (1. - weak) * 1.15, rust = smoothstep(0., .16, front + (grain - .5) * .1);
// The points go first, and the hub holds.
float gone = uEaten * 1.3 - .07 - (1. - weak) * .72 - .58 * (1. - vPlace.y) + (grain - .5) * .1;
if (gone > 0.) discard;
// In scales: orange where it is fresh, brown where it is old.
vec3 oxide = mix(vec3(.085, .022, .01), vec3(.42, .115, .022), smoothstep(.36, .64, scale));
oxide = mix(vec3(.66, .24, .045), oxide, smoothstep(.1, .5, front)) * (.8 + .4 * grain);
// Each side of a blade still has its own light, and the holes a dark rim.
oxide *= (.3 + 1.25 * clamp(dot(normalize(vNormal), vec3(-.51, .68, .53)), 0., 1.)) * (1. - .8 * smoothstep(-.07, 0., gone));
diffuseColor.rgb = mix(diffuseColor.rgb, oxide, rust);`;

export const chromeOf = ({ reflections }: Pick<Theatre, 'reflections'>) => new MeshStandardMaterial({
  color: 0xe9eef6, metalness: 1, roughness: 0.13, envMap: reflections, envMapIntensity: 1.5,
});

/** The colour of a heat, from 0 to 1, over the metal. */
function heatUp({ emissive }: MeshStandardMaterial, heat: number) {
  emissive.setRGB(1, 0.09 + 0.24 * heat ** 1.5, 0.01 + 0.05 * heat ** 3).multiplyScalar(1.15 * heat ** 1.3);
}

interface Poured {
  /** How far the metal goes, how much of a star it is, and how much it moves. */
  pool: number;
  star: number;
  ripple: number;
  turn: number;
  heat: number;
  /** How much of it has rusted, and how much of that has gone. Only for a metal that can. */
  rust?: number;
  eaten?: number;
}

/** Pours the metal under the die. */
export function pourMetal(theatre: Theatre, act: (seconds: number) => Poured, canRust = false) {
  const clouds = cloudMapOnce();
  const uniforms = {
    uTime: { value: 0 }, uPool: { value: 0 }, uStar: { value: 0 }, uRipple: { value: 0 }, uRust: { value: 0 }, uEaten: { value: 0 }, uClouds: { value: clouds },
  };
  const metal = chromeOf(theatre);
  metal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    Object.assign(shader, {
      vertexShader: shader.vertexShader
        .replace('#include <common>', `#include <common>\n${METAL}`)
        // The plane is only a list of points: across for the angle, up for the way out.
        .replace('#include <beginnormal_vertex>', `vec2 place = vec2((.5 - position.x) * ${TAU.toFixed(8)}, position.y + .5);\nvec3 objectNormal = facingAt(place);`)
        .replace('#include <begin_vertex>', 'vec3 transformed = metalAt(place);'),
    });
    if (!canRust) return;
    Object.assign(shader, {
      vertexShader: shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vPlace, vSpot;')
        .replace('vec3 transformed = metalAt(place);', 'vec3 transformed = metalAt(place);\nvPlace = place;\nvSpot = transformed.xy;'),
      fragmentShader: shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${RUST}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${RUSTY}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .94, rust);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - rust;'),
    });
  };
  // Two materials that are patched by the same lines would share one program.
  metal.customProgramCacheKey = () => (canRust ? 'metal that rusts' : 'metal');
  const sheet = new Mesh(new PlaneGeometry(1, 1, AROUND, OUTWARDS), metal);
  sheet.frustumCulled = false;
  theatre.put(sheet, { order: 1, z: 0.01 }, [sheet.geometry, metal, clouds], (seconds) => {
    const {
      pool, star, ripple, turn, heat, rust = 0, eaten = 0,
    } = act(seconds);
    uniforms.uTime.value = seconds;
    uniforms.uPool.value = pool;
    uniforms.uStar.value = star;
    uniforms.uRipple.value = ripple;
    uniforms.uRust.value = rust;
    uniforms.uEaten.value = eaten;
    sheet.visible = pool > 0.01;
    sheet.rotation.z = turn;
    heatUp(metal, heat);
    // The studio goes round it: each side shines in its turn.
    // Rust gives nothing back: once there is only that, nothing moves on it any more.
    const lit = canRust ? Math.min(seconds, 2.4) : seconds;
    metal.envMapRotation.set(0.25 * Math.sin(lit * 1.7), 0.3 * Math.cos(lit * 1.3), lit * 1.9);
  });
}

/** What something has thrown out of the puddle. */
function addSplash(theatre: Theatre, at: number, drops = 30) {
  const drop = chromeOf(theatre);
  const splash = new InstancedMesh(new IcosahedronGeometry(1, 2), drop, drops);
  splash.frustumCulled = false;
  const piece = new Object3D();
  const paths = Array.from({ length: drops }, (_, index) => ({
    angle: around(index, drops), from: between(0.9, 2.2), speed: between(2.5, 8.5), up: between(5, 13), size: between(0.05, 0.19),
  }));
  theatre.put(splash, { order: 2, z: 0.1 }, [splash.geometry, drop, splash], (seconds) => {
    const age = seconds - at;
    splash.visible = age > 0 && age < 1.2;
    if (!splash.visible) return;
    paths.forEach(({
      angle, from, speed, up, size,
    }, index) => {
      const height = up * age - 13 * age ** 2;
      const reach = from + speed * age;
      piece.position.set(Math.cos(angle) * reach, Math.sin(angle) * reach, height);
      piece.scale.setScalar(height > -0.1 ? size : 0.0001);
      piece.updateMatrix();
      splash.setMatrixAt(index, piece.matrix);
    });
    splash.instanceMatrix.needsUpdate = true;
  });
}

export const steel: Triumph = (theatre) => {
  theatre.lead((seconds) => {
    const progress = clamp01(seconds / SPLASH);
    return { lift: 4 * progress * (1 - progress) * 2.7, turn: TAU * easeOut(seconds / 0.9) };
  });
  theatre.strike({ at: SPLASH, shake: 0.12 }, { at: SETS, shake: 0.09 });

  theatre.sheet({ map: paintSpot('0 0 0', 0.55), order: 0, z: 0.005 }, (seconds) => ({
    y: -0.18, width: 11 * easeOut(seconds / 0.9), opacity: 0.62 * envelope(seconds, [0, 0.4, MELTS, 3.2]),
  }));
  pourMetal(theatre, (seconds) => {
    const after = seconds - SPLASH;
    const melting = clamp01((seconds - MELTS) / 0.3);
    // It sets red-hot, as if it came out of the forge, and the cold of the room does the rest.
    const heat = seconds < SETS ? clamp01((seconds - SETS + 0.24) / 0.24) ** 2 : Math.exp(-2.5 * (seconds - SETS));
    return {
      // It spreads under the die, is thrown outwards, and in the end goes back into it.
      pool: (2.5 * easeOut(seconds / 0.55) + (after > 0 ? 1.1 * easeOut(after / 0.3) : 0)) * (1 - easeOut((seconds - MELTS - 0.12) / 0.5)),
      star: seconds < MELTS ? pop((seconds - SETS + 0.16) / 0.34) : 1 - melting ** 2,
      ripple: after > 0 ? 0.36 * Math.exp(-4.2 * after) : 0,
      // It turns while it sets, then slowly.
      turn: -1.1 * (1 - easeOut((seconds - SETS + 0.16) / 0.5)) + Math.max(0, seconds - SETS) * 0.22,
      heat: after > 0 ? heat : 0,
    };
  });
  addSplash(theatre, SPLASH);

  addSparks(theatre, 90, [0xfff6d8, 0xffc860, 0xff8a2a], SETS);
  addShockwave(theatre, {
    at: SETS, light: '255 206 150', reach: 20, lasts: 0.45,
  });
  // The steam of what cools too fast.
  addMist(theatre, 7, {
    light: '176 192 216', reach: [1.2, 4.6], from: SETS + 0.12, to: 2.9, strength: 0.32,
  });
  // The best drops became blades. They go round the star the other way, then leave all at once.
  const [up, out] = [new Vector3(0, 1, 0), new Vector3()];
  addSolids(theatre, BLADES, {
    geometry: new OctahedronGeometry(1, 0),
    matter: matterOf(theatre, {
      color: 0xf2f6ff, metalness: 0.9, roughness: 0.3, envMapIntensity: 2.6, flatShading: true, emissive: 0x4a5566, emissiveIntensity: 0.55,
    }),
    order: 3,
  }, (index) => (blade, seconds, span) => {
    const age = seconds - SETS - index * 0.018;
    const gone = Math.max(0, seconds - MELTS);
    if (age <= 0 || gone > 0.7) return false;
    const angle = (index / BLADES) * TAU - 1.5 * age - 1.6 * Math.exp(-4 * age);
    const away = 1.2 + (fitted(11, span) / 2 - 1.3) * pop(age / 0.4) + 60 * gone ** 2;
    out.set(Math.cos(angle), Math.sin(angle), 0);
    blade.position.set(out.x * away, out.y * away, 0.9);
    blade.quaternion.setFromUnitVectors(up, out);
    blade.rotateY(seconds * 5 + index);
    blade.scale.set(0.23, 1.02, 0.08);
    return true;
  });
  addGlints(theatre, 14, { color: '#ffffff', reach: [2, 4.8], from: SETS });
};
