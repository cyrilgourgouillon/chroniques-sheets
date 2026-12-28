import {
  Mesh, Quaternion, SphereGeometry, Vector3,
} from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import type { Point } from '../ribbons';
import { once, paintTexture } from '../textures';
import { addPlane } from './plane';
import { paintSpot } from './props';
import { ease } from './sky';
import { matterOf } from './solids';
import {
  around, thrown, type Span, type Theatre, type Triumph,
} from './theatre';

export const [BALL, DIE] = [0.46, 0.96];
/** When the die strikes the first ball, and when they all leave. */
const [BREAK, LEAVE] = [0.55, 3.06];
const [STEP, LASTS] = [1 / 120, 3.4];
/** Just after the break, each step is cut in three, or the fastest balls would go through the others. */
const [FINE, FINE_FOR] = [5, 0.35];
/** How hard the first ball is hit, in die radii a second. Nobody asked for a gentle shot. */
const FORCE = 112;
/** From the 1 to the 8. The last seven wear the same colours, as a band. */
const COLORS = ['#f0ab08', '#1546cc', '#cc1f30', '#5b2aa8', '#ee6a10', '#0d7a42', '#7a1c2e', '#17171d'];
/** A real rack, row after row from its point: the 1 in front, the black one in the middle, a solid and a stripe in the last corners. */
export const RACK = [1, 11, 5, 2, 8, 10, 9, 7, 14, 4, 6, 15, 13, 3, 12];
export const COUNT = RACK.length;
export const BLACK = RACK.indexOf(8);

/** How wide its wooden rails are, and how far over them the balls come back. */
const [RAIL, TRAY] = [0.62, 0.36];
/** How far the cushions come over the cloth. */
const CUSHION = 0.3;
/** The cloth: how large it is, once there is room for the wood around it. */
const tableIn = ({ width, height }: Span) => {
  const [long, short] = [12.4, 7.8];
  const [wide, high] = width >= height ? [long, short] : [short, long];
  return { width: Math.min(wide, width * 0.98 - 2 * RAIL), height: Math.min(high, height * 0.97 - 2 * (RAIL + 2 * TRAY)) };
};
/** From the die to the first ball of the rack: closer on a small table, or the last row would lie on the cushion. */
export const apartIn = (span: Span) => {
  const { width, height } = tableIn(span);
  return Math.min(2.1, Math.max(1.6, Math.max(width, height) / 2 - CUSHION - BALL * 7.98));
};
/** The tray over the table, from the die: how large a ball is in there, and where the first one stops. */
const trayIn = (span: Span) => {
  const { width, height } = tableIn(span);
  const size = Math.min(0.27, (width - 0.4) / (COUNT * 2.06));
  return { size, last: (COUNT - 1) * size * 1.03, up: height / 2 + RAIL + TRAY * 0.86 };
};
/** Its six pockets, from the die. */
export const pocketsOf = (span: Span) => {
  const { width, height } = tableIn(span);
  const [endX, endY] = [width / 2 - 0.1, height / 2 - 0.1];
  return [...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => [x * endX, y * endY]), ...(width >= height ? [[0, -endY], [0, endY]] : [[-endX, 0], [endX, 0]])] as [number, number][];
};
/** Green cloth, dark wood, ivory and leather, under one lamp which does not move. */
const TABLE = /* glsl */`
float boxAt(vec2 at, vec2 half_, float round_) { vec2 off = abs(at) - half_ + round_; return length(max(off, 0.)) + min(max(off.x, off.y), 0.) - round_; }
vec3 woodAt(vec2 along, float across) {
  float vein = texture2D(uClouds, along * vec2(.05, .8)).r, fine = texture2D(uClouds, along * vec2(.3, 3.4)).b;
  vec3 wood = mix(vec3(.23, .1, .045), vec3(.5, .27, .13), vein) * (.82 + .36 * fine);
  // Rounded, and waxed.
  return wood * (.62 + .56 * sin(across * 3.1416)) + vec3(1., .82, .58) * .13 * exp(-pow((across - .34) * 6., 2.));
}
void main() {
  const float rail = ${RAIL.toFixed(2)};
  vec2 half_ = vec2(uWide, uHigh) * .5, off = abs(vAt) - half_;
  bool isLong = uWide >= uHigh, isFlat = off.y > off.x;
  float edge = max(off.x, off.y), outer = boxAt(vAt, half_ + rail, .5);
  float lamp = exp(-dot(vAt / half_, vAt / half_) * .75);
  // The cloth, a little worn, and the cushions that stand over it.
  vec3 color = vec3(.07, .37, .235) * (.84 + .3 * texture2D(uClouds, vAt * 1.7).b) * (.88 + .22 * texture2D(uClouds, vAt * .11).r);
  float cushion = smoothstep(-.3, -.27, edge);
  color *= 1. - .42 * smoothstep(-.62, -.3, edge);
  color = mix(color, vec3(.075, .4, .25) * (.7 + 1.5 * smoothstep(-.3, -.12, edge) * smoothstep(.06, -.12, edge)), cushion);
  // The rails, with their marks of ivory.
  vec3 wood = woodAt(isFlat ? vAt : vAt.yx, clamp(edge / rail, 0., 1.));
  float parts = isFlat == isLong ? 4. : 2., side = isFlat ? half_.x : half_.y, mark = (isFlat ? vAt.x : vAt.y) / side * parts, rank = floor(mark + .5);
  float ivory = smoothstep(.1, .075, abs(mark - rank) * side / parts * 1.3 + abs(edge - rail * .5)) * step(abs(rank), parts - .5) * (parts > 3. && abs(rank) < .5 ? 0. : 1.);
  color = mix(color, mix(wood, vec3(.92, .86, .72), ivory), smoothstep(-.012, .012, edge));
  float there = smoothstep(.014, -.014, outer);
  // The tray where they come back, against the rail.
  float tray = boxAt(vAt - vec2(0., half_.y + rail + ${(TRAY * 0.86).toFixed(3)}), vec2(uTray, ${TRAY.toFixed(2)}), ${TRAY.toFixed(2)});
  float under = smoothstep(.014, -.014, tray) * (1. - there);
  color = mix(color, mix(vec3(.035, .022, .016), woodAt(vAt, .3) * .8, smoothstep(-.085, -.065, tray)), under);
  for (int pocket = 0; pocket < 6; pocket++) {
    float number = float(pocket), way = mod(number, 2.) * 2. - 1.;
    vec2 place = number < 3.5 ? vec2(way, number < 1.5 ? -1. : 1.) : isLong ? vec2(0., way) : vec2(way, 0.);
    float from = length(vAt - place * (half_ - .1));
    // Leather, with a seam, then nothing.
    vec3 leather = vec3(.2, .115, .07) * (.7 + .7 * smoothstep(.74, .62, from)) * (.8 + .4 * texture2D(uClouds, vAt * 2.3).b);
    color = mix(color, leather, smoothstep(.745, .73, from));
    color = mix(color, vec3(.012, .012, .014) + vec3(.05, .035, .025) * smoothstep(.3, .58, from), smoothstep(.595, .575, from));
  }
  color *= mix(.36, 1.12, lamp) * uLamp;
  there = max(there, under);
  // What the table hides of the ground.
  float shade = .55 * exp(-max(min(outer, tray), 0.) * 2.4);
  gl_FragColor = vec4(color * there, max(there, shade)) * uShown;
}`;
/** `lamp` is how bright it is over the table. */
export const addTable = (theatre: Theatre, act: (seconds: number) => { lamp: number; shown: number }) => addPlane(theatre, TABLE, {
  uWide: 1, uHigh: 1, uTray: 1, uLamp: 1, uShown: 0,
}, { size: 16, order: 0, z: 0.004 }, (seconds, span) => {
  const { lamp, shown } = act(seconds);
  const [{ width, height }, { size, last }] = [tableIn(span), trayIn(span)];
  return shown > 0 ? {
    uWide: width, uHigh: height, uTray: last + size + 0.12, uLamp: lamp, uShown: shown,
  } : null;
});

const UPRIGHT = new Vector3(0, 1, 0);
/** How long a ball takes to come back. */
const BACK = 0.45;
/** Puts a ball that went in on its way back: it rolls along the tray, and stops against the one before it. `rank` counts from 0. */
export function sendBack(ball: Mesh, span: Span, { x, y }: Pick<Theatre, 'x' | 'y'>, rank: number, age: number) {
  const { size, last, up } = trayIn(span);
  const [from, to] = [-last - size, last - rank * size * 2.06];
  const share = 1 - (1 - clamp01(age / BACK)) ** 2;
  // A small knock when it gets there.
  const left = from + (to - from) * share - (age > BACK ? 0.05 * Math.sin(clamp01((age - BACK) / 0.16) * Math.PI) : 0);
  // On the ground, and not on the cloth: seen from above, it would look out of the tray.
  ball.position.set(x + left, y + up - 0.03, size * 0.4);
  ball.scale.setScalar((size / BALL) * clamp01(age / 0.08) || 0.0001);
  // It shows its number once it has stopped.
  ball.quaternion.setFromAxisAngle(UPRIGHT, (left - to) / size);
}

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

/** In the order of the rack. */
const skinsOnce = once(() => RACK.map(paintBall));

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
  /** When it goes in, and where. */
  potted: number;
  pocket: [number, number];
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

/** What stands in its way slips to its side, whichever is the closest: it is not carried along to the pocket. */
function giveWay(given: Ball, passing: Ball, course: { from: Point; to: Point } | undefined) {
  if (!course) return;
  const other = given;
  const { from, to } = course;
  const far = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  const [wayX, wayY] = [(to[0] - from[0]) / far, (to[1] - from[1]) / far];
  const [offX, offY] = [other.x - passing.x, other.y - passing.y];
  const [ahead, aside] = [offX * wayX + offY * wayY, offY * wayX - offX * wayY];
  if (Math.hypot(ahead, aside) >= BALL * 2) return;
  const moved = (aside < 0 ? -1 : 1) * Math.sqrt((BALL * 2) ** 2 - ahead ** 2);
  other.x = passing.x + ahead * wayX - moved * wayY;
  other.y = passing.y + ahead * wayY + moved * wayX;
}

const [axis, turn] = [new Vector3(), new Quaternion()];
/** Rolls on the cloth, which holds it back, and comes back from the cushions of a table whose middle is given. */
function roll(given: Ball, seconds: number, endX: number, endY: number, [middleX, middleY]: readonly [number, number], drag: number) {
  const ball = given;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed >= 0.02) {
    const slowed = Math.max(0, speed * (1 - 0.62 * drag * seconds) - 1.5 * drag * seconds) / speed;
    ball.vx *= slowed;
    ball.vy *= slowed;
    ball.x += ball.vx * seconds;
    ball.y += ball.vy * seconds;
    ball.turned.premultiply(turn.setFromAxisAngle(axis.set(-ball.vy, ball.vx, 0).normalize(), (speed * seconds) / BALL));
  }
  // Even one that has stopped: the others may have pushed it.
  if (Math.abs(ball.x - middleX) > endX) {
    ball.x = middleX + Math.sign(ball.x - middleX) * endX;
    ball.vx *= -0.82;
  }
  if (Math.abs(ball.y - middleY) > endY) {
    ball.y = middleY + Math.sign(ball.y - middleY) * endY;
    ball.vy *= -0.82;
  }
}

/** Where the balls wait, from the one that will be struck: row after row, each a little wider. */
const rackAt = (x: number, y: number, [aimX, aimY]: [number, number], apart: number) => Array.from({ length: 5 }, (_, row) => Array.from({ length: row + 1 }, (_place, index): [number, number] => {
  const [along, across] = [apart + row * BALL * 1.745, (index - row / 2) * BALL * 2.015];
  return [x + aimX * along - aimY * across, y + aimY * along + aimX * across];
})).flat();

/** From when each ball goes to its pocket, one after the other: nobody has ever seen such a shot. */
const [FIRST_IN, LAST_IN] = [0.82, 1.72];
/** The black one waits until the table is empty: those are the rules. */
const leavesAt = (index: number, isLast: boolean) => {
  if (index === BLACK) return isLast ? 0 : Infinity;
  const rank = ((index < BLACK ? index : index - 1) * 5) % (COUNT - 1);
  return FIRST_IN + (rank / (COUNT - 2)) * (LAST_IN - FIRST_IN);
};

interface Shot {
  /** When the die strikes, how hard, and where it stands afterwards. */
  at: number;
  force: number;
  die?: Point;
  /** How fast the cloth stops them: 1 for a clean one. */
  drag?: number;
  /** When each of them goes to its pocket, and whether it is the only one left. */
  leaves?: (index: number, isLast: boolean) => number;
  /** The one that goes in all by itself: when it leaves, when it is in, and through which of the pockets. It makes its own way. */
  alone?: { index: number; from: number; to: number; pocket: (pockets: Point[]) => Point };
}

/** The whole shot, played once ahead of time: every ball, every cushion, and the die in the middle of them. */
export function playShot(span: Span, x: number, y: number, [aimX, aimY]: [number, number], {
  at, force, die: [dieX, dieY] = [0, 0], drag = 1, leaves: leavesFor = () => Infinity, alone,
}: Shot): Ball[] {
  const count = Math.ceil(LASTS / STEP);
  const { width, height } = tableIn(span);
  const pockets = pocketsOf(span).map(([left, up]): [number, number] => [x + left, y + up]);
  const ballAt = (left: number, top: number): Ball => ({
    x: left, y: top, vx: 0, vy: 0, turned: new Quaternion(), steps: new Float32Array(count * 6), potted: Infinity, pocket: [0, 0],
  });
  const balls = rackAt(x, y, [aimX, aimY], apartIn(span)).map((place) => ballAt(...place));
  const die = ballAt(x + dieX, y + dieY);
  // Never quite straight.
  const askew = between(-0.08, 0.08) * force;
  Object.assign(balls[0], { vx: aimX * force - aimY * askew, vy: aimY * force + aimX * askew });
  let course: { from: Point; to: Point } | undefined;
  /** Slower and slower, as if it could still change its mind. */
  const goAlone = (seconds: number) => {
    if (!alone) return;
    const ball = balls[alone.index];
    course ??= { from: [ball.x, ball.y], to: alone.pocket(pockets) };
    const { from, to } = course;
    const share = 1 - (1 - clamp01((seconds - alone.from) / (alone.to - alone.from))) ** 1.7;
    const [left, up] = [from[0] + (to[0] - from[0]) * share - ball.x, from[1] + (to[1] - from[1]) * share - ball.y];
    const gone = Math.hypot(left, up);
    if (gone > 0.0001) ball.turned.premultiply(turn.setFromAxisAngle(axis.set(-up, left, 0).normalize(), gone / BALL));
    Object.assign(ball, {
      x: ball.x + left, y: ball.y + up, vx: 0, vy: 0,
    });
    if (seconds >= alone.to) Object.assign(ball, { potted: seconds, pocket: to });
  };
  const isIn = ({ potted }: Ball) => potted < Infinity;
  const called = balls.map(() => -1);
  const clearWay = (passing: Ball) => balls.forEach((other) => { if (other !== passing && !isIn(other)) giveWay(other, passing, course); });
  for (let step = 0; step < count; step += 1) {
    const seconds = step * STEP;
    const parts = seconds < at + FINE_FOR ? FINE : 1;
    const loner = alone && seconds >= alone.from ? alone.index : -1;
    if (loner >= 0 && !isIn(balls[loner])) goAlone(seconds);
    for (let part = 0; part < parts && seconds >= at; part += 1) {
      for (let index = 0; index < COUNT; index += 1) {
        const ball = balls[index];
        if (isIn(ball)) continue; // eslint-disable-line no-continue -- it is not on the table any more
        const leaves = Math.max(called[index], leavesFor(index, balls.every((other) => other === ball || isIn(other))));
        // From the moment it is called, and not from the start.
        if (leaves < seconds && called[index] < 0) called[index] = Math.max(leaves, seconds - STEP);
        if (seconds > leaves) {
          // The closest pocket calls it, louder and louder.
          const [toX, toY] = pockets.reduce((best, place) => (Math.hypot(place[0] - ball.x, place[1] - ball.y) < Math.hypot(best[0] - ball.x, best[1] - ball.y) ? place : best));
          const [awayX, awayY] = [toX - ball.x, toY - ball.y];
          const away = Math.hypot(awayX, awayY) || 1;
          const pull = Math.min(1, (seconds - leaves) * 5);
          const fast = 8 + 26 * (seconds - leaves);
          ball.vx += ((awayX / away) * fast - ball.vx) * pull * 0.2;
          ball.vy += ((awayY / away) * fast - ball.vy) * pull * 0.2;
          if (away < 0.45) Object.assign(ball, { potted: seconds, pocket: [toX, toY] });
        }
        // A pocket opens in the cushions.
        const edge = seconds > leaves ? 0 : CUSHION + BALL * 0.8;
        if (index === loner) {
          clearWay(ball);
          continue; // eslint-disable-line no-continue -- nothing turns it aside
        }
        roll(ball, STEP / parts, width / 2 - edge, height / 2 - edge, [x, y], drag);
        for (let other = index + 1; other < COUNT; other += 1) if (other !== loner && !isIn(balls[other]) && seconds < leaves) meet(ball, balls[other], BALL * 2, false);
        meet(ball, die, BALL + DIE, true);
      }
    }
    balls.forEach((ball) => {
      ball.steps.set([ball.x, ball.y], step * 6);
      ball.turned.toArray(ball.steps, step * 6 + 2);
    });
  }
  return balls;
}

/** Shows a shot, from the rack to the tray. `leaves`: when all of it goes, if it does. */
export function addBalls(theatre: Theatre, play: (span: Span) => Ball[], leaves = Infinity) {
  let shot: Ball[] | undefined;
  const shownAt = (seconds: number) => clamp01((seconds - 0.02) / 0.2) * (1 - clamp01((seconds - leaves) / 0.36));
  /** The place of a ball between two steps, and how much of it is there. */
  const read = ({ steps, potted }: Ball, seconds: number) => {
    const from = Math.min(steps.length / 6 - 1, Math.floor(seconds / STEP)) * 6;
    return { steps, from, size: shownAt(seconds) * (1 - clamp01((seconds - potted) / 0.1)) };
  };
  const shape = new SphereGeometry(BALL, 28, 18);
  skinsOnce().forEach((map, index) => {
    const lacquer = matterOf(theatre, { map, roughness: 0.09, envMapIntensity: 2.3 });
    const ball = new Mesh(shape, lacquer);
    theatre.put(ball, { isWide: true, order: 2, z: 0 }, [shape, lacquer, map], (seconds, span) => {
      shot ??= play(span);
      const { potted } = shot[index];
      if (seconds > potted + 0.16) {
        ball.visible = shownAt(seconds) > 0;
        sendBack(ball, span, theatre, shot.filter((other, place) => other.potted < potted || (other.potted === potted && place < index)).length, seconds - potted - 0.16);
        ball.scale.multiplyScalar(shownAt(seconds) || 0.0001);
        return;
      }
      const { steps, from, size } = read(shot[index], seconds);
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
    const { steps, from, size } = read(shot[index], seconds);
    return { x: steps[from] + 0.16, y: steps[from + 1] - 0.2, width: size * BALL * 2.9 };
  }, () => 0.72);
}

/** The shot of a 20: all of them go in, and the black one is the last. */
export const playWell = (span: Span, x: number, y: number) => playShot(span, x, y, aimOf(span, x, y), { at: BREAK, force: FORCE, leaves: leavesAt });

/** The die plays the opening shot. What follows is only geometry. */
export const billiards: Triumph = (theatre) => {
  const { x, y } = theatre;
  theatre.lasts(LEAVE + 0.44);
  theatre.strike({ at: BREAK, shake: 0.2 });
  theatre.lead((seconds, span) => {
    const [aimX, aimY] = aimOf(span, x, y);
    // It steps back, runs at the rack, and comes home.
    const back = 0.9 * easeOut(seconds / 0.32);
    const forth = clamp01((seconds - 0.32) / (BREAK - 0.32)) ** 2 * (0.9 + apartIn(span) - BALL - DIE);
    const step = (forth - back) * (1 - easeOut((seconds - BREAK) / 0.5));
    return {
      lift: 0.25 * envelope(seconds, [0, 0.15, 0.3, BREAK]), turn: TAU * easeOut(seconds / 1.1), x: aimX * step, y: aimY * step,
    };
  });
  addTable(theatre, (seconds) => ({ lamp: 1, shown: ease(seconds / 0.28) * (1 - ease((seconds - LEAVE) / 0.42)) }));

  // Where they met: the blue chalk that comes off.
  const contact = (span: Span) => {
    const [aimX, aimY] = aimOf(span, x, y);
    const reach = apartIn(span) - BALL;
    return { x: aimX * reach, y: aimY * reach };
  };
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

  addBalls(theatre, (span) => playWell(span, x, y), LEAVE);
};
