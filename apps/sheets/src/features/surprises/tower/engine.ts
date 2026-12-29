import {
  createBody, GRAVITY, step, STEP, type Body, type Point, type World,
} from './physics';
import { RADIUS, SHAPES, type Sides } from './shapes';

/** What is kept free over the tower, for the hand, and how high over it a die is handed over. Everything is counted from the top of the bar, and upwards is under 0. */
const [ROOM, HANDED_AT] = [72, 54];

/** Each round of dice, before they are mixed. The first die of all is always a cube. */
const ROUND: readonly Sides[] = [6, 6, 8, 10, 12, 20];
/** From there on, a die may be handed over on its corner. */
const LEVEL_DICE = 3;
const FULL_TURN = Math.PI * 2;
/** How quickly the view goes where it has to: most of the way in a third of a second. */
const CLIMBS = 3.5;

/** The hand is quick, and never strong: it can lean on the tower, or push it over. */
const [HAND_SPEED, HAND_PULL, HAND_GRIP] = [420, 20, 2600];
const [WRIST_SPEED, WRIST_PULL, WRIST_GRIP] = [11, 22, 190];
/** What is left of its speed once it lets go. */
const [LEAVES_AT, LEAVES_TURNING] = [70, 1.5];

/** Nothing has moved for so long: the die counts. A tower that sways for ever is taken as it is. */
const [STILL_FOR, SWAYS_FOR] = [0.4, 5];
const [STILL_SPEED, STILL_SPIN] = [4, 0.09];
/** The cat lets the player understand what happened, then has a word to say. */
const CAT_WAITS = 0.9;

export interface TowerDie extends Body {
  id: number;
  sides: Sides;
}

interface TowerCat {
  phase: 'watching' | 'leaping' | 'landed';
  x: number;
  y: number;
}

export interface Tower {
  /** What is seen over the bar. */
  width: number;
  height: number;
  /** A die is in the hand, another one is finding its place, or one has fallen and it is over. */
  phase: 'holding' | 'falling' | 'fallen';
  time: number;
  /** What is left of the last picture, too short for a step: a fast screen does not make time go faster. */
  owed: number;
  world: World;
  dice: TowerDie[];
  held: TowerDie | null;
  /** Where the hand wants to be. */
  target: Point & { angle: number };
  /** The one that comes after. */
  next: Sides;
  bag: Sides[];
  /** The dice that stood when everything last came to rest. */
  count: number;
  /** How high they go. */
  summit: number;
  /** How much the view has climbed: the dice keep their size, and the foot of a high tower goes down behind the bar. */
  lift: number;
  releasedAt: number;
  stillSince: number;
  /** The last die has touched something, and at which points when it is not the bar that ends the game. */
  landed: boolean;
  touched: readonly Point[];
  fallenAt: number;
  cat: TowerCat | null;
  seed: number;
}

const LARGEST_SEED = 2147483647;
/** Always the same for a seed. */
function draw(tower: Tower) {
  const state = tower;
  state.seed = (state.seed * 48271) % LARGEST_SEED;
  return state.seed / LARGEST_SEED;
}

function pickNext(tower: Tower): Sides {
  const { bag } = tower;
  if (!bag.length) {
    bag.push(...ROUND);
    for (let index = bag.length - 1; index > 0; index -= 1) {
      const other = Math.floor(draw(tower) * (index + 1));
      [bag[index], bag[other]] = [bag[other], bag[index]];
    }
  }
  return bag.shift() as Sides;
}

/** The highest point that is seen. */
const topOfView = ({ height, lift }: Pick<Tower, 'height' | 'lift'>) => -height - lift;

/** The next side to lie on, one way or the other. */
function nextFlat(sides: Sides, angle: number, way: 1 | -1) {
  const { flats } = SHAPES[sides];
  const gone = Math.floor(angle / FULL_TURN);
  const all = [gone - 1, gone, gone + 1].flatMap((turns) => flats.map((flat) => flat + turns * FULL_TURN)).filter((flat) => (flat - angle) * way > 0.02);
  return way > 0 ? Math.min(...all) : Math.max(...all);
}

function hand(tower: Tower) {
  const state = tower;
  const sides = state.next;
  const { flats } = SHAPES[sides];
  const lying = flats[Math.floor(draw(state) * flats.length)];
  const angle = state.count >= LEVEL_DICE ? lying + (draw(state) - 0.5) * 1.2 : lying;
  // Over the foot of the tower, wherever it was built.
  const [x, y] = [state.dice[0]?.x ?? 0, Math.max(topOfView(state) + 20, -state.summit - HANDED_AT)];
  const die: TowerDie = Object.assign(createBody(SHAPES[sides].outline, x, y, { angle }), { id: state.dice.length + 1, sides });
  Object.assign(state, {
    phase: 'holding', held: die, target: { x, y, angle }, next: pickNext(state), touched: [],
  });
  state.dice.push(die);
  state.world.bodies.push(die);
}

const block = (left: number, top: number, right: number, bottom: number) => {
  const [x, y] = [(left + right) / 2, (top + bottom) / 2];
  const [half, high] = [(right - left) / 2, (bottom - top) / 2];
  return createBody([{ x: -half, y: -high }, { x: half, y: -high }, { x: half, y: high }, { x: -half, y: high }], x, y, { density: 0 });
};

/** `catAt` tells where one sits on the bar, if there is any. It is patient, up to a point. */
export function createTower({
  width, height, seed, catAt = null,
}: { width: number; height: number; seed: number; catAt?: number | null }): Tower {
  const tower: Tower = {
    width,
    height,
    phase: 'holding',
    time: 0,
    owed: 0,
    world: { bodies: [block(-4000, 0, 4000, 200)], contacts: [] },
    dice: [],
    held: null,
    target: { x: 0, y: 0, angle: 0 },
    next: 6,
    bag: [],
    count: 0,
    summit: 0,
    lift: 0,
    releasedAt: 0,
    stillSince: 0,
    landed: false,
    touched: [],
    fallenAt: 0,
    cat: catAt === null ? null : { phase: 'watching', x: catAt, y: 0 },
    seed: (Math.floor(seed) % (LARGEST_SEED - 1)) + 1,
  };
  // Two neighbouring seeds begin alike: a few draws tell them apart.
  for (let index = 0; index < 4; index += 1) draw(tower);
  hand(tower);
  return tower;
}

/** Moves the hand by so much. It stays in sight, and over the bar. */
export function carry(tower: Tower, dx: number, dy: number) {
  const { target, width, lift } = tower;
  if (tower.phase !== 'holding') return;
  const side = width / 2 - RADIUS;
  target.x = Math.max(-side, Math.min(side, target.x + dx));
  target.y = Math.max(topOfView(tower) + RADIUS, Math.min(-lift - RADIUS / 2, target.y + dy));
}

/** Lays the die on its next side. */
export function turn(tower: Tower, way: 1 | -1 = 1) {
  const { held, target } = tower;
  if (tower.phase === 'holding' && held) target.angle = nextFlat(held.sides, target.angle, way);
}

/** Turns it by as little as one likes. */
export function tilt(tower: Tower, by: number) {
  const { target } = tower;
  if (tower.phase === 'holding') target.angle += by;
}

const limited = (value: number, most: number) => Math.max(-most, Math.min(most, value));

export function letGo(tower: Tower) {
  const state = tower;
  const { held } = state;
  if (state.phase !== 'holding' || !held) return;
  Object.assign(held, { vx: limited(held.vx, LEAVES_AT), vy: limited(held.vy, LEAVES_AT), spin: limited(held.spin, LEAVES_TURNING) });
  Object.assign(state, {
    phase: 'falling', held: null, releasedAt: state.time, stillSince: state.time, landed: false, touched: [],
  });
}

function pull(tower: Tower, moment: number) {
  const { held, target } = tower;
  if (!held) return;
  const speed = (from: number, to: number) => limited((to - from) * HAND_PULL, HAND_SPEED);
  held.vx += limited(speed(held.x, target.x) - held.vx, HAND_GRIP * moment);
  held.vy += limited(speed(held.y, target.y) - held.vy, HAND_GRIP * moment);
  held.spin += limited(limited((target.angle - held.angle) * WRIST_PULL, WRIST_SPEED) - held.spin, WRIST_GRIP * moment);
}

const topOf = (dice: readonly TowerDie[]) => Math.max(0, ...dice.flatMap(({ outline }) => outline.map(({ y }) => -y)));

/** It has seen enough: it goes through what is left of the tower. */
function moveCat(tower: Tower) {
  const { cat, world, dice } = tower;
  if (!cat) return;
  // Whatever lies on another one.
  const standing = dice.filter(({ y }) => y < -RADIUS * 1.2);
  if (cat.phase === 'watching' && tower.time - tower.fallenAt > CAT_WAITS && standing.length) {
    // At its middle, or as high as can be seen.
    const middle = Math.max(16, Math.min(topOf(standing) * 0.55, tower.height * 0.6));
    const far = cat.x - dice[0].x;
    const climb = Math.sqrt(2 * GRAVITY * middle);
    const paws = block(cat.x - 9, -13, cat.x + 9, -1);
    world.bodies.push(Object.assign(paws, { vx: (-far * GRAVITY) / climb, vy: -climb }));
    cat.phase = 'leaping';
  } else if (cat.phase === 'leaping') {
    const paws = world.bodies[world.bodies.length - 1];
    paws.vy += GRAVITY * STEP;
    if (paws.vy > 0 && paws.y > -8) {
      world.bodies.pop();
      cat.phase = 'landed';
    }
    Object.assign(cat, { x: paws.x, y: Math.min(0, paws.y + 7) });
  }
}

function tick(tower: Tower) {
  const state = tower;
  state.time += STEP;
  const { world, held } = state;
  if (state.phase === 'fallen') moveCat(state);
  step(world, (moment) => pull(state, moment), (body) => body === held);
  // The first one is the foot of the tower. Any other that comes to the bar has fallen.
  const [bar, foot] = world.bodies;
  const hasFallen = world.contacts.some(({ a, b, touches }) => a === bar && b !== held && b !== foot && b.inverseMass > 0 && touches.some(({ push }) => push > 0));
  if (state.phase === 'falling' && !state.landed) {
    const newest = state.dice[state.dice.length - 1];
    const contact = world.contacts.find(({ a, b, touches }) => (a === newest || b === newest) && touches.some(({ push }) => push > 0));
    state.landed = contact !== undefined;
    if (contact && !hasFallen) state.touched = contact.touches.map(({ ax, ay }) => ({ x: contact.a.x + ax, y: contact.a.y + ay }));
  }
  if (hasFallen && state.phase !== 'fallen') {
    if (state.phase === 'holding') letGo(state);
    Object.assign(state, { phase: 'fallen', fallenAt: state.time });
  }
  if (state.phase === 'falling') {
    const isStill = state.dice.every(({ vx, vy, spin }) => Math.hypot(vx, vy) < STILL_SPEED && Math.abs(spin) < STILL_SPIN);
    if (!isStill) state.stillSince = state.time;
    if (state.landed && (state.time - state.stillSince > STILL_FOR || state.time - state.releasedAt > SWAYS_FOR)) {
      Object.assign(state, { count: state.dice.length, summit: topOf(state.dice) });
      hand(state);
    }
  }
  // The view follows the last dice up, then what falls back down. The hand is carried along.
  const wanted = state.phase === 'fallen' ? 0 : Math.max(0, state.summit + ROOM - state.height);
  const climbed = (wanted - state.lift) * STEP * CLIMBS;
  state.lift += climbed;
  if (state.held) state.target.y -= climbed;
}

/** Lets some time go by. A long absence, such as another tab, counts as an instant. */
export function advance(tower: Tower, seconds: number) {
  const state = tower;
  state.owed += Math.min(seconds, 0.1);
  for (; state.owed > STEP - 1e-6; state.owed -= STEP) tick(state);
}
