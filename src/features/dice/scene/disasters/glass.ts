import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, IcosahedronGeometry, Mesh, MeshBasicMaterial, RingGeometry, TetrahedronGeometry, Vector3,
} from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import type { Point } from '../ribbons';
import {
  addRings, fitting, RADIUS, windowOnce,
} from '../triumphs/glass';
import { arrange, breakPlate, circle } from '../triumphs/pieces';
import { addSolids, matterOf } from '../triumphs/solids';
import { ease } from '../triumphs/sky';
import type { Triumph } from '../triumphs/theatre';
import { paintShade } from './mishaps';

/** The rings were about to fit. Somebody, outside, was playing with a stone. */
const [THROWN, HITS, TOCK, LAST] = [0.5, 0.92, 1.16, 2.1];
/** Where it goes through. */
const BLOW: Point = [-1.55, 1.75];
const WEIGHT = 13;
const FLAT = new Vector3(0, 0, 1);

/** Tighter around the hole. */
const seedsAround = () => Array.from({ length: 46 }, (_, index): Point => {
  const [angle, away] = [index * 2.39996 + between(-0.3, 0.3), 0.35 + RADIUS * 1.5 * ((index + between(0, 0.8)) / 46) ** 0.85];
  return [BLOW[0] + Math.cos(angle) * away, BLOW[1] + Math.sin(angle) * away];
}).filter(([x, y]) => Math.hypot(x, y) < RADIUS * 0.98);

export const strayStone: Triumph = (theatre) => {
  theatre.lasts(3.3);
  theatre.lead((seconds) => {
    // The stone lands on it: that is what this day is like.
    const age = Math.max(0, seconds - TOCK);
    return { lift: 0.9 * Math.sin(clamp01(seconds / 0.6) * Math.PI) + 0.45 * Math.sin(Math.min(Math.PI, age * 13)), turn: TAU * easeOut(seconds / 0.9) + 0.3 * Math.sin(age * 20) * Math.exp(-6 * age), x: 0.1 * ease(age / 0.2) };
  });
  theatre.strike({ at: HITS, shake: 0.2 }, { at: TOCK, shake: 0.06 });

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
  const highest = broken.pieces.reduce((best, { middle }, index) => (middle.y > broken.pieces[best].middle.y ? index : best), 0);
  const falls = broken.pieces.map(({ middle }, index) => {
    const away = Math.hypot(middle.x - BLOW[0], middle.y - BLOW[1]);
    return {
      // From the hole outwards, one after the other. The last one takes its time.
      start: index === highest ? LAST : HITS + (away < 0.9 ? 0 : 0.1 + away * 0.1 + between(0, 0.42)),
      aside: ((middle.x - BLOW[0]) * between(0.05, 0.4)) / Math.max(0.6, away),
      axis: new Vector3(between(-1, 1), between(-0.5, 0.5), between(-0.4, 0.4)).normalize(),
      spin: between(1.5, 5) * (Math.random() < 0.5 ? 1 : -1),
      high: between(0.5, 2),
      isLast: index === highest,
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
        start, aside, axis, spin, high, isLast,
      } = falls[index];
      const age = Math.max(0, seconds - start);
      const { middle } = broken.pieces[index];
      if (theatre.y + middle.y - WEIGHT * age ** 2 < -height / 2 - 6) return 0;
      placement.aside.set(aside * age * 4, -WEIGHT * age ** 2, high * ease(age / 0.3));
      placement.turned.setFromAxisAngle(axis, spin * age);
      // It holds by one corner, and creaks.
      if (isLast && seconds > HITS + 0.5 && !age) placement.turned.setFromAxisAngle(FLAT, Math.sin((seconds - HITS) * 9) * 0.07 * ease((seconds - HITS - 0.5) / 0.8));
      return 1;
    });
  });
  // What is left: a round hole, in a wall that one had forgotten.
  const frame = new Mesh(new RingGeometry(RADIUS * 0.965, RADIUS * 1.09, 72), matterOf(theatre, {
    color: 0x6e6874, roughness: 0.9, envMapIntensity: 0.7, transparent: true,
  }));
  theatre.put(frame, { order: 5, z: 0.05 }, [frame.geometry, frame.material], (seconds) => {
    const shown = ease(seconds / 0.5);
    frame.material.opacity = shown;
    frame.scale.setScalar(0.85 + 0.15 * shown);
  });
  // The bits that still hold to it.
  const teeth = Array.from({ length: 23 }, (_, index) => {
    const [angle, wide] = [((index + between(-0.35, 0.35)) / 23) * TAU, between(0.05, 0.13)];
    return {
      corners: [[angle - wide, 0.985], [angle + between(-0.05, 0.05), between(0.8, 0.94)], [angle + wide * 0.8, 0.985]].flatMap(([at, reach]) => [Math.cos(at) * reach * RADIUS, Math.sin(at) * reach * RADIUS, 0]),
      tone: new Color([0x2458c8, 0xb41c3c, 0x2a62d6, 0xc89428, 0x7a3cc0][index % 5]).toArray(),
    };
  });
  const jagged = new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(teeth.flatMap(({ corners }) => corners), 3))
    .setAttribute('color', new Float32BufferAttribute(teeth.flatMap(({ tone }) => [...tone, ...tone, ...tone]), 3));
  const left = new Mesh(jagged, new MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: DoubleSide }));
  theatre.put(left, { order: 3, z: 0.03 }, [jagged, left.material], (seconds) => { left.visible = seconds >= HITS; });
  addSolids(theatre, 90, {
    geometry: new TetrahedronGeometry(1), matter: new MeshBasicMaterial({ toneMapped: false }), colors: [0xff4a68, 0x4a86ff, 0x38dca0, 0xffc84a, 0xb468ff, 0xffffff], order: 6,
  }, (index) => {
    const [angle, speed, up, size, spin] = [between(0, TAU), 0.5 + 9 * Math.random() ** 1.6, between(1, 9), between(0.035, 0.13), between(5, 15)];
    return (piece, seconds, { height }) => {
      const age = seconds - HITS;
      const [x, y] = [BLOW[0] + Math.cos(angle) * speed * age, BLOW[1] + Math.sin(angle) * speed * age - WEIGHT * 0.8 * age ** 2];
      if (age <= 0 || theatre.y + y < -height / 2 - 6) return false;
      piece.position.set(x, y, 0.4 + up * age);
      piece.rotation.set(spin * age, index, spin * 0.7 * age);
      piece.scale.set(size, size * 1.7, size * 0.4);
      return true;
    };
  });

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
