import {
  DoubleSide, IcosahedronGeometry, Mesh, MeshBasicMaterial, TetrahedronGeometry, Vector3,
} from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import type { Point } from '../ribbons';
import {
  addRings, addShafts, fitting, RADIUS, windowOnce,
} from '../triumphs/glass';
import { addGrains, type Speck } from '../triumphs/grains';
import { arrange, breakPlate, circle } from '../triumphs/pieces';
import { paintSpot } from '../triumphs/props';
import { addSolids, matterOf } from '../triumphs/solids';
import { ease } from '../triumphs/sky';
import type { Triumph } from '../triumphs/theatre';
import { paintShade, tossed } from './mishaps';

/** The rings were about to fit. Somebody, outside, was playing with a stone. */
const [THROWN, HITS, TOCK] = [0.5, 0.92, 1.16];
/** Where it goes through. */
const BLOW: Point = [-1.55, 1.75];
const WEIGHT = 13;

/** Tighter around the hole. */
const seedsAround = () => Array.from({ length: 46 }, (_, index): Point => {
  const [angle, away] = [index * 2.39996 + between(-0.3, 0.3), 0.35 + RADIUS * 1.5 * ((index + between(0, 0.8)) / 46) ** 0.85];
  return [BLOW[0] + Math.cos(angle) * away, BLOW[1] + Math.sin(angle) * away];
}).filter(([x, y]) => Math.hypot(x, y) < RADIUS * 0.98);

/** It falls much slower than the pieces, and glitters as it turns. */
const POWDER = /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  float gone = (1. - exp(-2.4 * age)) / 2.4;
  at.xy += vec2(cos(own.x), sin(own.x)) * own.y * gone + vec2(sin(own.z + age * 1.6) * .2, -.55 * age - .5 * age * age);
  float turning = pow(.5 + .5 * sin(own.z * 5. + age * 13.), 5.);
  size *= max(0., 1. - age / own.w) * (.6 + .8 * turning);
  light = vec4(vec3(.3 + 2. * turning), .1);
}`;

export const strayStone: Triumph = (theatre) => {
  // Something still moves in it: it goes on until somebody sends it away, or it would freeze.
  theatre.lasts(Infinity);
  theatre.lead((seconds) => {
    // The stone lands on it: that is what this day is like.
    const age = Math.max(0, seconds - TOCK);
    return { lift: 0.9 * Math.sin(clamp01(seconds / 0.6) * Math.PI) + 0.45 * Math.sin(Math.min(Math.PI, age * 13)), turn: TAU * easeOut(seconds / 0.9) + 0.3 * Math.sin(age * 20) * Math.exp(-6 * age), x: 0.1 * ease(age / 0.2) };
  });
  theatre.strike({ at: HITS, shake: 0.2 }, { at: TOCK, shake: 0.06 });

  // The sun was already there. It goes out with the window, except where the pieces lie.
  addShafts(theatre, (seconds) => ({ lit: 0.55 * clamp01((seconds - 0.35) / 0.4) * (seconds < HITS ? 1 : 2.2 * Math.exp(-3.2 * (seconds - HITS))), sun: -1 + seconds * 0.6, turn: 0 }));
  // Powder of glass, that hangs in what is left of the light.
  addGrains(theatre, Array.from({ length: 1100 }, (_, index): Speck => {
    const [angle, away] = [between(0, TAU), RADIUS * Math.sqrt(Math.random())];
    const [left, up] = [Math.cos(angle) * away, Math.sin(angle) * away];
    return {
      from: [left, up, 0.6], start: HITS + Math.hypot(left - BLOW[0], up - BLOW[1]) * 0.075 + between(0, 0.12), own: [Math.atan2(up - BLOW[1], left - BLOW[0]), between(0.4, 3.4), between(0, TAU), between(0.9, 2)], tone: [0xff6a88, 0x6aa0ff, 0x5ae8b0, 0xffd46a, 0xc88aff, 0xffffff][index % 6], size: 0.06 + 0.15 * Math.random() ** 2.2,
    };
  }), { flight: POWDER, until: 4, order: 5 });

  addRings(theatre, (pane, index, seconds) => {
    // They have to fit when it breaks: the pieces are those of the whole window.
    const { start, progress, turn } = fitting(index, seconds, HITS - 0.04);
    Object.assign(pane, { visible: seconds < HITS });
    pane.material.color.setScalar(0.5 + 0.45 * progress);
    Object.assign(pane.material, { opacity: 0.97 * clamp01((seconds - start) / 0.25) });
    pane.rotation.set(0, 0, turn);
    pane.scale.setScalar(0.82 + 0.18 * progress);
  });

  const broken = breakPlate(RADIUS, circle(RADIUS * 0.965), seedsAround(), { wander: 0.05 });
  const falls = broken.pieces.map(({ middle }) => {
    const away = Math.hypot(middle.x - BLOW[0], middle.y - BLOW[1]);
    return {
      // From the hole outwards, one after the other. Nothing holds it any more.
      start: HITS + (away < 0.9 ? 0 : 0.06 + away * 0.075 + between(0, 0.26)),
      aside: ((middle.x - BLOW[0]) * between(0.05, 0.4)) / Math.max(0.6, away),
      axis: new Vector3(between(-1, 1), between(-0.5, 0.5), between(-0.4, 0.4)).normalize(),
      spin: between(1.5, 5) * (Math.random() < 0.5 ? 1 : -1),
      high: between(0.5, 2),
    };
  });
  const map = windowOnce();
  const glass = new Mesh(broken.geometry, new MeshBasicMaterial({
    map, transparent: true, depthWrite: false, toneMapped: false, side: DoubleSide,
  }));
  glass.frustumCulled = false;
  theatre.put(glass, { order: 4, z: 0.034 }, [broken.geometry, glass.material, map], (seconds, { height }) => {
    glass.visible = seconds >= HITS;
    if (!glass.visible) return;
    glass.material.color.setScalar(0.86 + 0.7 * Math.exp(-5 * (seconds - HITS)));
    arrange(broken, (placement, index) => {
      const {
        start, aside, axis, spin, high,
      } = falls[index];
      const age = Math.max(0, seconds - start);
      const { middle } = broken.pieces[index];
      if (theatre.y + middle.y - WEIGHT * age ** 2 < -height / 2 - 6) return 0;
      placement.aside.set(aside * age * 4, -WEIGHT * age ** 2, high * ease(age / 0.3));
      placement.turned.setFromAxisAngle(axis, spin * age);
      return 1;
    });
  });
  // What stays: chips of every colour around the die, and the light that each of them still holds.
  const chips = Array.from({ length: 84 }, (_, index) => {
    const angle = index * 2.39996;
    const away = 1.7 + 3.9 * Math.sqrt((index + 0.5) / 84);
    return {
      x: Math.cos(angle) * away, y: Math.sin(angle) * away * 0.8 - 0.35, up: between(1.5, 6), size: between(0.09, 0.27), spin: between(5, 15), lies: between(0, TAU), late: between(0, 0.22), pace: between(2, 6),
    };
  });
  const tones = [0xff4a68, 0x4a86ff, 0x38dca0, 0xffc84a, 0xb468ff];
  const chipAt = ({
    x, y, up, late,
  }: (typeof chips)[number], seconds: number) => {
    const age = seconds - HITS - late;
    if (age <= 0) return null;
    const { high, flown, landed } = tossed({
      up, from: 0.5, rest: 0.06, weight: 11, bounce: 0.3,
    }, age);
    return {
      x: BLOW[0] * (1 - flown) + x * flown, y: BLOW[1] * (1 - flown) + y * flown, high, age: age - landed,
    };
  };
  addSolids(theatre, chips.length, {
    geometry: new TetrahedronGeometry(1), matter: new MeshBasicMaterial({ toneMapped: false }), colors: tones, order: 4,
  }, (index) => {
    const own = chips[index];
    return (piece, seconds) => {
      const place = chipAt(own, seconds);
      if (!place) return false;
      piece.position.set(place.x, place.y + place.high * 0.5, place.high);
      piece.rotation.set(own.spin * place.age, own.spin * 0.6 * place.age, own.lies);
      piece.scale.set(own.size, own.size * 1.6, own.size * 0.3);
      return true;
    };
  });
  theatre.swarm(chips.length, {
    map: paintSpot('255 255 255', 0.12), colors: tones, additive: true, order: 2, z: 0.02,
  }, (index) => {
    const own = chips[index];
    return (seconds) => {
      const place = chipAt(own, seconds);
      return place && place.high < 0.3 ? { x: place.x, y: place.y, width: own.size * 6 * (0.85 + 0.25 * Math.sin(seconds * own.pace + index)) } : null;
    };
  }, () => 0.7);

  // The stone: from behind whoever is looking, through the window, onto the die, and there it is.
  const pebble = new IcosahedronGeometry(1, 1);
  const points = pebble.getAttribute('position');
  for (let point = 0; point < points.count; point += 1) {
    const [x, y, z] = [points.getX(point), points.getY(point), points.getZ(point)];
    const dent = 0.86 + 0.2 * Math.abs(Math.sin(x * 5 + y * 9 + z * 7));
    points.setXYZ(point, x * dent * 1.15, y * dent * 0.92, z * dent * 0.8);
  }
  const REST: Point = [2.15, -1.05];
  const stoneAt = (seconds: number) => {
    const come = clamp01((seconds - THROWN) / (HITS - THROWN));
    if (come < 1) return { x: BLOW[0] - 5 * (1 - come), y: BLOW[1] - 3.4 * (1 - come), z: 0.4 + 24 * (1 - come) };
    const bounce = clamp01((seconds - HITS) / (TOCK - HITS));
    if (bounce < 1) return { x: BLOW[0] + (0.35 - BLOW[0]) * bounce, y: BLOW[1] + (0.2 - BLOW[1]) * bounce, z: 0.4 + 1.6 * bounce + 6 * bounce * (1 - bounce) };
    const fall = clamp01((seconds - TOCK) / 0.36);
    const rolled = easeOut((seconds - TOCK - 0.36) / 0.5);
    return {
      x: 0.35 + (REST[0] - 0.35) * (0.84 * fall + 0.16 * rolled), y: 0.2 + (REST[1] - 0.2) * (0.84 * fall + 0.16 * rolled), z: 2 * (1 - fall ** 2) + 0.36 + 3.2 * fall * (1 - fall),
    };
  };
  const stone = new Mesh(pebble, matterOf(theatre, {
    color: 0x9a938c, roughness: 0.85, envMapIntensity: 0.9, flatShading: true,
  }));
  theatre.put(stone, { order: 3, z: 0 }, [pebble, stone.material], (seconds) => {
    stone.visible = seconds > THROWN;
    const { x, y, z } = stoneAt(seconds);
    stone.position.set(theatre.x + x, theatre.y + y, z);
    const turned = Math.min(seconds, TOCK + 0.8 - 0.4 * Math.exp(-3 * Math.max(0, seconds - TOCK)));
    stone.rotation.set(turned * 9, turned * 5, 0);
    stone.scale.setScalar(0.44);
  });
  theatre.sheet({ map: paintShade(0.6), order: 2, z: 0.012 }, (seconds) => {
    const { x, y, z } = stoneAt(seconds);
    return seconds > HITS ? {
      x: x + 0.1 + z * 0.1, y: y - 0.1 - z * 0.1, width: 1.3, opacity: 0.9 * envelope(z, [-1, 0, 0.4, 5]),
    } : null;
  });
};
