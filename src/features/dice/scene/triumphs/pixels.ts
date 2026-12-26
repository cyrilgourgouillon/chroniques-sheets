import { Mesh, MeshBasicMaterial } from 'three';
import { drawBush } from '@/features/appearance/pixels/bush';
import { drawDog } from '@/features/appearance/pixels/dog';
import {
  between, clamp01, easeOut, TAU,
} from '../criticalEffect';
import { PIXEL_EMBLEM } from '../emblems';
import { once, paintTexture } from '../textures';
import { createRainbow, drawCoin, paintPictures } from './arcade';
import { addCleared, FRAMES_A_SECOND, SQUARE } from './pixelSky';
import { ease } from './sky';
import type { Span, Theatre, Triumph } from './theatre';

const ARCADE = [0xffffff, 0xffe14d, 0xff5c8a, 0x4dd6ff, 0x7dff6a];
const onGrid = (place: number) => Math.round(place / SQUARE) * SQUARE;
const inFrames = (seconds: number) => Math.floor(seconds * FRAMES_A_SECOND) / FRAMES_A_SECOND;

const paintHeart = () => paintTexture(64, (context) => {
  // Larger the first time, for its outline.
  const paint = (color: string, grow: number) => {
    context.fillStyle = color;
    PIXEL_EMBLEM.forEach((row, y) => [...row].forEach((mark, x) => {
      if (mark === 'x') context.fillRect((x - 4) * 7 + 3 - grow, (y - 3) * 7 - grow, 7 + grow * 2, 7 + grow * 2);
    }));
  };
  paint('#2a1230', 5);
  paint('#ff3d6e', 0);
  context.fillStyle = '#ffffff';
  context.fillRect(-18, -14, 7, 7);
});

/** What is drawn finer than the squares: three dots for each. */
const DOT = SQUARE / 3;
const [DOG, BUSH] = [drawDog(), drawBush()];
const POSES = Object.values(DOG).flat();
const [dogOnce, bushOnce, coinOnce] = [once(() => paintPictures(POSES)), once(() => paintPictures([BUSH])), once(() => paintPictures([drawCoin()]))];
/** The ground, below the die. */
const GROUND = -1.92;
const ARCH = 4.56;
/** When the arch is built, touches the ground on the other side, then goes the way it came. */
const [RISES, LANDS, LEAVES, GONE] = [0.25, 1, 2.9, 3.6];
/** The dog comes out of the bush, sits, is pleased, and goes home. */
const [OUT, SITS, BLINKS, PLEASED, HOME, HIDDEN] = [1.17, 1.75, 2.17, 2.34, 3.25, 3.75];
const [DEN, SEAT] = [ARCH - 0.56, 2.08];

/** A rainbow from bush to bush, and who lives in the last one. */
function addNeighbour({ put, sheet, x }: Theatre) {
  // Away from the middle, where the result is, unless the edge is too near.
  const outwards = x < 0 ? -1 : 1;
  const sideOn = (span: Span) => (span.width / 2 - Math.abs(x) > DEN + 1.1 ? outwards : -outwards);
  const { geometry, squares } = createRainbow(SQUARE, ARCH);
  const material = new MeshBasicMaterial({
    vertexColors: true, toneMapped: false, transparent: true, depthWrite: false,
  });
  const rainbow = put(new Mesh(geometry, material), { order: 1 }, [geometry, material], (seconds, span) => {
    const [built, gone] = [[RISES, LANDS], [LEAVES, GONE]].map(([from, to]) => Math.round(squares * clamp01((inFrames(seconds) - from) / (to - from))));
    geometry.setDrawRange(gone * 6, (built - gone) * 6);
    rainbow.visible = built > gone;
    rainbow.scale.x = sideOn(span);
  });
  rainbow.position.y += GROUND + SQUARE;

  const dog = dogOnce();
  const show = (pose: (typeof POSES)[number]) => { dog.offset.x = POSES.indexOf(pose) / POSES.length; };
  const [{ width, height }] = POSES;
  sheet({ map: dog, order: 5 }, (seconds, span) => {
    const time = inFrames(seconds);
    if (time < OUT || time >= HIDDEN) return null;
    const frame = Math.floor(time * FRAMES_A_SECOND);
    const beat = Math.floor(frame / 2) % 2;
    const isGoing = time >= HOME;
    const side = sideOn(span);
    const way = isGoing ? (time - HOME) / (HIDDEN - HOME) : 1 - clamp01((time - OUT) / (SITS - OUT));
    if (way > 0) show(DOG.trotting[beat]);
    else if (time >= PLEASED) show(DOG.pleased[frame % 2]);
    else show((time >= BLINKS && time < BLINKS + 0.16 ? DOG.blinking : DOG.sitting)[beat]);
    return {
      x: side * Math.round((SEAT + way * (DEN - SEAT)) / DOT) * DOT, y: GROUND + (height / 2) * DOT, width: side * (isGoing ? -1 : 1) * width * DOT, height: height * DOT,
    };
  });
  const bushes = [{ at: 0.1, place: -1 }, { at: 0.75, place: 1 }];
  bushes.forEach(({ at, place }) => sheet({ map: bushOnce(), order: 6 }, (seconds, span) => {
    const time = inFrames(seconds);
    if (time < at || time > 3.92) return null;
    // It grows in three pictures, and leaves in as many.
    const size = Math.min(1, Math.ceil((time - at) * FRAMES_A_SECOND + 0.5) / 3, Math.ceil((3.95 - time) * FRAMES_A_SECOND) / 3);
    const isShaken = place > 0 && ((time > LANDS && time < OUT + 0.2) || (time > HIDDEN - 0.2 && time < HIDDEN + 0.05));
    const tall = BUSH.height * DOT * size;
    return {
      x: sideOn(span) * place * DEN + (isShaken ? DOT * (Math.floor(time * FRAMES_A_SECOND) % 2 ? 1 : -1) : 0), y: GROUND - DOT + tall / 2, width: BUSH.width * DOT, height: tall,
    };
  }));
  return {
    heartOf: (seconds: number, span: Span) => {
      const age = inFrames(seconds) - PLEASED;
      return age < 0 || age > 0.7 ? null : { x: sideOn(span) * (SEAT - DOT), y: GROUND + 1.9 + Math.floor(age * 6) * DOT, width: 0.5 };
    },
  };
}

/** Coins that jump out of the die, as from a block one hits with the head. */
function addCoins({ swarm }: Theatre) {
  const count = 9;
  swarm(count, { map: coinOnce(), order: 4, z: 1.7 }, (index) => {
    const start = 0.12 + index * 0.085;
    const drift = (((index * 5) % count) - (count - 1) / 2) * 0.62;
    return (seconds) => {
      const age = inFrames(seconds) - start;
      if (age < 0 || age > 0.85) return null;
      const face = [1, 0.7, 0.2, 0.7][Math.floor(age * FRAMES_A_SECOND) % 4];
      return {
        x: onGrid(drift * age * 1.6), y: 0.9 + 7.4 * age - 7.2 * age ** 2, width: 0.8 * face, height: 0.8,
      };
    };
  });
}

/** One after the other over the arch, each of its own colour. */
function addFireworks({ swarm }: Theatre) {
  const inBurst = 20;
  const bursts = [[-3.1, 3.3], [3.3, 3.9], [0.2, 4.6], [-4.3, 1.2], [4.4, 1.9], [-2.2, 4.8], [2.4, 2.6]];
  swarm(bursts.length * inBurst, { colors: bursts.flatMap((_, burst) => Array.from({ length: inBurst }, (__, index) => (index % 2 ? 0xffffff : ARCADE[(burst % 4) + 1]))), order: 3 }, (index) => {
    const burst = Math.floor(index / inBurst);
    const [middleX, middleY] = bursts[burst];
    const angle = ((index % inBurst) / inBurst) * TAU;
    const speed = index % 2 ? 1.05 : 1.9;
    return (seconds) => {
      const age = (inFrames(seconds) - 0.9 - burst * 0.26) / 0.8;
      if (age < 0 || age >= 1) return null;
      const reach = speed * easeOut(age);
      return { x: onGrid(middleX + Math.cos(angle) * reach), y: onGrid(middleY + Math.sin(angle) * reach - 0.5 * age ** 2), width: SQUARE * (age > 0.6 ? 0.5 : 1) };
    };
  });
}

/** A game from another age: big squares, few pictures, and one more life. */
export const pixels: Triumph = (theatre) => {
  const { swarm, y: dieY } = theatre;
  theatre.lasts(4);
  addCleared(theatre, (seconds) => ({ front: ease((seconds - 0.05) / 0.6), shown: Math.ceil((1 - ease((seconds - 3.2) / 0.5)) * 4) / 4 }));
  // Four waves, one colour after the other.
  const [waves, inWave] = [4, 24];
  swarm(waves * inWave, { colors: Array.from({ length: waves * inWave }, (_, index) => ARCADE[Math.floor(index / inWave) + 1]), order: 2 }, (index) => {
    const wave = Math.floor(index / inWave);
    const angle = ((index % inWave) / inWave) * TAU + (wave % 2) * (TAU / inWave / 2);
    return (seconds) => {
      const age = inFrames(seconds) - wave * 0.17;
      if (age < 0 || age > 1.1) return null;
      const reach = 1.3 + age * 6.4;
      return { x: onGrid(Math.cos(angle) * reach), y: onGrid(Math.sin(angle) * reach), width: SQUARE * (age > 0.8 ? 1 : 2) };
    };
  });
  // What an explosion was made of: squares that shrink by a size at a time.
  swarm(64, { colors: ARCADE, order: 3 }, () => {
    const [angle, speed, life] = [between(0, TAU), between(3, 13), between(0.7, 1.9)];
    return (seconds) => {
      const age = inFrames(seconds);
      if (age > life) return null;
      const travel = (speed * (1 - Math.exp(-2.1 * age))) / 2.1;
      return { x: onGrid(Math.cos(angle) * travel), y: onGrid(Math.sin(angle) * travel - 1.5 * age ** 2), width: SQUARE * Math.ceil(3 * (1 - age / life)) };
    };
  });
  addCoins(theatre);
  addFireworks(theatre);
  const { heartOf } = addNeighbour(theatre);
  const hearts = 7;
  // One more, for the dog.
  swarm(hearts + 1, { map: paintHeart(), order: 7, z: 1.8 }, (index) => {
    if (index === hearts) return heartOf;
    const side = (index - (hearts - 1) / 2) * 1.25;
    const start = 0.35 + ((index * 3) % hearts) * 0.14;
    return (seconds, { height }) => {
      const age = inFrames(seconds) - start;
      const isGone = seconds > 3 || (seconds > 2.5 && Math.floor(seconds * FRAMES_A_SECOND) % 2 === 1);
      if (age < 0 || isGone) return null;
      const up = dieY + 4.6 > height / 2 ? -1 : 1;
      return { x: onGrid(side + (Math.floor(age * 4) % 2 ? SQUARE : 0)), y: onGrid(up * (1.4 + clamp01(age / 1.4) * 2.2)), width: 1.1 };
    };
  });
};
