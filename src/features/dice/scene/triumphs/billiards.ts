import {
  Mesh, Quaternion, SphereGeometry, Vector3,
} from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { once, paintDisc, paintTexture } from '../textures';
import { paintSpot } from './props';
import { matterOf } from './solids';
import {
  around, thrown, type Span, type Triumph,
} from './theatre';

export const [BALL, DIE] = [0.46, 0.96];
/** When the die strikes the first ball, and when they all leave. */
const [BREAK, LEAVE] = [0.55, 2.9];
const [STEP, LASTS] = [1 / 120, 3.4];
/** Just after the break, each step is cut in three, or the fastest balls would go through the others. */
const [FINE, FINE_UNTIL] = [5, BREAK + 0.35];
/** How hard the first ball is hit, in die radii a second. Nobody asked for a gentle shot. */
const FORCE = 112;
/** From the die to the first ball of the rack. */
export const APART = 2.35;
/** From the 1 to the 8. The last seven wear the same colours, as a band. */
const COLORS = ['#f0ab08', '#1546cc', '#cc1f30', '#5b2aa8', '#ee6a10', '#0d7a42', '#7a1c2e', '#17171d'];
export const COUNT = 15;

/** The skin of a ball, unrolled, with its number on both sides. */
const paintBall = (number: number) => paintTexture(256, (context) => {
  const color = COLORS[(number - 1) % 8];
  const isBand = number > 8;
  context.fillStyle = isBand ? '#fbf6e8' : color;
  context.fillRect(-128, -64, 256, 128);
  if (isBand) {
    context.fillStyle = color;
    context.fillRect(-128, -31, 256, 62);
  }
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `700 ${number > 9 ? 19 : 23}px sans-serif`;
  for (const side of [-64, 64]) {
    context.fillStyle = '#fbf6e8';
    context.beginPath();
    context.arc(side, 0, 17.5, 0, TAU);
    context.fill();
    context.fillStyle = '#17131a';
    context.fillText(String(number), side, 1.5);
  }
}, 128);

export const skinsOnce = once(() => Array.from({ length: COUNT }, (_, index) => paintBall(index + 1)));

/** Along the longest side of the table, where there is the most room. */
export const aimOf = ({ width, height }: Span, x: number, y: number): [number, number] => (width >= height ? [x > 0 ? -1 : 1, 0] : [0, y < 0 ? -1 : 1]);

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turned: Quaternion;
  /** Two numbers for the place and four for the way it is turned, at each step. */
  steps: Float32Array;
}

/** Two balls that meet share their speed. `two` may be the die, which does not move. */
function meet(one: Ball, two: Ball, reach: number, isHeavy: boolean) {
  const [apartX, apartY] = [one.x - two.x, one.y - two.y];
  // Most of them are far from each other: this has to be quick.
  if (apartX > reach || apartX < -reach || apartY > reach || apartY < -reach) return;
  const gap = Math.hypot(apartX, apartY);
  if (gap >= reach || !gap) return;
  const [first, second] = [one, two];
  const [nx, ny] = [apartX / gap, apartY / gap];
  const push = (reach - gap) * (isHeavy ? 1 : 0.5);
  first.x += nx * push;
  first.y += ny * push;
  const closing = (one.vx - two.vx) * nx + (one.vy - two.vy) * ny;
  const kick = Math.min(0, closing) * (isHeavy ? 1.8 : 0.97);
  first.vx -= nx * kick;
  first.vy -= ny * kick;
  if (isHeavy) return;
  second.x -= nx * push;
  second.y -= ny * push;
  second.vx += nx * kick;
  second.vy += ny * kick;
}

const [axis, turn] = [new Vector3(), new Quaternion()];
/** Rolls on the cloth, which holds it back, and comes back from the cushions. */
function roll(given: Ball, seconds: number, endX: number, endY: number) {
  const ball = given;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < 0.02) return;
  const slowed = Math.max(0, speed * (1 - 0.62 * seconds) - 1.5 * seconds) / speed;
  ball.vx *= slowed;
  ball.vy *= slowed;
  ball.x += ball.vx * seconds;
  ball.y += ball.vy * seconds;
  ball.turned.premultiply(turn.setFromAxisAngle(axis.set(-ball.vy, ball.vx, 0).normalize(), (speed * seconds) / BALL));
  if (Math.abs(ball.x) > endX) {
    ball.x = Math.sign(ball.x) * endX;
    ball.vx *= -0.82;
  }
  if (Math.abs(ball.y) > endY) {
    ball.y = Math.sign(ball.y) * endY;
    ball.vy *= -0.82;
  }
}

/** Where the balls wait, from the one that will be struck: row after row, each a little wider. */
export const rackAt = (x: number, y: number, [aimX, aimY]: [number, number]) => Array.from({ length: 5 }, (_, row) => Array.from({ length: row + 1 }, (_place, index): [number, number] => {
  const [along, across] = [APART + row * BALL * 1.745, (index - row / 2) * BALL * 2.015];
  return [x + aimX * along - aimY * across, y + aimY * along + aimX * across];
})).flat();

/** The whole shot, played once ahead of time: every ball, every cushion, and the die in the middle of them. */
function playShot({ width, height }: Span, x: number, y: number, [aimX, aimY]: [number, number]): Ball[] {
  const count = Math.ceil(LASTS / STEP);
  const ballAt = (left: number, top: number): Ball => ({
    x: left, y: top, vx: 0, vy: 0, turned: new Quaternion(), steps: new Float32Array(count * 6),
  });
  const balls = rackAt(x, y, [aimX, aimY]).map((place) => ballAt(...place));
  const die = ballAt(x, y);
  Object.assign(balls[0], { vx: aimX * FORCE + aimY * between(-9, 9), vy: aimY * FORCE + aimX * between(-9, 9) });
  for (let step = 0; step < count; step += 1) {
    const seconds = step * STEP;
    const parts = seconds < FINE_UNTIL ? FINE : 1;
    for (let part = 0; part < parts && seconds >= BREAK; part += 1) {
      for (let index = 0; index < COUNT; index += 1) {
        roll(balls[index], STEP / parts, width / 2 - BALL, height / 2 - BALL);
        for (let other = index + 1; other < COUNT; other += 1) meet(balls[index], balls[other], BALL * 2, false);
        meet(balls[index], die, BALL + DIE, true);
      }
    }
    balls.forEach((ball) => {
      ball.steps.set([ball.x, ball.y], step * 6);
      ball.turned.toArray(ball.steps, step * 6 + 2);
    });
  }
  return balls;
}

/** The die plays the opening shot. What follows is only geometry. */
export const billiards: Triumph = (theatre) => {
  const { x, y } = theatre;
  let shot: Ball[] | undefined;
  theatre.strike({ at: BREAK, shake: 0.2 });
  theatre.lead((seconds, span) => {
    const [aimX, aimY] = aimOf(span, x, y);
    // It steps back, runs at the rack, and comes home.
    const back = 0.9 * easeOut(seconds / 0.32);
    const forth = clamp01((seconds - 0.32) / (BREAK - 0.32)) ** 2 * (0.9 + APART - BALL - DIE);
    const step = (forth - back) * (1 - easeOut((seconds - BREAK) / 0.5));
    return {
      lift: 0.25 * envelope(seconds, [0, 0.15, 0.3, BREAK]), turn: TAU * easeOut(seconds / 1.1), x: aimX * step, y: aimY * step,
    };
  });
  theatre.sheet({ map: paintSpot('6 58 36', 0.5), order: 0, z: 0.002 }, (seconds) => ({ width: 24, opacity: 0.7 * envelope(seconds, [0, 0.35, 2.6, 3.3]) }));

  // Where they met: a crack, and the blue chalk that comes off.
  const contact = (span: Span) => {
    const [aimX, aimY] = aimOf(span, x, y);
    return { x: aimX * (APART - BALL), y: aimY * (APART - BALL) };
  };
  theatre.sheet({
    map: paintDisc(256, [[0.7, 'rgb(220 255 236 / 0)'], [0.93, 'rgb(220 255 236 / 0.9)'], [1, 'rgb(220 255 236 / 0)']]), additive: true, order: 6, z: 1.2,
  }, (seconds, span) => {
    const progress = (seconds - BREAK) / 0.4;
    return progress > 0 && progress < 1 ? { ...contact(span), width: 0.6 + 9 * easeOut(progress), opacity: (1 - progress) ** 1.3 } : null;
  });
  theatre.swarm(40, {
    colors: [0x8fc4ff, 0x5a9be8, 0xd8ecff], map: paintSpot('255 255 255', 0.4), order: 5, z: 1.1,
  }, (index) => {
    const [angle, speed, size] = [around(index, 40), between(2, 9), between(0.12, 0.6)];
    return (seconds, span) => {
      const age = seconds - BREAK;
      if (age <= 0 || age > 1) return null;
      const from = contact(span);
      const { x: left, y: top } = thrown({ angle, speed, drag: 4 }, age);
      return { x: from.x + left, y: from.y + top, width: size * (0.6 + age * 1.6) };
    };
  }, (seconds) => 0.75 * envelope(seconds, [BREAK, BREAK + 0.03, BREAK + 0.15, BREAK + 0.9]));

  /** The place of a ball between two steps, and how much of it is there. */
  const read = (index: number, seconds: number) => {
    const { steps } = (shot as Ball[])[index];
    const from = Math.min(steps.length / 6 - 1, Math.floor(seconds / STEP)) * 6;
    return { steps, from, size: envelope(seconds, [0.02, 0.22, LEAVE, 3.3]) };
  };
  const shape = new SphereGeometry(BALL, 28, 18);
  skinsOnce().forEach((map, index) => {
    const lacquer = matterOf(theatre, { map, roughness: 0.09, envMapIntensity: 2.3 });
    const ball = new Mesh(shape, lacquer);
    theatre.put(ball, { isWide: true, order: 2, z: 0 }, [shape, lacquer, map], (seconds, span) => {
      shot ??= playShot(span, x, y, aimOf(span, x, y));
      const { steps, from, size } = read(index, seconds);
      ball.visible = size > 0.01;
      ball.position.set(steps[from], steps[from + 1], BALL);
      ball.quaternion.fromArray(steps, from + 2);
      ball.scale.setScalar(size || 0.0001);
    });
  });
  theatre.swarm(COUNT, {
    map: paintSpot('2 16 10', 0.45), isWide: true, order: 1, z: 0.01,
  }, (index) => (seconds) => {
    if (!shot) return null;
    const { steps, from, size } = read(index, seconds);
    return { x: steps[from] + 0.16, y: steps[from + 1] - 0.2, width: size * BALL * 2.9 };
  }, () => 0.72);
};
