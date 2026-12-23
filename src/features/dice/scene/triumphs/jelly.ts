import {
  DoubleSide, InstancedMesh, Matrix4, Object3D, Quaternion, SphereGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { channelsOf } from '../paint';
import { paintTexture } from '../textures';
import { gemOfDie } from '../../model/diceSets';
import { skinOf } from './pieces';
import { addGlints, paintSpot } from './props';
import { ease } from './sky';
import { addSolids, matterOf } from './solids';
import {
  around, thrown, type Span, type Theatre, type Triumph,
} from './theatre';

/** The colours of a jelly that nobody has given any flavour. */
export const GREEN = gemOfDie('jelly', 6, 0).ramp;
/** The same colour, seen through by this much. */
const clear = (hex: string, share: number) => `rgb(${channelsOf(hex)} / ${share})`;

/** One side of a cube: hardly anything in the middle, and more and more of it towards the edges, where the light gathers. */
export const paintJelly = ([, deep, plain, pale, light]: readonly string[] = GREEN) => paintTexture(256, (context, radius) => {
  const [body, rim] = [context.createRadialGradient(-radius * 0.1, -radius * 0.1, radius * 0.2, 0, 0, radius * 1.3), context.createLinearGradient(-radius, -radius, radius, radius)];
  ([[0, clear(plain, 0.52)], [0.62, clear(plain, 0.7)], [1, clear(deep, 0.95)]] as const).forEach(([at, tone]) => body.addColorStop(at, tone));
  context.fillStyle = body;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
  ([[0, clear(light, 0.95)], [0.5, clear(pale, 0.5)], [1, clear(pale, 0.75)]] as const).forEach(([at, tone]) => rim.addColorStop(at, tone));
  context.strokeStyle = rim;
  context.lineWidth = radius * 0.13;
  context.beginPath();
  context.roundRect(-radius * 0.93, -radius * 0.93, radius * 1.86, radius * 1.86, radius * 0.2);
  context.stroke();
  // Bubbles, that will never come up.
  for (let bubble = 0; bubble < 11; bubble += 1) {
    const [x, y, size] = [between(-0.7, 0.7) * radius, between(-0.7, 0.7) * radius, between(0.025, 0.085) * radius];
    context.fillStyle = clear(light, 0.42);
    context.beginPath();
    context.arc(x, y, size, 0, TAU);
    context.fill();
    context.fillStyle = 'rgb(255 255 255 / 0.9)';
    context.beginPath();
    context.arc(x - size * 0.35, y - size * 0.35, size * 0.3, 0, TAU);
    context.fill();
  }
});

/** What a cube of it is made of, and what was in there. */
export const jellyOf = (theatre: Pick<Theatre, 'reflections'>, ramp = GREEN) => matterOf(theatre, {
  map: paintJelly(ramp), transparent: true, roughness: 0.07, envMapIntensity: 1.5, emissive: ramp[2], emissiveIntensity: 0.3, depthWrite: false,
});
export const lootOf = (theatre: Pick<Theatre, 'reflections'>) => matterOf(theatre, {
  vertexColors: true, roughness: 0.28, metalness: 0.25, envMapIntensity: 1.8, side: DoubleSide,
});

/** What has splashed on the table: a puddle that bulges here and there, and arms that end with a drop. */
const paintSplash = ([dark, deep, plain, pale]: readonly string[]) => paintTexture(512, (context, radius) => {
  const blobs: [x: number, y: number, size: number][] = [[0, 0, 0.36]];
  const add = (angle: number, away: number, size: number) => blobs.push([Math.cos(angle) * away, Math.sin(angle) * away, size]);
  for (let bulge = 0; bulge < 15; bulge += 1) add(around(bulge, 15), between(0.26, 0.36), between(0.08, 0.17));
  for (let arm = 0; arm < 9; arm += 1) {
    const [angle, reach, wide] = [around(arm, 9), between(0.54, 0.84), between(0.045, 0.075)];
    for (let away = 0.34; away < reach; away += 0.022) add(angle, away, wide * (1 - 0.45 * Math.sin(((away - 0.34) / (reach - 0.34)) * Math.PI * 0.8)));
    add(angle, reach, wide * between(1.15, 1.55));
  }
  for (let stray = 0; stray < 12; stray += 1) add(between(0, TAU), between(0.62, 0.92), between(0.014, 0.04));
  /** Each coat of paint is a little smaller than the one under it, and set towards the light. */
  const spill = (color: string, thin: number, offset: number) => {
    context.fillStyle = color;
    context.beginPath();
    blobs.filter(([, , size]) => size > thin).forEach(([x, y, size]) => {
      context.moveTo((x + offset + size - thin) * radius, (y + offset) * radius);
      context.arc((x + offset) * radius, (y + offset) * radius, (size - thin) * radius, 0, TAU);
    });
    context.fill();
  };
  spill(dark, 0, 0);
  spill(deep, 0.012, -0.003);
  spill(plain, 0.03, -0.009);
  spill(pale, 0.046, -0.014);
  spill('rgb(255 255 255 / 0.13)', 0.066, -0.024);
  context.fillStyle = 'rgb(255 255 255 / 0.85)';
  blobs.filter(([x, y, size]) => size > 0.055 && Math.hypot(x, y) > 0.5).forEach(([x, y, size]) => {
    context.beginPath();
    context.ellipse((x - size * 0.4) * radius, (y - size * 0.42) * radius, size * radius * 0.24, size * radius * 0.13, -0.8, 0, TAU);
    context.fill();
  });
});

export const paintDrop = ([dark, , plain, pale]: readonly string[] = GREEN) => paintTexture(64, (context, radius) => {
  ([[clear(dark, 0.9), 0, 0.96], [plain, -0.04, 0.8], [pale, -0.12, 0.5], ['#ffffff', -0.36, 0.17]] as const).forEach(([tone, offset, size]) => {
    context.fillStyle = tone;
    context.beginPath();
    context.arc(radius * offset, radius * offset, radius * size, 0, TAU);
    context.fill();
  });
});

/** A cube of jelly, a unit wide, standing on the ground. */
export const createCube = (radius = 0.2) => new RoundedBoxGeometry(1, 1, 1, 3, radius).translate(0, 0, 0.5);

/** Pressed down when it is above 0, drawn up when it is under: it never loses anything. */
export const pressed = (force: number) => ({ x: Math.exp(force * 0.5), y: Math.exp(force * 0.5), z: Math.exp(-force) });

/** One, then two, then four, then eight, then sixteen: when each of them splits. */
const SPLITS = [0.42, 0.78, 1.1, 1.4] as const;
const CLONES = 2 ** SPLITS.length - 1;
/** Then there are too many of them, and they go off one after the other. */
const [SWELLS, FIRST, LAST] = [1.78, 2, 2.34];
/** What is left of them runs to the die, and piles up. */
const [HEAPED, MELTS, GONE] = [0.42, 3.2, 3.85];
const HOP = 0.36;

/** Where they settle, in the order in which they come: five close to the die, ten around them, and room for all. */
const PLACES = [0, 2, 4, 1, 3, 5, 10, 7, 12, 6, 11, 8, 13, 9, 14].map((place) => (place < 5
  ? { angle: 0.55 + (place / 5) * TAU, reach: 2.3 } : { angle: 0.24 + ((place - 5) / 10) * TAU, reach: 4 }));

/** Which one each of them comes from, when, and where it goes. */
const familyOf = () => PLACES.map(({ angle, reach }, index) => {
  const rank = index + 1;
  const split = Math.floor(Math.log2(rank));
  const first = 2 ** split;
  return {
    parent: rank - first - 1,
    born: SPLITS[split] + (rank - first) * 0.012,
    angle: angle + between(-0.06, 0.06),
    reach: reach * between(0.96, 1.05),
    size: [0.88, 0.82, 0.76, 0.68][split] * between(0.95, 1.05),
    turn: between(-0.7, 0.7),
    bursts: FIRST + (LAST - FIRST) * (((index * 7) % CLONES) / CLONES),
  };
});

/** The die splits, and so do its copies, until they burst. All of that jelly comes back to it. */
export const jelly: Triumph = (theatre) => {
  const {
    x, y, body, gem: { ramp },
  } = theatre;
  theatre.lasts(4);
  theatre.strike({ at: FIRST, shake: 0.1 }, ...SPLITS.map((at) => ({ at: at + HOP, shake: 0.03 })), { at: LAST, shake: 0.12 }, { at: LAST + HEAPED, shake: 0.06 });
  const clones = familyOf();
  /** It draws itself up before each split, then takes it like the jelly that it is. */
  const jolt = (seconds: number, at: number) => {
    const age = seconds - at;
    return age < 0 ? 0.24 * ease((age + 0.16) / 0.16) : 0.3 * Math.exp(-6.5 * age) * Math.cos(age * 27);
  };
  theatre.lead((seconds) => {
    const next = SPLITS.reduce((sum, at) => sum + jolt(seconds, at), 0);
    const [age, piled] = [seconds - FIRST, ease((seconds - LAST + 0.12) / 0.45) * (1 - ease((seconds - MELTS) / 0.5))];
    const fear = 0.05 * envelope(seconds, [SWELLS, FIRST - 0.05, LAST, LAST + 0.2]);
    const landing = seconds > LAST + HEAPED ? 0.2 * Math.exp(-5 * (seconds - LAST - HEAPED)) * Math.cos((seconds - LAST - HEAPED) * 22) : 0;
    return {
      lift: 1.1 * piled + (age > 0 ? 1.3 * Math.sin(Math.min(1, age / 0.6) * Math.PI) : 0), turn: Math.sin(seconds * 47) * fear + TAU * easeOut((seconds - FIRST) / 0.85) * Number(age > 0), size: 1 + 0.1 * piled, squash: { x: Math.exp(next + landing), y: Math.exp(-next * 0.8 - landing), z: 1 },
    };
  });

  /** Where a copy is at a time: with the one it comes from, in the air, then in its place. Narrow screens hold them all. */
  const placeOf = (index: number, seconds: number, span: Span): { left: number; up: number; high: number } => {
    if (index < 0) return { left: x, up: y, high: 0 };
    const {
      parent, born, angle, reach,
    } = clones[index];
    const [narrow, low] = [(span.width / 2 - 0.7) / 4.3, (span.height / 2 - y * Math.sign(Math.sin(angle)) - 0.7) / 4.3].map((share) => Math.min(1, share));
    const flown = clamp01((seconds - born) / HOP);
    const from = placeOf(parent, born, span);
    const [toX, toY] = [x + Math.cos(angle) * reach * narrow, y + Math.sin(angle) * reach * low];
    return { left: from.left + (toX - from.left) * easeOut(flown), up: from.up + (toY - from.up) * easeOut(flown), high: 1.1 * 4 * flown * (1 - flown) };
  };
  const die = skinOf(body);
  if (die) {
    // Their own copy of its matter: the graphics card draws many of them otherwise than one.
    const matters = die.material.map((matter) => matter.clone());
    const pose = new Quaternion();
    const [upright, turned, stretched] = [new Matrix4(), new Matrix4(), new Matrix4()];
    const brood = new InstancedMesh(die.geometry, matters, CLONES);
    brood.frustumCulled = false;
    const piece = new Object3D();
    theatre.put(brood, { order: 3, z: 0 }, [brood, ...matters], (seconds, span) => {
      pose.copy(body.quaternion).multiply(die.quaternion);
      clones.forEach(({
        born, size, turn, bursts,
      }, index) => {
        const age = seconds - born;
        if (age <= 0 || seconds > bursts) {
          piece.scale.setScalar(0.0001);
          piece.updateMatrix();
          brood.setMatrixAt(index, piece.matrix);
          return;
        }
        const { left, up, high } = placeOf(index, seconds, span);
        const tense = clamp01((seconds - SWELLS) / (bursts - SWELLS));
        const settled = age - HOP;
        const wobble = (settled > 0 ? 0.3 * Math.exp(-5.5 * settled) * Math.cos(settled * 25) : -0.16 * Math.sin((age / HOP) * Math.PI))
          + SPLITS.reduce((sum, at) => sum + (at > born + 0.05 ? jolt(seconds, at) * 0.8 : 0), 0)
          + 0.11 * tense * Math.sin(seconds * 58 + index * 2);
        const grown = size * (0.35 + 0.65 * easeOut(age / 0.2)) * (1 + 0.5 * tense ** 3);
        // Squashed along the table, whichever way it is turned.
        upright.makeRotationFromQuaternion(pose);
        turned.makeRotationZ(turn + 0.1 * tense * Math.sin(seconds * 41 + index));
        stretched.makeScale(grown * Math.exp(wobble * 0.7), grown * Math.exp(-wobble * 0.6), grown);
        piece.matrix.copy(stretched).multiply(turned).multiply(upright).setPosition(left, up, high + 0.8 * size);
        brood.setMatrixAt(index, piece.matrix);
      });
      brood.instanceMatrix.needsUpdate = true;
    });
  }
  theatre.swarm(CLONES, {
    map: paintSpot('22 14 16', 0.4), isWide: true, order: 1, z: 0.014,
  }, (index) => (seconds, span) => {
    const { born, bursts, size } = clones[index];
    if (seconds < born || seconds > bursts) return null;
    const { left, up, high } = placeOf(index, seconds, span);
    return { x: left + 0.12 + high * 0.2, y: up - 0.14 - high * 0.2, width: size * (2.6 + high * 0.6) };
  }, () => 0.6);

  // Each of them leaves its mark.
  const fades = (seconds: number) => 1 - ease((seconds - MELTS) / 0.55);
  theatre.swarm(CLONES, {
    map: paintSplash(ramp), isWide: true, order: 2, z: 0.02,
  }, (index) => {
    const [turn, wide] = [between(0, TAU), between(2.7, 3.7)];
    return (seconds, span) => {
      const { bursts, size } = clones[index];
      const age = seconds - bursts;
      if (age <= 0 || seconds > GONE) return null;
      const { left, up } = placeOf(index, bursts, span);
      return {
        x: left, y: up, turn, width: wide * size * (0.3 + 0.7 * easeOut(age / 0.2)) * (0.4 + 0.6 * fades(seconds)),
      };
    };
  }, (seconds) => 0.94 * fades(seconds));
  const perClone = 5;
  theatre.swarm(CLONES * perClone, {
    map: paintDrop(ramp), isWide: true, order: 5, z: 1,
  }, (drop) => {
    const index = Math.floor(drop / perClone);
    const [angle, speed, size] = [around(drop % perClone, perClone), between(5, 13), between(0.13, 0.4)];
    return (seconds, span) => {
      const { bursts } = clones[index];
      const age = seconds - bursts;
      if (age <= 0 || seconds > GONE) return null;
      const { left, up } = placeOf(index, bursts, span);
      const { x: aside, y: over } = thrown({
        angle, speed, drag: 4.2, weight: 1.4,
      }, Math.min(age, 0.75));
      return { x: left + aside, y: up + over, width: size * fades(seconds) };
    };
  });

  // The heap: round lumps, that climb on each other, with the die on top.
  const lumps = 44;
  const dome = new SphereGeometry(1, 20, 12, 0, TAU, 0, TAU * 0.3).rotateX(Math.PI / 2).translate(0, 0, -0.3);
  addSolids(theatre, lumps, { geometry: dome, matter: jellyOf(theatre, ramp), order: 4 }, (lump) => {
    const owner = clones[lump % CLONES];
    const [share, angle] = [Math.sqrt((lump + 0.5) / lumps), lump * 2.39996 + 0.3];
    const reach = 2.75 * share;
    const [size, late] = [between(0.62, 1.02) * (1.12 - 0.3 * share), 0.05 + share * 0.12];
    return (piece, seconds, span) => {
      const age = seconds - owner.bursts - 0.03;
      if (age <= 0 || seconds > GONE) return false;
      const { left, up } = placeOf(lump % CLONES, owner.bursts, span);
      const flown = clamp01((age - late) / HEAPED);
      const narrow = Math.min(1, (span.width / 2 - 0.4) / 3.6);
      const [toX, toY] = [x + Math.cos(angle) * reach * narrow, y + Math.sin(angle) * reach * 0.86];
      const way = ease(flown);
      const [landed, melted] = [age - late - HEAPED, ease((seconds - MELTS - share * 0.12) / 0.5)];
      const press = (landed > 0 ? 0.55 * Math.exp(-5 * landed) * Math.cos(landed * 21) : -0.3 * Math.sin(flown * Math.PI)) + 0.06 * Math.sin(seconds * 8 + lump * 1.7) + melted;
      const { x: wide, y: long, z: tall } = pressed(press);
      const own = size * easeOut(age / 0.16) * (1 - melted ** 2 * 0.98);
      piece.position.set(left + (toX - left) * way, up + (toY - up) * way, (0.72 * (1 - share) ** 0.8) * way * (1 - melted) + 1.7 * 4 * flown * (1 - flown));
      piece.rotation.set(0, 0, angle);
      piece.scale.set(own * wide, own * long, own * tall * 1.15);
      return true;
    };
  });
  addGlints(theatre, 14, { color: '#fffbe0', reach: [0.9, 3.2], from: LAST + 0.3 });
};
