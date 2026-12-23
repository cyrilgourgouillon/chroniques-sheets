import {
  Mesh, MeshBasicMaterial, NearestFilter, type BufferGeometry, type Material, type MeshStandardMaterial,
} from 'three';
import {
  between, clamp01, easeOut, TAU,
} from '../criticalEffect';
import { once, paintTexture } from '../textures';
import { skinOf } from '../triumphs/pieces';
import { around, type Triumph } from '../triumphs/theatre';
import { tossed } from './mishaps';

/** Somebody has lit it. It blinks, swells, and there is only a hole left. Everything here moves by squares, and a few times a second. */
const FRAMES_A_SECOND = 12;
const inFrames = (seconds: number) => Math.floor(seconds * FRAMES_A_SECOND + 1e-6) / FRAMES_A_SECOND;
const SQUARE = 0.24;
const onGrid = (place: number) => Math.round(place / SQUARE) * SQUARE;
/** When it is lit, and when it goes off. */
const [LIT, BLOWS] = [0.25, 1.5];
/** The three blinks. No more than that in a second: it is easier on the eyes. */
const BLINKS = [[0.33, 0.5], [0.75, 0.92], [1.17, BLOWS]] as const;

const sharp = <T extends ReturnType<typeof paintTexture>>(texture: T) => Object.assign(texture, { magFilter: NearestFilter, minFilter: NearestFilter, generateMipmaps: false });

const PUFF = ['....xxx...', '..xxxxxx..', '.xxxxxxxx.', '.xxxxxxxxx', 'xxxxxxxxxx', 'xxxxxxxxxs', '.xxxxxxxss', '.sxxxxxss.', '..sss.ss..'];
/** A cloud that nothing rounds off, then what is left of it: more and more holes. */
const puffsOnce = once(() => [0, 0.16, 0.42, 0.72].map((lost) => sharp(paintTexture(10, (context) => {
  PUFF.forEach((row, y) => [...row].forEach((mark, x) => {
    if (mark === '.' || Math.random() < lost) return;
    context.fillStyle = mark === 's' ? '#d3d3dc' : '#ffffff';
    context.fillRect(x - 5, y - 5, 1, 1);
  }));
}))));
const LIGHT = ['....xxxx....', '..xxxxxxxx..', '.xxxxxxxxxx.', '.xxxxxxxxxx.', 'xxxxxxxxxxxx', 'xxxxxxxxxxxx'];
const lightOnce = once(() => sharp(paintTexture(12, (context) => {
  [...LIGHT, ...[...LIGHT].reverse()].forEach((row, y) => [...row].forEach((mark, x) => {
    if (mark === '.') return;
    context.fillStyle = Math.hypot(x - 5.5, y - 5.5) > 4.6 ? '#ffe27a' : '#ffffff';
    context.fillRect(x - 6, y - 6, 1, 1);
  }));
})));

const PICKED = 9;
/** The colours of the die, taken here and there from what is painted on it. All at once: the graphics card gives them back slowly. */
function pickColours(matter: Material): number[] {
  const painting = (matter as MeshStandardMaterial).map?.image as HTMLCanvasElement | undefined;
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width: PICKED, height: PICKED });
  const context = painting && canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return [0xffffff, 0xff5c8a, 0xffe14d];
  context.imageSmoothingEnabled = false;
  context.drawImage(painting, 0, 0, PICKED, PICKED);
  const { data } = context.getImageData(0, 0, PICKED, PICKED);
  const found = Array.from({ length: PICKED ** 2 }, (_, index) => data.subarray(index * 4, index * 4 + 3))
    // The black of the lines says nothing.
    .filter((tone) => Math.max(...tone) > 90)
    .map(([red, green, blue]) => red * 65536 + green * 256 + blue);
  return found.length ? found : [0xffffff];
}
const picked = new WeakMap<Material, number[]>();
/** The same die is thrown again and again: once is enough, and it is done before the first throw. */
function coloursOf(matter: Material) {
  const colours = picked.get(matter) ?? pickColours(matter);
  picked.set(matter, colours);
  return colours;
}

const HOLE = 26;
/** What it leaves in the ground: steps, darker and darker, and earth thrown over the edge. */
const holeOnce = once(() => sharp(paintTexture(HOLE, (context) => {
  for (let y = 0; y < HOLE; y += 1) {
    for (let x = 0; x < HOLE; x += 1) {
      const [left, up] = [x - HOLE / 2 + 0.5, y - HOLE / 2 + 0.5];
      const angle = Math.atan2(up, left);
      const away = Math.hypot(left, up) + Math.sin(angle * 5 + 1) * 0.7 + Math.sin(angle * 3) * 0.6 + between(-0.45, 0.45);
      const tone = [[4.2, '#08060c'], [6, '#17121b'], [7.6, '#2b2129'], [8.8, '#4a3a38'], [9.7, '#6b5548']].find(([reach]) => away < Number(reach))?.[1];
      const thrown = away < 12.6 && Math.random() < 0.2 ? ['#5a473e', '#7d6554'][x % 2] : undefined;
      context.fillStyle = String(tone ?? thrown ?? 'transparent');
      context.fillRect(x - HOLE / 2, y - HOLE / 2, 1, 1);
    }
  }
})));

export const blownUp: Triumph = (theatre) => {
  const { body } = theatre;
  theatre.lasts(2.9);
  const die = skinOf(body);
  if (!die) return;
  theatre.lead((seconds) => {
    const time = inFrames(seconds);
    // It jumps when it is lit, as they do.
    const jump = clamp01((time - LIT) / 0.25);
    const swollen = clamp01((time - BLOWS + 0.2) / 0.2);
    return {
      lift: 4 * jump * (1 - jump) * 0.55, turn: 0, size: 1 + 0.24 * swollen, isGone: seconds >= BLOWS,
    };
  });
  theatre.strike({ at: BLOWS, shake: 0.17 });

  // White all over: the same shape, a little larger, over the die.
  const white = new MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.78, toneMapped: false, depthWrite: false,
  });
  const shell = new Mesh<BufferGeometry>(die.geometry, [white, white]);
  theatre.put(shell, { order: 5 }, [white], (seconds) => {
    const time = inFrames(seconds);
    shell.visible = seconds < BLOWS && BLINKS.some(([from, to]) => time >= from && time < to);
    shell.position.copy(body.position);
    shell.quaternion.copy(body.quaternion).multiply(die.quaternion);
    shell.scale.setScalar(body.scale.x * 1.015);
  });
  // The wick: a square of fire, and a little smoke.
  theatre.swarm(10, { colors: [0xffffff, 0xffe14d, 0xff9a3c, 0xd8d8d8, 0xb0b0b0], order: 6, z: 2 }, (index) => {
    const [side, start] = [between(-0.45, 0.45), LIT + (index / 10) * (BLOWS - LIT - 0.15)];
    return (seconds) => {
      const age = inFrames(seconds) - inFrames(start);
      return age >= 0 && age < 0.45 ? { x: onGrid(side + side * age * 3), y: onGrid(0.45 + age * 3.4), width: SQUARE * (age > 0.25 ? 0.5 : 1) } : null;
    };
  });

  theatre.sheet({ map: holeOnce(), order: 1, z: 0.012 }, (seconds) => (seconds >= BLOWS ? { width: HOLE * SQUARE } : null));
  // One picture of light, no more.
  theatre.sheet({ map: lightOnce(), order: 7, z: 2.3 }, (seconds) => (seconds >= BLOWS && seconds < BLOWS + 0.09 ? { width: 4.4 } : null));
  // The cloud, puff after puff, in four pictures.
  const puffs = Array.from({ length: 34 }, (_, index) => ({
    angle: index * 2.39996, away: 0.3 + 2.7 * Math.sqrt(index / 34), size: between(1.3, 2.4), late: (index % 5) * 0.05, lasts: between(0.6, 1.05),
  }));
  puffsOnce().forEach((map, picture) => theatre.swarm(puffs.length, {
    map, colors: [0xffffff, 0xe9e9ee, 0xd2d2da, 0xf8f4ec, 0xbcbcc8], order: 6, z: 2.1 + picture * 0.01,
  }, (index) => {
    const {
      angle, away, size, late, lasts,
    } = puffs[index];
    return (seconds) => {
      const age = (inFrames(seconds) - inFrames(BLOWS + late)) / lasts;
      if (age < 0 || age >= 1 || seconds < BLOWS || Math.floor(age * 4) !== picture) return null;
      const reach = away * (0.35 + 0.65 * easeOut(age * 1.6));
      return { x: onGrid(Math.cos(angle) * reach), y: onGrid(Math.sin(angle) * reach + age * 0.9), width: size * (1 - picture * 0.13) };
    };
  }));
  // Bits of the ground, and of the die: squares, whatever it was before.
  const debris = (count: number, colors: number[], fast: number, order: number) => theatre.swarm(count, { colors, order, z: 0.3 }, (index) => {
    const [angle, speed, up, size] = [around(index, count), between(1.6, fast), between(3, 9), SQUARE * (index % 3 ? 1 : 1.5)];
    return (seconds) => {
      const age = inFrames(seconds) - inFrames(BLOWS);
      if (age < 0 || seconds < BLOWS) return null;
      const { high, landed } = tossed({ up, rest: 0.02 }, age);
      const reach = 0.6 + speed * (age - landed) * 0.62;
      return {
        x: onGrid(Math.cos(angle) * reach), y: onGrid(Math.sin(angle) * reach + high * 0.12), z: high, width: size,
      };
    };
  });
  debris(34, [0x6b5548, 0x4a3a38, 0x8f7462, 0x2b2129], 7.5, 3);
  debris(64, coloursOf(die.material[0]), 6.4, 4);
};
