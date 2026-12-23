import {
  Color, Float32BufferAttribute, InstancedMesh, LatheGeometry, Matrix4, MeshStandardMaterial, Quaternion, SphereGeometry, Vector2, Vector3, type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { once } from '../textures';
import {
  addCircle, addMist, addShockwave, addWisps, paintRunes, paintStar,
} from './decor';
import { paintSpot } from './props';
import { around, thrown, type Triumph } from './theatre';

/** The bones fly off, come back as a hand, which takes the die, then lets go. */
const [GATHERS, HOLDS, CLOSES, FALLS] = [0.72, 1.36, 1.46, 2.62];
const [UP, TOWARDS] = [new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
const STRAYS = 26;

/** Pale along the shaft, browner where it was joined to another. */
function aged(geometry: BufferGeometry) {
  const [pale, brown, color] = [new Color(0xfff4dc), new Color(0xc79f68), new Color()];
  const points = geometry.getAttribute('position');
  const colors = Array.from({ length: points.count }, (_, index) => color.lerpColors(pale, brown, clamp01((Math.abs(points.getY(index)) - 0.26) / 0.34) * 0.8).toArray());
  return geometry.setAttribute('color', new Float32BufferAttribute(colors.flat(), 3));
}
const turned = (...profile: [x: number, y: number][]) => new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), 9);
/** One bone, a unit from end to end. A long one is stretched as much as it says, which its ends do not follow. */
const createBone = (stretch = 1) => aged(mergeGeometries([
  turned([0, -0.46], [0.11, -0.43], [0.088, -0.43 + 0.17 / stretch], [0.074, 0], [0.088, 0.43 - 0.17 / stretch], [0.11, 0.43], [0, 0.46]),
  ...[[-0.08, -1], [0.08, -1], [-0.08, 1], [0.08, 1]].map(([x, end]) => new SphereGeometry(0.105, 8, 6).scale(1, 1 / stretch, 1).translate(x, end * (0.5 - 0.07 / stretch), 0)),
]));
/** The last one of a finger. */
const createTip = () => aged(turned([0, -0.5], [0.12, -0.44], [0.13, -0.36], [0.082, -0.1], [0.07, 0.2], [0.05, 0.42], [0, 0.52]));

/** The small ones of the wrist. */
const createPebble = () => aged(new SphereGeometry(0.5, 10, 8));

/** Where a finger leaves the palm, which way, how long its bones are, and when it closes. */
const FINGERS = [
  [[-1.32, 0.92], 1.98, [1.12, 0.74, 0.6], 0.09],
  [[-0.5, 1.3], 1.7, [1.36, 0.92, 0.66], 0.05],
  [[0.38, 1.32], 1.45, [1.42, 0.98, 0.68], 0.02],
  [[1.2, 0.98], 1.18, [1.26, 0.86, 0.64], 0],
] as const;
/** How far each joint of a finger is raised over the table, open then closed on the die. */
const [OPEN, CLOSED] = [[0.1, 0.2, 0.28], [1.42, 2.38, 3.02]];
const [WRIST_Y, PALM_Z] = [-1.75, 0.16];

type Kind = 'bone' | 'long' | 'tip' | 'pebble';
interface Placed {
  center: Vector3;
  heading: Vector3;
  long: number;
  width: number;
  kind: Kind;
}

/** The whole hand under the die, more or less closed. */
function handAt(closedAt: (start: number) => number): Placed[] {
  const placed: Placed[] = [];
  const add = (from: Vector3, to: Vector3, width: number, kind: Kind = 'bone') => {
    const heading = to.clone().sub(from);
    placed.push({
      center: from.clone().add(to).multiplyScalar(0.5), long: heading.length() * 1.02, heading: heading.normalize(), width, kind,
    });
  };
  const flat = (x: number, y: number) => new Vector3(x, y, PALM_Z);
  const finger = (root: Vector3, bones: readonly number[], raised: (joint: number) => number, heading: number) => {
    bones.reduce((from, long, joint) => {
      const lift = raised(joint);
      const to = from.clone().add(new Vector3(Math.cos(heading) * Math.cos(lift), Math.sin(heading) * Math.cos(lift), Math.sin(lift)).multiplyScalar(long));
      add(from, to, 1 - joint * 0.12, joint === bones.length - 1 ? 'tip' : 'bone');
      return to;
    }, root);
  };

  FINGERS.forEach(([[x, y], heading, bones, start]) => {
    const share = closedAt(start);
    add(flat(x * 0.42, WRIST_Y + 0.28), flat(x, y), 1.05, 'long');
    finger(flat(x, y), bones, (joint) => OPEN[joint] + (CLOSED[joint] - OPEN[joint]) * share, heading);
  });
  // The thumb comes across, instead of folding on itself.
  const share = closedAt(0.12);
  const thumb = flat(1.42, -0.7);
  add(flat(0.62, -1.5), thumb, 1.15);
  finger(thumb, [1.12, 0.84], (joint) => [0.12, 0.2][joint] + share * [1.1, 0.75][joint], 0.62 + share * 1.75);
  // The wrist, and what is left of the arm.
  for (const [x, y] of [[-0.55, -1.72], [0, -1.62], [0.5, -1.78], [-0.28, -2.02], [0.26, -2.05]]) add(flat(x - 0.2, y), flat(x + 0.2, y + 0.06), 0.36, 'pebble');
  add(flat(-0.36, -2.2), flat(-0.5, -5.4), 1.7, 'long');
  add(flat(0.36, -2.2), flat(0.42, -5.4), 1.45, 'long');
  return placed;
}

const [runesOnce, starOnce] = [once(() => paintRunes('255 200 120')), once(() => paintStar('255 190 110', 8, 3))];

/** An old bone that has seen worse: somebody calls it back, and it takes what is its own. */
export const bone: Triumph = (theatre) => {
  // Candles around a circle: this did not happen by itself.
  addCircle(theatre, {
    runes: runesOnce(), star: starOnce(), size: 9.6, from: 0.35, to: FALLS + 0.55, strength: 0.95,
  });
  addWisps(theatre, 5, {
    light: '255 164 70', circle: 9.6, from: 0.5, to: FALLS + 0.5, size: 1.15,
  });
  addMist(theatre, 12, {
    light: '206 176 126', reach: [1.6, 5], from: 0, to: 3.3, strength: 0.26,
  });
  addShockwave(theatre, {
    at: CLOSES + 0.2, light: '255 220 160', reach: 24, lasts: 0.7,
  });
  // What the fist throws up when it closes.
  theatre.swarm(26, { colors: [0xd8c39a, 0xb79d70, 0xe8d8b4], map: paintSpot('255 255 255', 0.4), order: 1 }, (index) => {
    const [angle, speed, size] = [around(index, 26), between(6, 13), between(0.9, 1.9)];
    return (seconds) => (seconds > CLOSES + 0.2 ? { ...thrown({ angle, speed, drag: 3 }, seconds - CLOSES - 0.2), width: size * (0.5 + (seconds - CLOSES) * 1.1) } : null);
  }, (seconds) => 0.5 * envelope(seconds, [CLOSES + 0.2, CLOSES + 0.26, CLOSES + 0.4, CLOSES + 1.2]));
  // The souls of its joints, as long as they hold.
  theatre.swarm(34, {
    colors: [0xfff0c8, 0xffcf86, 0xffe2b0], map: paintSpot('255 255 255', 0.3), additive: true, order: 5, z: 2.4,
  }, (index) => {
    const [side, start, speed, size] = [between(-1.6, 1.6), GATHERS + (index / 34) * 1.7, between(1.2, 2.8), between(0.12, 0.34)];
    const foot = between(-4.6, 2.6);
    return (seconds) => {
      const age = seconds - start;
      const left = envelope(age, [0, 0.15, 0.4, 0.95]);
      return left ? { x: side * 0.7 - foot * -0.14 + Math.sin(age * 5 + index) * 0.2, y: foot + speed * age, width: size * left } : null;
    };
  });
  theatre.strike({ at: 0, shake: 0 }, { at: CLOSES + 0.2, shake: 0.2 });
  // It hangs in the air while the hand gathers under it, then lies in the palm.
  theatre.lead((seconds) => {
    const down = easeOut((seconds - HOLDS + 0.1) / 0.24);
    return { lift: 1.75 * easeOut(seconds / 0.5) * (1 - down) + 0.32 * down * (1 - clamp01((seconds - FALLS) / 0.3)), turn: TAU * easeOut(seconds / 1.2) };
  });
  theatre.swarm(20, { colors: [0xd8c39a, 0xb79d70, 0xe8d8b4], map: paintSpot('255 255 255', 0.4), order: 1 }, (index) => {
    const [angle, speed, size] = [around(index, 20), between(4, 9), between(1.1, 2.3)];
    return (seconds) => ({ ...thrown({ angle, speed, drag: 2.6 }, seconds), width: size * (0.4 + seconds * 0.8) });
  }, (seconds) => 0.4 * envelope(seconds, [0, 0.1, 0.4, 1.7]));

  const parts = handAt(() => 0);
  const matter = new MeshStandardMaterial({
    vertexColors: true, roughness: 0.52, envMap: theatre.reflections, envMapIntensity: 0.9,
  });
  const meshOf = (kind: Kind, geometry: BufferGeometry, more = 0) => {
    const mesh = new InstancedMesh(geometry, matter, parts.filter((part) => part.kind === kind).length + more);
    mesh.frustumCulled = false;
    // It has its own angle, as any hand has.
    mesh.rotation.z = -0.16;
    return mesh;
  };
  const meshes: Record<Kind, InstancedMesh> = {
    bone: meshOf('bone', createBone(), STRAYS), long: meshOf('long', createBone(2.6)), tip: meshOf('tip', createTip()), pebble: meshOf('pebble', createPebble()),
  };
  const count = parts.length + STRAYS;
  const flights = Array.from({ length: count }, (_, index) => ({
    angle: around((index * 7) % count, count, 1.5),
    speed: between(5, 12),
    up: between(5, 17),
    axis: new Vector3(between(-1, 1), between(-1, 1), between(-1, 1)).normalize(),
    spin: between(4, 11),
    start: between(0, 0.16),
    long: between(0.6, 1.25),
  }));

  const [matrix, place, size] = [new Matrix4(), new Vector3(), new Vector3()];
  const [tumble, rest] = [new Quaternion(), new Quaternion()];
  /** In the air, thrown from the die. Some of them come close to who looks. */
  const fly = ({
    angle, speed, up, axis, spin,
  }: (typeof flights)[number], seconds: number) => {
    const { x, y } = thrown({ angle, speed }, seconds);
    place.set(x, y, Math.max(0.2, 0.8 + up * seconds - 11 * seconds ** 2));
    tumble.setFromAxisAngle(axis, spin * seconds);
  };
  (['long', 'tip', 'pebble'] as const).forEach((kind) => theatre.put(meshes[kind], { order: 2, z: 0 }, [meshes[kind].geometry, meshes[kind]], () => {}));
  theatre.put(meshes.bone, { order: 2, z: 0 }, [meshes.bone.geometry, matter, meshes.bone], (seconds) => {
    const counts = {
      bone: 0, long: 0, tip: 0, pebble: 0,
    };
    const put = (kind: Kind, long: number, width: number) => {
      size.set(width || 0.0001, long || 0.0001, width || 0.0001);
      meshes[kind].setMatrixAt(counts[kind], matrix.compose(place, tumble, size));
      counts[kind] += 1;
    };
    handAt((start) => easeOut((seconds - CLOSES - start) / 0.26)).forEach(({
      center, heading, long, width, kind,
    }, index) => {
      const flight = flights[index];
      const share = clamp01((seconds - GATHERS - flight.start) / 0.46);
      const joined = share * share * (3 - 2 * share);
      fly(flight, Math.min(seconds, GATHERS + 0.3));
      // They come back in a whirl.
      place.applyAxisAngle(TOWARDS, 1.4 * (joined - joined ** 3)).lerp(center, joined);
      tumble.slerp(rest.setFromUnitVectors(UP, heading), joined);
      // Then nothing holds them together any more.
      const age = Math.max(0, seconds - FALLS);
      place.x += Math.cos(flight.angle) * flight.speed * 0.42 * age;
      place.y += Math.sin(flight.angle) * flight.speed * 0.42 * age - 2.5 * age ** 2;
      if (age) tumble.multiply(rest.setFromAxisAngle(flight.axis, flight.spin * 0.6 * age));
      const left = 1 - clamp01((age - 0.22) / 0.42);
      put(kind, long * left, width * left * clamp01(seconds / 0.12));
    });
    flights.slice(parts.length).forEach((flight) => {
      fly(flight, seconds);
      place.y -= 2.4 * seconds ** 2;
      const left = envelope(seconds, [0, 0.12, 1.3, 1.9]);
      put('bone', flight.long * left, 1.1 * left);
    });
    Object.values(meshes).forEach(({ instanceMatrix }) => Object.assign(instanceMatrix, { needsUpdate: true }));
  });
};
