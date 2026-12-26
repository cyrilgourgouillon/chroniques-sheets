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
import { tossed } from '../disasters/mishaps';
import { addShockwave } from './decor';
import { addGlints, paintSpot } from './props';
import { ease, lowered } from './sky';
import { addSolids, matterOf } from './solids';
import {
  around, pop, thrown, type Span, type Theatre, type Triumph,
} from './theatre';

/** The colours of a jelly that nobody has given any flavour. */
export const GREEN = gemOfDie('jelly', 6).ramp;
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
export const jellyOf = (theatre: Pick<Theatre, 'reflections'>, ramp = GREEN) => {
  const map = paintJelly(ramp);
  const jelly = matterOf(theatre, {
    map, transparent: true, roughness: 0.07, envMapIntensity: 1.5, emissive: ramp[2], emissiveIntensity: 0.3, depthWrite: false,
  });
  // Painted for this one alone: it leaves with it.
  jelly.addEventListener('dispose', () => map.dispose());
  return jelly;
};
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

/** What light draws on the ground once it has gone through a jelly: a net of bright lines, that breaks up at its edge. */
const paintNet = (light: string) => paintTexture(192, (context, radius) => {
  const pixels = context.createImageData(radius * 2, radius * 2);
  const [red, green, blue] = channelsOf(light).split(' ').map(Number);
  // The lines run between places that keep their distance: closer together in the middle, where the light is stronger.
  const hearts = Array.from({ length: 34 }, (_, index) => {
    const [angle, away] = [index * 2.39996 + between(-0.3, 0.3), Math.sqrt((index + 0.5) / 34) ** 1.2 * 1.08];
    return [Math.cos(angle) * away, Math.sin(angle) * away] as const;
  });
  for (let place = 0; place < pixels.data.length / 4; place += 1) {
    const [across, down] = [(place % (radius * 2)) / radius - 1, Math.floor(place / (radius * 2)) / radius - 1];
    const [bentX, bentY] = [across + 0.035 * Math.sin(down * 17), down + 0.035 * Math.sin(across * 15 + 1)];
    let [near, next] = [9, 9];
    hearts.forEach(([heartX, heartY]) => {
      const apart = (heartX - bentX) ** 2 + (heartY - bentY) ** 2;
      if (apart < near) [near, next] = [apart, near];
      else if (apart < next) next = apart;
    });
    const line = 1 - ease((Math.sqrt(next) - Math.sqrt(near)) / 0.13);
    const left = clamp01((1 - Math.hypot(across, down)) * 1.7);
    const white = line ** 5 * 0.75;
    pixels.data.set([red + (255 - red) * white, green + (255 - green) * white, blue + (255 - blue) * white, 255 * left * (0.16 + 0.84 * line ** 1.7)], place * 4);
  }
  context.putImageData(pixels, 0, 0);
});

/** One, then two, then four, then eight, then sixteen: when each of them splits. */
const SPLITS = [0.36, 0.66, 0.92, 1.14] as const;
const CLONES = 2 ** SPLITS.length - 1;
/** Then there are too many of them, and they go off one after the other. */
const [SWELLS, FIRST, LAST] = [1.3, 1.5, 1.84];
/** What is left of them runs to the die, which swallows it, and grows each time. */
const [GULP, GIANT] = [0.3, 2.9];
/** Once it has eaten them all, it leaps, and the table finds out how much it weighs. */
const [CROUCHES, LEAPS, LANDS] = [2.3, 2.54, 3.06];
const [MELTS, GONE] = [3.45, 3.97];
const HOP = 0.34;

/** Where they settle, in the order in which they come: five close to the die, ten around them, and room for all. */
const PLACES = [0, 2, 4, 1, 3, 5, 10, 7, 12, 6, 11, 8, 13, 9, 14].map((place) => (place < 5
  ? { angle: 0.55 + (place / 5) * TAU, reach: 2.3, rank: place } : { angle: 0.24 + ((place - 5) / 10) * TAU, reach: 4, rank: 5 + (((place - 5) * 7) % 10) }));

/** Where some of it ends up on the screen, in shares of its halves, and how large: never over the number. */
const SPLATS = [[-0.7, 0.5, 5.4], [0.68, 0.66, 4], [0.84, -0.3, 6], [-0.56, -0.72, 4.3], [-0.95, -0.12, 3.2]] as const;
/** Above everything else, on the way to whoever is looking. */
const NEAR = 8;

/** Which one each of them comes from, when, and where it goes. */
const familyOf = () => PLACES.map(({ angle, reach, rank: turnToBurst }, index) => {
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
    // The closest ones first: the die needs their place.
    bursts: FIRST + ((LAST - FIRST) * turnToBurst) / CLONES,
  };
});

/** The die splits, and so do its copies, until they burst. It eats all of that jelly, becomes enormous, and falls. */
export const jelly: Triumph = (theatre) => {
  const {
    x, y, body, gem: { ramp },
  } = theatre;
  theatre.lasts(4);
  theatre.strike({ at: LANDS, shake: 0.26 }, ...SPLITS.map((at) => ({ at: at + HOP, shake: 0.03 })), { at: FIRST, shake: 0.09 }, { at: LAST, shake: 0.09 });
  const clones = familyOf();
  /** It draws itself up before each split, then takes it like the jelly that it is. */
  const jolt = (seconds: number, at: number) => {
    const age = seconds - at;
    return age < 0 ? 0.24 * ease((age + 0.16) / 0.16) : 0.3 * Math.exp(-6.5 * age) * Math.cos(age * 27);
  };
  /** How large it gets: as much as the view lets it. */
  const giantFor = ({ width, height }: Span) => Math.max(1.5, Math.min(GIANT, (width / 2 - 0.3) / 1.2, (height / 2 - Math.abs(y) - 0.2) / 1.1));
  /** The part of its meal that it has had. A mouthful makes it swell a little too much, each time. */
  const eaten = (seconds: number) => clones.reduce((sum, { bursts }) => sum + pop((seconds - bursts - GULP) / 0.2), 0) / CLONES;
  const sizeAt = (seconds: number, span: Span) => 1 + (giantFor(span) - 1) * eaten(seconds) * (1 - easeOut((seconds - LANDS) / 0.2));
  const leapAt = (seconds: number) => {
    const flown = clamp01((seconds - LEAPS) / (LANDS - LEAPS));
    return 4 * flown * (1 - flown);
  };
  theatre.lead((seconds, span) => {
    const size = sizeAt(seconds, span);
    const next = SPLITS.reduce((sum, at) => sum + jolt(seconds, at), 0);
    const gulps = clones.reduce((sum, { bursts }, index) => {
      const age = seconds - bursts - GULP;
      return age > 0 ? sum + 0.09 * Math.exp(-5 * age) * Math.cos(age * 23) * (index % 2 ? 1 : -1) : sum;
    }, 0);
    const [leap, crouch] = [leapAt(seconds), envelope(seconds, [CROUCHES, LEAPS - 0.03, LEAPS, LEAPS + 0.08])];
    const fallen = seconds - LANDS;
    const flat = fallen > 0 ? 0.5 * Math.exp(-6 * fallen) * Math.cos(fallen * 25) : 0.26 * crouch - 0.12 * leap;
    const quiver = next + gulps + 0.035 * envelope(seconds, [LAST + GULP, CROUCHES, LEAPS, LEAPS + 0.05]) * Math.sin(seconds * 46);
    return {
      lift: 0.8 * (size - 1) + 5.5 * leap, turn: TAU * easeOut((seconds - LEAPS) / (LANDS - LEAPS)), size: size * (1 + 0.1 * leap), squash: { x: Math.exp(quiver + flat), y: Math.exp(flat - quiver * 0.8), z: Math.exp(-1.2 * flat) },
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

  // The light that goes through it, all over the table: the larger the jelly, the wider its net.
  const net = paintNet(ramp[3]);
  [0.24, -0.17].forEach((turning, layer) => theatre.sheet({
    map: net, additive: true, order: 1, z: 0.012 + layer * 0.001,
  }, (seconds, span) => {
    const lit = eaten(seconds) * (1 - ease((seconds - LANDS - 0.15) / 0.7));
    return lit > 0 ? {
      turn: layer * 2 + seconds * turning * 3, width: (4.2 + 2.5 * sizeAt(seconds, span) + 3 * leapAt(seconds)) * (1 + 0.03 * Math.sin(seconds * 13 + layer * 2)), opacity: Math.min(1, lit) * (0.75 - layer * 0.15) * (1 - 0.35 * leapAt(seconds)),
    } : null;
  }));
  theatre.sheet({ map: paintSpot('22 14 16', 0.55), order: 2, z: 0.022 }, (seconds, span) => {
    const [size, leap] = [sizeAt(seconds, span), leapAt(seconds)];
    return size > 1.15 && seconds < LANDS ? {
      x: 0.2 + leap * 0.9, y: -0.24 - leap * 1.1, width: size * (2.75 - 0.5 * leap), opacity: 0.72 * (1 - 0.45 * leap) * clamp01((size - 1.15) * 3),
    } : null;
  });

  // Round lumps: they run to the die, which swallows them. Then it gives them all back at once.
  const lumps = 44;
  const dome = new SphereGeometry(1, 20, 12, 0, TAU, 0, TAU * 0.3).rotateX(Math.PI / 2).translate(0, 0, -0.3);
  addSolids(theatre, lumps, { geometry: dome, matter: jellyOf(theatre, ramp), order: 4 }, (lump) => {
    const owner = clones[lump % CLONES];
    const [angle, share] = [lump * 2.39996 + 0.3, Math.sqrt((lump + 0.5) / lumps)];
    const [size, aside, far, up] = [between(0.5, 0.86), between(-0.6, 0.6), 1.5 + 4.6 * share * between(0.86, 1.1), between(4, 9)];
    return (piece, seconds, span) => {
      const age = seconds - owner.bursts - 0.03;
      if (age <= 0 || seconds > GONE) return false;
      piece.rotation.set(0, 0, angle);
      if (seconds < LANDS) {
        const flown = age / GULP;
        if (flown >= 1) return false;
        const { left, up: high } = placeOf(lump % CLONES, owner.bursts, span);
        const [way, own] = [ease(flown), size * easeOut(age / 0.12) * (1 - flown ** 6)];
        const bow = aside * Math.sin(flown * Math.PI);
        piece.position.set(left + (x - left) * way + bow, y + (high - y) * (1 - way) - bow, 0.2 + sizeAt(seconds, span) * way + 1.2 * Math.sin(flown * Math.PI));
        piece.scale.set(own, own, own * 1.2);
        return true;
      }
      const fallen = seconds - LANDS;
      const { high, landed } = tossed({
        up, from: 0.5, rest: 0, weight: 14, bounce: 0,
      }, fallen);
      const [narrow, melted] = [Math.min(1, (span.width / 2 - 0.4) / 5.6), ease((seconds - MELTS - share * 0.08) / 0.42)];
      const reach = far * narrow * easeOut(fallen / 0.42);
      const { x: wide, y: long, z: tall } = pressed((landed > 0 ? 0.6 * Math.exp(-6 * landed) * Math.cos(landed * 22) : -0.25) + melted);
      const own = size * 1.05 * easeOut(fallen / 0.1) * (1 - melted ** 2 * 0.98);
      piece.position.set(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.92, high);
      piece.scale.set(own * wide, own * long, own * tall * 1.15);
      return true;
    };
  });

  // The table is covered with it, in every direction.
  const wall = { at: LANDS, light: channelsOf(ramp[3]) };
  addShockwave(theatre, {
    ...wall, reach: 30, lasts: 0.7, strength: 0.8,
  });
  const splash = paintSplash(ramp);
  theatre.sheet({ map: splash, order: 2, z: 0.024 }, (seconds) => {
    const age = seconds - LANDS;
    return age > 0 && seconds < GONE ? { turn: 1.1, width: (3 + 9.4 * easeOut(age / 0.3)) * (0.5 + 0.5 * fades(seconds)), opacity: 0.94 * fades(seconds) } : null;
  });
  const drops = 96;
  theatre.swarm(drops, { map: paintDrop(ramp), order: 6, z: 0.4 }, (drop) => {
    const [angle, speed, size, rise] = [around(drop, drops, 3), 5 + 25 * Math.random() ** 1.3, 0.12 + 0.52 * Math.random() ** 2, between(3, 13)];
    return (seconds) => {
      const age = seconds - LANDS;
      const high = rise * age - 15 * age ** 2;
      if (age <= 0 || seconds > GONE) return null;
      const flown = Math.min(age, rise / 15);
      return {
        ...thrown({
          angle, speed, drag: 2.9, weight: 0.6,
        }, flown),
        z: Math.max(0, high),
        width: size * (1 + Math.max(0, high) * 0.14) * fades(seconds),
      };
    };
  });
  // And whoever was looking too closely gets some of it on the glass: it slides down.
  theatre.swarm(SPLATS.length, {
    map: splash, isWide: true, order: 9, z: NEAR,
  }, (index) => {
    const [left, up, size] = SPLATS[index];
    const [turn, late, slides] = [between(0, TAU), 0.1 + index * 0.028 + between(0, 0.03), between(0.7, 2.1)];
    return (seconds, span) => {
      const age = seconds - LANDS - late;
      if (age <= -0.1 || seconds > GONE) return null;
      const share = lowered(NEAR, span);
      const come = clamp01((age + 0.1) / 0.1);
      const [toX, toY] = [left * span.width * 0.5, up * span.height * 0.5 - slides * Math.max(0, age - 0.12) ** 1.5];
      const own = size * Math.min(1, span.width / 15) * (age < 0 ? 0.35 * come : 0.35 + 0.65 * pop(age / 0.14)) * (0.3 + 0.7 * fades(seconds));
      return {
        x: (x + (toX - x) * come) * share, y: (y + (toY - y) * come) * share, turn, width: own * share,
      };
    };
  });
  addGlints(theatre, 12, { color: '#fffbe0', reach: [0.9, 3], from: LAST });
};
