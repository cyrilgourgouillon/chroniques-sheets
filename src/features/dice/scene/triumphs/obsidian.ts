import {
  BufferGeometry, Color, Float32BufferAttribute, Matrix4, Mesh, Quaternion, TetrahedronGeometry, Triangle, Vector3,
} from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import type { Point } from '../ribbons';
import { once, paintTexture } from '../textures';
import { addShockwave } from './decor';
import { paintGlint, paintSpot } from './props';
import { addSolids, matterOf } from './solids';
import {
  around, thrown, type Pose, type Theatre, type Triumph,
} from './theatre';

/** The table turns to black glass, the die breaks it, and nothing falls back before a while. */
const [BREAKS, SINKS] = [0.6, 2.6];
const PIECES = 36;
const [THICK, BEVEL] = [0.17, 0.055];
/** Black glass never breaks flat: each piece is a little hollow, or a little round, and light glides over it. */
const BEND = [0.1, 0.3] as const;

/** What is left of a polygon on the side of `own`, halfway to `other`. */
function cut(polygon: readonly Point[], own: Point, other: Point): Point[] {
  const [towardsX, towardsY] = [other[0] - own[0], other[1] - own[1]];
  const beyond = ([x, y]: Point) => (x - (own[0] + other[0]) / 2) * towardsX + (y - (own[1] + other[1]) / 2) * towardsY;
  return polygon.flatMap((from, index) => {
    const to = polygon[(index + 1) % polygon.length];
    const [start, end] = [beyond(from), beyond(to)];
    const share = start / (start - end);
    const crossing: Point[] = (start < 0) === (end < 0) ? [] : [[from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]];
    return start < 0 ? [from, ...crossing] : crossing;
  });
}

/** The edge of the slab, as it comes out of the ground. */
const createOutline = () => Array.from({ length: 15 }, (_, index): Point => {
  const [angle, reach] = [around(index, 15, 0.7), between(3.9, 5)];
  return [Math.cos(angle) * reach, Math.sin(angle) * reach];
});

/** A slab broken into pieces that fit together, smaller and smaller towards the blow. */
function breakSlab(outline: readonly Point[]): Point[][] {
  const hearts = Array.from({ length: PIECES }, (_, index): Point => {
    const [angle, reach] = [index * 2.39996 + between(-0.35, 0.35), 0.5 + 3.9 * ((index + between(0, 0.8)) / PIECES) ** 0.72];
    return index ? [Math.cos(angle) * reach, Math.sin(angle) * reach] : [0, 0];
  });
  return hearts.map((own) => hearts.reduce((left, other) => (other === own ? left : cut(left, own, other)), [...outline])).filter(({ length }) => length > 2);
}

/** The lines the blow draws through the slab, the nearest first. Those of the outline are not cracks. */
function cracksOf(pieces: readonly Point[][]): Point[][] {
  const cracks = new Map<string, { line: Point[]; away: number; count: number }>();
  pieces.forEach((polygon) => polygon.forEach((from, index) => {
    const to = polygon[(index + 1) % polygon.length];
    const middle = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    const key = middle.map((value) => value.toFixed(2)).join(' ');
    const line = Math.hypot(...from) < Math.hypot(...to) ? [from, to] : [to, from];
    cracks.set(key, { line, away: Math.hypot(...line[0]), count: (cracks.get(key)?.count ?? 0) + 1 });
  }));
  return [...cracks.values()].filter(({ count }) => count > 1).sort((a, b) => a.away - b.away).map(({ line }) => line);
}

/** Lamps that nobody sees, turning over the table: a piece flashes when it throws one of them back. */
const LAMPS = [[0, 0.35, 0.9], [1.9, 0.8, -0.7], [3.5, 0.55, 0.6], [5, 1.1, -0.5]] as const;
const FLASH = 0.955;

/** How strongly a mirror turned this way dazzles, from 0 to 1. */
function dazzle(facing: Vector3, seconds: number) {
  // Seen from straight above, light comes from the other side of where the piece faces.
  const [x, y, z] = [2 * facing.z * facing.x, 2 * facing.z * facing.y, 2 * facing.z ** 2 - 1];
  const nearest = Math.max(...LAMPS.map(([start, slant, pace]) => {
    const angle = start + pace * seconds;
    return (x * Math.cos(angle) * slant + y * Math.sin(angle) * slant + z) / Math.hypot(slant, 1);
  }));
  return clamp01((nearest - FLASH) / (1 - FLASH));
}

/** Wider and fainter away from where it comes from, on the left. */
const beamOnce = once(() => paintTexture(256, (context) => {
  const light = context.createLinearGradient(-128, 0, 128, 0);
  [[0, 0], [0.12, 0.1], [0.4, 0.07], [1, 0]].forEach(([place, strength]) => light.addColorStop(place, `rgb(255 255 255 / ${strength})`));
  context.fillStyle = light;
  // One in the other, so that its sides are soft.
  for (let layer = 1; layer <= 12; layer += 1) {
    const share = layer / 12;
    context.beginPath();
    [[-128, -5], [128, -31], [128, 31], [-128, 5]].forEach(([x, y]) => context.lineTo(x, y * share));
    context.fill();
  }
}, 64));

/** The light under the slab finds its way out between the pieces, and sweeps the table as they turn. */
function addBeams({ swarm }: Theatre) {
  const count = 13;
  swarm(count, {
    map: beamOnce(), colors: [0xb18cff, 0x7f9dff, 0xe39cf0, 0x9a78ff], additive: true, order: 0, z: 0.006,
  }, (index) => {
    const [angle, long, wide, pace] = [around(index, count), between(7, 10.5), between(1.3, 2.7), between(0.16, 0.5) * (index % 3 ? 1 : -1)];
    const [beat, start] = [between(1.6, 3.6), between(0, TAU)];
    return (seconds) => {
      const age = seconds - BREAKS;
      if (age <= 0 || age > 2.5) return null;
      const [turn, width] = [angle + pace * age, long * (0.5 + 0.5 * easeOut(age / 0.45))];
      return {
        x: Math.cos(turn) * (0.8 + width / 2), y: Math.sin(turn) * (0.8 + width / 2), turn, width, height: wide * (0.68 + 0.32 * Math.sin(beat * age + start)),
      };
    };
  }, (seconds) => envelope(seconds, [BREAKS, BREAKS + 0.2, 2.1, 3.1]));
}

/** The mirror breaks, and its pieces rise: each of them shows another side of the room. */
export const obsidian: Triumph = (theatre) => {
  theatre.lead((seconds) => {
    const progress = clamp01(seconds / BREAKS);
    return { lift: 4 * progress * (1 - progress) * 2.6, turn: TAU * easeOut(seconds / 0.9) };
  });
  theatre.strike({ at: BREAKS, shake: 0.2 });
  // The blow goes through the slab, then through the air.
  addShockwave(theatre, {
    at: BREAKS, light: '176 120 255', reach: 32, lasts: 0.6,
  });
  addShockwave(theatre, {
    at: BREAKS + 0.13, light: '120 80 230', reach: 24, lasts: 0.85, strength: 0.7,
  });

  const points: number[] = [];
  const colors: number[] = [];
  const facings: number[] = [];
  const [edge, side, ...faces] = [0xf0e6ff, 0x8a66d8, 0x75639c, 0x5f74a8, 0x8a5f98, 0x75639c, 0x8f7c86].map((hex) => new Color(hex).toArray());
  const outline = createOutline();
  const pieces = breakSlab(outline);
  const shards = pieces.map((polygon, piece) => {
    const [x, y] = [0, 1].map((axis) => polygon.reduce((sum, point) => sum + point[axis], 0) / polygon.length);
    const start = points.length;
    const away = Math.hypot(x, y);
    // Seen from its own middle, so that it turns around it.
    const own = polygon.map(([left, top]): Point => [left - x, top - y]);
    const inner = own.map(([left, top]): Point => {
      const share = Math.max(0.2, 1 - BEVEL / Math.hypot(left, top));
      return [left * share, top * share];
    });
    const bend = between(...BEND) * (Math.random() > 0.5 ? 1 : -1);
    const [leanX, leanY] = [between(-0.13, 0.13), between(-0.13, 0.13)];
    const bent = ([left, top]: Point) => {
      const reach = Math.hypot(left, top, 0.0001);
      return new Vector3((left / reach) * bend + leanX, (top / reach) * bend + leanY, 1).normalize();
    };
    const add = (color: number[], corners: [number, number, number][], facing?: Vector3[]) => {
      const flat = facing ? null : new Triangle(...corners.slice(0, 3).map((corner) => new Vector3(...corner)) as [Vector3, Vector3, Vector3]).getNormal(new Vector3());
      corners.forEach((corner, index) => {
        points.push(...corner);
        colors.push(...color);
        facings.push(...(flat ?? facing![index]).toArray());
      });
    };
    own.forEach((from, index) => {
      const next = (index + 1) % own.length;
      const [to, up, upNext] = [own[next], inner[index], inner[next]];
      const [low, high] = [THICK / 2 - BEVEL, THICK / 2];
      add(faces[piece % faces.length], [[0, 0, high], [...up, high], [...upNext, high]], [bent([0, 0]), bent(up), bent(upNext)]);
      add(edge, [[...up, high], [...from, low], [...to, low], [...up, high], [...to, low], [...upNext, high]]);
      add(side, [[...from, low], [...from, -high], [...to, -high], [...from, low], [...to, -high], [...to, low]]);
    });
    return {
      x,
      y,
      away,
      // Where it flashes: on its rim, never in the middle.
      rim: new Vector3(...inner[piece % inner.length], THICK / 2),
      from: start / 3,
      to: points.length / 3,
      // The one under the die stays there.
      high: away < 0.6 ? 0 : between(0.7, 1.5) * (3.3 - away * 0.42),
      axis: new Vector3(between(-1, 1), between(-1, 1), between(-0.4, 0.4)).normalize(),
      tilt: away < 0.6 ? 0 : between(0.35, 1) * (Math.random() > 0.5 ? 1 : -1),
      spin: away < 0.6 ? 0 : between(-0.5, 0.5),
    };
  });
  const slab = new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(points, 3))
    .setAttribute('normal', new Float32BufferAttribute(facings, 3))
    .setAttribute('color', new Float32BufferAttribute(colors, 3));
  const [placed, faced] = [slab.getAttribute('position'), slab.getAttribute('normal')];
  const glass = matterOf(theatre, {
    vertexColors: true, metalness: 1, roughness: 0.07, envMapIntensity: 2,
  });
  const mirror = new Mesh(slab, glass);
  mirror.frustumCulled = false;

  // Whole until the blow: nothing says yet where it will give way.
  const fan = outline.flatMap((from, index) => [[0, 0] as Point, from, outline[(index + 1) % outline.length]]);
  const whole = new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(fan.flatMap(([x, y]) => [x, y, 0]), 3))
    .setAttribute('normal', new Float32BufferAttribute(fan.flatMap(([x, y]) => new Vector3(x * 0.07, y * 0.07, 1).normalize().toArray()), 3))
    .setAttribute('color', new Float32BufferAttribute(fan.flatMap(() => faces[0]), 3));
  const intact = new Mesh(whole, glass);
  theatre.put(intact, { order: 1, z: 0.02 + THICK + 0.004 }, [whole], (seconds) => {
    intact.visible = seconds < BREAKS;
    intact.scale.setScalar(easeOut((seconds - 0.05) / 0.45) || 0.0001);
  });

  theatre.sheet({
    map: paintSpot('150 84 255', 0.3), additive: true, order: 0, z: 0.003,
  }, (seconds) => ({
    width: 10.5, opacity: 0.85 * envelope(seconds, [BREAKS, BREAKS + 0.12, 1.5, 3.1]),
  }));
  // Light runs along the cracks before they open.
  theatre.strokes(cracksOf(pieces), {
    width: 0.09, color: 0xd9c2ff, additive: true, order: 3, z: 0.03 + THICK,
  }, (seconds) => ({ drawn: (seconds - BREAKS + 0.05) / 0.13, opacity: envelope(seconds, [BREAKS - 0.05, BREAKS, BREAKS + 0.12, BREAKS + 0.42]) }));
  addBeams(theatre);

  const flashes: (Pose | null)[] = shards.map(() => null);
  const [matrix, place, size, corner, turn] = [new Matrix4(), new Vector3(), new Vector3(), new Vector3(), new Quaternion()];
  theatre.put(mirror, { order: 1, z: 0.02 }, [slab, glass], (seconds) => {
    const grown = easeOut((seconds - 0.05) / 0.45);
    mirror.visible = seconds >= BREAKS && seconds < 3.36;
    shards.forEach(({
      x, y, away, from, to, high, axis, tilt, spin, rim,
    }, piece) => {
      const age = Math.max(0, seconds - BREAKS - away * 0.045);
      const risen = 1 - Math.exp(-3.4 * age);
      const sunk = clamp01((seconds - SINKS - (4.5 - away) * 0.03) / 0.5);
      const drift = 1 + 0.2 * risen;
      place.set(x * drift * grown, y * drift * grown, THICK / 2 + high * risen * (1 - sunk ** 2) + Math.sin(seconds * 2 + away * 3) * 0.05 * risen);
      turn.setFromAxisAngle(axis, tilt * risen + spin * age);
      matrix.compose(place, turn, size.setScalar(grown * (1 - sunk ** 3) || 0.0001));
      for (let index = from; index < to; index += 1) {
        corner.fromArray(points, index * 3).applyMatrix4(matrix);
        placed.setXYZ(index, corner.x, corner.y, corner.z);
        corner.fromArray(facings, index * 3).applyQuaternion(turn);
        faced.setXYZ(index, corner.x, corner.y, corner.z);
      }
      const light = age > 0 ? dazzle(corner.set(0, 0, 1).applyQuaternion(turn), seconds) * (1 - sunk) : 0;
      if (light) corner.copy(rim).applyMatrix4(matrix);
      flashes[piece] = light ? {
        x: corner.x, y: corner.y, z: corner.z + 0.1, turn: 0.3 + age * 0.4, width: 1.5 * light ** 0.6,
      } : null;
    });
    placed.needsUpdate = true;
    faced.needsUpdate = true;
    glass.envMapRotation.set(0.5 * Math.sin(seconds * 0.9), 0.5 * Math.cos(seconds * 1.1), seconds * 0.7);
  });

  // Each flash comes from a piece that has just turned to the light.
  const star = paintGlint('#efe4ff');
  theatre.swarm(shards.length, {
    map: star, additive: true, order: 5, z: 0.02,
  }, (index) => () => flashes[index]);

  const dust = Array.from({ length: 80 }, (_, index) => ({
    angle: around(index, 80), speed: between(3, 17), up: between(4, 14), own: between(0.05, 0.18), spin: between(4, 14), over: between(-9, 9),
  }));
  const highOf = (up: number, age: number) => 0.3 + up * age - 9 * age ** 2;
  addSolids(theatre, dust.length, {
    geometry: new TetrahedronGeometry(1),
    matter: matterOf(theatre, {
      metalness: 1, roughness: 0.1, envMapIntensity: 1.9, flatShading: true,
    }),
    colors: [0x6a5a8c, 0xb79cf0, 0x40345c],
  }, (index) => {
    const {
      angle, speed, up, own, spin, over,
    } = dust[index];
    return (piece, seconds) => {
      const age = seconds - BREAKS;
      const high = highOf(up, age);
      if (age <= 0 || high < 0) return false;
      const { x, y } = thrown({ angle, speed }, age);
      piece.position.set(x, y, high);
      piece.rotation.set(spin * age, over * age, index);
      piece.scale.set(own, own * 1.9, own * 0.6);
      return true;
    };
  });
  // The dust of glass twinkles as it tumbles.
  theatre.swarm(dust.length, { map: star, additive: true, order: 5 }, (index) => {
    const {
      angle, speed, up, own, spin,
    } = dust[index];
    return (seconds) => {
      const age = seconds - BREAKS;
      const high = highOf(up, age);
      const light = Math.sin(spin * age * 1.6 + index) ** 8;
      if (age <= 0 || high < 0 || light < 0.1) return null;
      return {
        ...thrown({ angle, speed }, age), z: high, turn: index, width: own * 5.5 * light,
      };
    };
  });
};
