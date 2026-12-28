import {
  Color, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Vector3,
} from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import {
  createCoin, createCrown, createJewel, createMound, HEAP, heightAt, paintHeap, paintStamp, spreadAt, untidy,
} from './hoard';
import { addGlints, addRays, paintSpot } from './props';
import { once, paintDisc } from '../textures';
import type { Triumph } from './theatre';

/** The die falls back, the gold gushes out from under it, the crown comes down, and the dragon takes it all back. */
const [BURSTS, CROWNED, GOES, ENDS] = [0.55, 2.2, 3.3, 3.95];
/** Those that fall. The heap under them is painted, and makes the number. */
const COINS = 145;
const JEWELS = 15;
const STONES = [0xc00426, 0x0a36c8, 0x008a48];
const [UP, TOWARDS] = [new Vector3(0, 1, 0), new Vector3(0, 0, 1)];

export const stampOnce = once(paintStamp);
const [heapOnce, crownOnce] = [once(paintHeap), once(createCrown)];

/** Where a piece ends, and how it gets there. */
interface Fall {
  angle: number;
  away: number;
  /** When it leaves the die, how long it flies, and how high. */
  start: number;
  lasts: number;
  high: number;
  axis: Vector3;
  spin: number;
  rest: Quaternion;
  size: number;
}

/** Somebody has just found the hoard. */
export const dragon: Triumph = (theatre) => {
  theatre.lasts(ENDS);
  theatre.lead((seconds) => {
    const progress = clamp01(seconds / BURSTS);
    return { lift: 4 * progress * (1 - progress) * 2.4, turn: TAU * easeOut(seconds / 0.85) };
  });
  theatre.strike({ at: BURSTS, shake: 0.13 }, { at: CROWNED, shake: 0.1 });
  addRays(theatre, ['255 206 90', '255 170 40'], 0.75, BURSTS);

  const gold = () => new MeshStandardMaterial({
    metalness: 1, roughness: 0.24, envMap: theatre.reflections, envMapIntensity: 1.75, emissive: 0x7a3600, emissiveIntensity: 0.3,
  });
  /** How much of the hoard is there. */
  const risen = (seconds: number) => easeOut((seconds - BURSTS - 0.35) / 1.05);

  theatre.sheet({ map: paintSpot('10 4 0', 0.6), order: 0, z: 0.004 }, (seconds) => ({
    y: -0.12, width: 11.4 * easeOut((seconds - BURSTS) / 0.9), opacity: 0.7 * envelope(seconds, [BURSTS, BURSTS + 0.4, GOES, ENDS - 0.1]),
  }));
  const painted = heapOnce();
  const mound = new Mesh(createMound(), new MeshBasicMaterial({ map: painted, alphaTest: 0.5, toneMapped: false }));
  theatre.put(mound, { order: 1, z: 0.01 }, [mound.geometry, mound.material, painted], (seconds) => {
    const grown = risen(seconds) * (1 - clamp01((seconds - GOES - 0.1) / 0.45) ** 2);
    mound.visible = grown > 0.02;
    mound.scale.set(0.35 + 0.65 * grown, 0.35 + 0.65 * grown, Math.max(0.001, grown));
  });

  const [matrix, place, size, slope] = [new Matrix4(), new Vector3(), new Vector3(), new Vector3()];
  const turn = new Quaternion();
  const fallOf = (index: number, count: number, isStone: boolean): Fall => {
    // Evenly spread, as the seeds of a sunflower are.
    const share = (index + 0.5) / count;
    const angle = index * 2.39996 + between(-0.2, 0.2);
    // A few have rolled further than the others. One in twelve: at this angle from each other, they go all around.
    const strays = !isStone && index % 12 === 0 ? between(0.5, 1.9) : 0;
    const away = (HEAP.near + 0.3 + (HEAP.far * 0.86 - HEAP.near - 0.5) * Math.sqrt(share) ** (isStone ? 1.1 : 1.25)) * spreadAt(angle) + untidy() * share + strays;
    // It lies on the slope of the heap, more or less.
    slope.set(Math.cos(angle), Math.sin(angle), 0).multiplyScalar((heightAt(away - 0.1) - heightAt(away + 0.1)) * 3.2);
    slope.add(new Vector3(between(-0.42, 0.42), between(-0.42, 0.42), 1)).normalize();
    return {
      angle,
      away,
      start: BURSTS + (1 - share) * 0.12 + between(0, 0.5),
      lasts: between(0.55, 0.95),
      high: between(3, 9) + (Math.random() > 0.86 ? between(6, 13) : 0),
      axis: new Vector3(between(-1, 1), between(-1, 1), between(-1, 1)).normalize(),
      spin: between(9, 22) * (isStone ? 0.5 : 1),
      rest: new Quaternion().setFromUnitVectors(UP, slope).multiply(new Quaternion().setFromAxisAngle(UP, between(0, TAU))),
      size: isStone ? between(0.22, 0.36) : between(0.33, 0.43),
    };
  };
  /** Where it is, and how it is turned. Gives back its size. */
  const follow = ({
    angle, away, start, lasts, high, axis, spin, rest, size: own,
  }: Fall, seconds: number, thickness: number) => {
    const age = seconds - start;
    if (age <= 0) return 0;
    const flown = clamp01(age / lasts);
    const reach = away * (1 - (1 - flown) ** 1.5);
    const ground = heightAt(away) * risen(seconds) + thickness;
    // It bounces twice, then the crown makes all of it jump, from the nearest to the furthest.
    const landed = Math.max(0, age - lasts);
    const jolt = seconds - CROWNED - (away - 1) * 0.055;
    const hop = Math.abs(Math.sin(landed * 13)) * Math.exp(-7.5 * landed) * 0.9 + (jolt > 0 ? (Math.sin(Math.min(Math.PI, jolt * 13)) * 0.34) / away : 0);
    place.set(Math.cos(angle) * reach, Math.sin(angle) * reach, ground * flown + 0.6 * (1 - flown) + 4 * high * flown * (1 - flown) + (landed ? hop : 0));
    turn.setFromAxisAngle(axis, spin * (Math.min(age, lasts) - lasts)).multiply(rest);
    // The edge of the heap goes first.
    const left = 1 - clamp01((seconds - GOES - (1 - away / HEAP.far) * 0.28) / 0.26) ** 2;
    return own * left * clamp01(age / 0.08);
  };

  const stamp = stampOnce();
  const coinMatter = gold();
  Object.assign(coinMatter, { bumpMap: stamp, bumpScale: 2.4 });
  const coins = new InstancedMesh(createCoin(), coinMatter, COINS);
  const tint = new Color();
  const jewelMatter = new MeshStandardMaterial({
    metalness: 0.62, roughness: 0.05, envMap: theatre.reflections, envMapIntensity: 3.6, flatShading: true, vertexColors: true,
  });
  const jewels = new InstancedMesh(createJewel(), jewelMatter, JEWELS);
  const falls = [
    { mesh: coins, thickness: 0.07, paths: Array.from({ length: COINS }, (_, index) => fallOf(index, COINS, false)) },
    { mesh: jewels, thickness: 0.26, paths: Array.from({ length: JEWELS }, (_, index) => fallOf(index + 2, JEWELS + 3, true)) },
  ];
  falls[0].paths.forEach((_, index) => coins.setColorAt(index, tint.set([0xffae28, 0xffbf45, 0xe8901c, 0xffb636][index % 4])));
  falls[1].paths.forEach((_, index) => jewels.setColorAt(index, tint.set(STONES[index % 3])));
  falls.forEach(({ mesh, thickness, paths }) => {
    Object.assign(mesh, { frustumCulled: false });
    theatre.put(mesh, { order: 2, z: 0.01 }, [mesh.geometry, mesh], (seconds) => {
      paths.forEach((path, index) => mesh.setMatrixAt(index, matrix.compose(place, turn, size.setScalar(follow(path, seconds, thickness) || 0.0001))));
      Object.assign(mesh.instanceMatrix, { needsUpdate: true });
      // The studio turns around the gold: it glitters without moving.
      [coinMatter, jewelMatter].forEach(({ envMapRotation }) => envMapRotation.set(Math.sin(seconds * 1.1) * 0.35, Math.cos(seconds * 0.9) * 0.35, seconds * 0.9));
    });
  });

  // Its shadow on the coins, without which it would be lost among them.
  theatre.sheet({
    map: paintDisc(256, [[0.24, 'rgb(26 8 0 / 0)'], [0.36, 'rgb(26 8 0 / 0.9)'], [0.6, 'rgb(26 8 0 / 0.6)'], [1, 'rgb(26 8 0 / 0)']]), order: 3, z: 1.04,
  }, (seconds) => ({
    y: -0.1, width: 7.4, opacity: 0.9 * envelope(seconds, [CROWNED - 0.3, CROWNED, GOES + 0.1, GOES + 0.4]),
  }));
  const { gold: shape, settings } = crownOnce();
  const crownMatter = gold();
  Object.assign(crownMatter, { vertexColors: true, roughness: 0.16, envMapIntensity: 2.6 });
  const crown = new Group();
  const set = new InstancedMesh(jewels.geometry, jewelMatter, settings.length);
  settings.forEach(({ place: at, size: own }, index) => {
    turn.setFromUnitVectors(UP, slope.copy(at).setZ(0).normalize().multiplyScalar(-0.45)
      .add(TOWARDS)
      .normalize());
    set.setMatrixAt(index, matrix.compose(at, turn, size.setScalar(own)));
    set.setColorAt(index, tint.set(STONES[index % 2]));
  });
  crown.add(new Mesh(shape, crownMatter), set);
  theatre.put(crown, { order: 3, z: 0 }, [shape, crownMatter, coinMatter, jewelMatter, stamp, set], (seconds) => {
    const come = clamp01((seconds - CROWNED + 0.5) / 0.5);
    const gone = clamp01((seconds - GOES - 0.18) / 0.36);
    crown.visible = come > 0 && gone < 1;
    // It falls from where we look, slows down, and closes on the die.
    crown.position.z = 1.18 + 15 * (1 - come) ** 1.6 + gone ** 2 * 6;
    crown.rotation.z = -2.6 * (1 - easeOut(come)) + Math.max(0, seconds - CROWNED) * 0.24;
    crown.scale.setScalar(clamp01(come * 5) * (1 - gone ** 3) || 0.0001);
    crownMatter.envMapRotation.set(0.3, 0, seconds * 1.7);
  });
  addGlints(theatre, 24, { reach: [1.4, 4.2], from: 1.3 });
};
