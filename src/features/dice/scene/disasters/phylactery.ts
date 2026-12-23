import {
  DoubleSide, Mesh, type BufferGeometry, type Material, type MeshPhysicalMaterial,
} from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { addCircle, addMist, addWisps } from '../triumphs/decor';
import { addFlames } from '../triumphs/ember';
import {
  addSouls, runesOnce, SOULS, starOnce,
} from '../triumphs/phylactery';
import { skinOf } from '../triumphs/pieces';
import { paintSpot } from '../triumphs/props';
import { CLOUDS } from '../triumphs/shaders';
import { ease } from '../triumphs/sky';
import { around, type Theatre, type Triumph } from '../triumphs/theatre';
import { puffOnce } from './mishaps';

/** Those that it had let go come back, one after the other. It was not made for so many, and it burns. */
const [FIRST, APART] = [0.62, 0.115];
const FULL = FIRST + (SOULS - 1) * APART;
const [CATCHES, GONE] = [FULL + 0.12, FULL + 1.18];

/** The same matter, eaten away by a fire: what is left of it is black near the edge, and the edge glows. */
function burning(matter: Material, uniforms: { uBurnt: { value: number } }) {
  const burnt = matter.clone() as MeshPhysicalMaterial;
  burnt.side = DoubleSide;
  burnt.customProgramCacheKey = () => `burnt-${matter.customProgramCacheKey()}`;
  burnt.onBeforeCompile = (shader, renderer) => {
    matter.onBeforeCompile(shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    Object.assign(shader, {
      vertexShader: shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBurnt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBurnt = position;'),
      fragmentShader: shader.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vBurnt;\nuniform float uBurnt;\n${CLOUDS}`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
  float left = clouds(vBurnt * 2.7 + 4.) + .1 * vBurnt.y - uBurnt;
  if (left < 0.) discard;
  float near = uBurnt > .12 ? 1. : 0.;
  gl_FragColor.rgb *= mix(1., smoothstep(.0, .24, left) * (gl_FrontFacing ? 1. : .15), near);
  gl_FragColor.rgb += near * (vec3(.1, .85, .4) * smoothstep(.085, .02, left) + vec3(.75, 1., .8) * smoothstep(.03, .0, left));`),
    });
  };
  return burnt;
}

/** Puts it over the die, and hides the die, as soon as it catches fire. */
function consume(theatre: Theatre) {
  const { body } = theatre;
  const die = skinOf(body);
  if (!die) return;
  const uniforms = { uBurnt: { value: 0 } };
  const matters = die.material.map((matter) => burning(matter, uniforms));
  const remains = new Mesh<BufferGeometry>(die.geometry, matters);
  theatre.put(remains, { order: 1 }, matters, (seconds) => {
    const burns = seconds >= CATCHES;
    die.visible = !burns;
    remains.visible = burns && seconds < GONE;
    uniforms.uBurnt.value = 0.13 + 0.78 * clamp01((seconds - CATCHES) / (GONE - CATCHES)) ** 1.15;
    remains.position.copy(body.position);
    remains.quaternion.copy(body.quaternion).multiply(die.quaternion);
    remains.scale.copy(body.scale);
  });
}

export const devoured: Triumph = (theatre) => {
  theatre.lasts(3.3);
  /** It takes a jolt each time that one of them goes in. */
  const taken = (seconds: number) => Array.from({ length: SOULS }, (_, index) => FIRST + index * APART).reduce((sum, at) => sum + (seconds > at ? Math.exp(-11 * (seconds - at)) : 0), 0);
  const filled = (seconds: number) => clamp01((seconds - FIRST) / (FULL - FIRST));
  theatre.lead((seconds) => {
    const [jolt, dread] = [taken(seconds), 0.05 * ease((seconds - FULL + 0.4) / 0.4)];
    const down = ease((seconds - CATCHES) / 0.7);
    return {
      lift: 0.75 * ease(seconds / 0.45) * (1 - down), turn: 0.14 * Math.sin(seconds * 2.2) * (1 - down) + Math.sin(seconds * 57) * dread, x: Math.sin(seconds * 73) * dread, y: Math.cos(seconds * 67) * dread, size: 1 + 0.07 * Math.min(1.5, jolt) + 0.06 * filled(seconds) * (1 - down),
    };
  });
  theatre.strike({ at: CATCHES, shake: 0.09 });
  addMist(theatre, 12, {
    light: '40 180 106', reach: [2, 5.2], from: 0, to: 3.3, strength: 0.26,
  });
  // The circle stays to the end: it has done this before.
  addCircle(theatre, {
    runes: runesOnce(), star: starOnce(), size: 10.2, from: 0.02, to: 30, strength: 0.9,
  });
  addWisps(theatre, 7, {
    light: '70 240 150', circle: 10.2, from: 0.15, to: 30, size: 0.95, turning: 0.22,
  });

  const souls = Array.from({ length: SOULS }, (_, index) => ({ ends: FIRST + index * APART, first: index * 2.39996 + 0.6, size: between(0.95, 1.35) }));
  addSouls(theatre, {
    placeOf: (index, seconds) => {
      const { ends, first } = souls[index];
      const left = Math.max(0, ends - seconds);
      const [reach, angle] = [left * 6.4 + left ** 2 * 5, first - left * 3];
      return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach * 0.9 };
    },
    // Smaller and smaller, down to the size of the door.
    shine: (index, seconds) => envelope(seconds, [souls[index].ends - 0.62, souls[index].ends - 0.42, souls[index].ends - 0.15, souls[index].ends + 0.01]) * souls[index].size,
    trail: () => 0.3,
    isPulled: true,
  });
  // They can be seen through it, more and more.
  theatre.sheet({
    map: paintSpot('90 255 170', 0.18), additive: true, order: 2, z: 2.1,
  }, (seconds) => ({ width: 2.6 + 0.8 * filled(seconds) + 0.5 * Math.min(1, taken(seconds)), opacity: (0.2 * filled(seconds) + 0.34 * Math.min(1, taken(seconds))) * (1 - ease((seconds - CATCHES) / 0.3)) }));
  theatre.sheet({
    map: paintSpot('60 230 140', 0.16), additive: true, order: 0, z: 0.005,
  }, (seconds) => ({ width: 9 + 2 * filled(seconds), opacity: 0.6 * filled(seconds) * (1 - 0.85 * ease((seconds - GONE + 0.3) / 0.7)) }));

  consume(theatre);
  addFlames(theatre, (seconds) => {
    const age = seconds - CATCHES;
    return { power: age < 0 ? 0 : (0.34 + 0.26 * Math.exp(-3 * age)) * easeOut(age / 0.2) * (1 - ease((seconds - GONE + 0.25) / 0.6)) };
  }, true);
  // What goes up with the smoke.
  theatre.swarm(60, {
    map: paintSpot('255 255 255', 0.3), colors: [0xb8ffd8, 0x5cf2a0, 0x2fc878], additive: true, order: 5, z: 1.8,
  }, (index) => {
    const [side, speed, sway, size, start] = [between(-0.95, 0.95), between(1.6, 4.4), between(0, TAU), between(0.07, 0.2), CATCHES + (index / 60) * (GONE - CATCHES)];
    return (seconds) => {
      const age = seconds - start;
      const left = envelope(age, [0, 0.08, 0.35, 0.95]);
      return left ? { x: side * (1 + age * 0.5) + Math.sin(sway + age * 5) * 0.2, y: side * 0.3 + speed * age, width: size * left } : null;
    };
  });
  // And what stays: a handful of ash.
  const ashes = 90;
  theatre.swarm(ashes, { colors: [0x7d8a82, 0x4a544e, 0xa3b0a8, 0x2b322e], order: 3, z: 0.03 }, (index) => {
    const [angle, away, size, start] = [around(index, ashes, 3), 1.05 * Math.sqrt(Math.random()) * between(0.6, 1.2), between(0.05, 0.14), CATCHES + 0.25 + Math.random() * (GONE - CATCHES - 0.2)];
    return (seconds) => {
      const fallen = ease((seconds - start) / 0.3);
      return fallen > 0 ? {
        x: Math.cos(angle) * away, y: Math.sin(angle) * away * 0.85 + 0.5 * (1 - fallen), turn: index, width: size * fallen, height: size * 0.7 * fallen,
      } : null;
    };
  });
  theatre.sheet({
    map: puffOnce(), color: 0x56625b, order: 2, z: 0.02,
  }, (seconds) => ({ width: 2.7, height: 2.2, opacity: 0.85 * ease((seconds - CATCHES - 0.3) / 0.8) }));
};
