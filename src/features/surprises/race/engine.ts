import type { FoeName } from './cast';

/** How large each foe is, and how high it flies. A hole has no height. */
const FOES: Record<FoeName, { width: number; height: number; altitude?: number }> = {
  mimic: { width: 24, height: 14 },
  cube: { width: 23, height: 21 },
  pit: { width: 25, height: 0 },
  bat: { width: 15, height: 7, altitude: 62 },
  stump: { width: 22, height: 13 },
  wolf: { width: 28, height: 13 },
  mushroom: { width: 20, height: 16 },
  wisp: { width: 11, height: 12, altitude: 62 },
  lava: { width: 28, height: 0 },
  hen: { width: 17, height: 12 },
  cabbages: { width: 26, height: 16 },
  well: { width: 24, height: 0 },
  tomato: { width: 11, height: 9, altitude: 62 },
  crab: { width: 24, height: 13 },
  siren: { width: 21, height: 20 },
  quicksand: { width: 30, height: 0 },
  gull: { width: 18, height: 7, altitude: 62 },
  kobold: { width: 18, height: 18 },
  book: { width: 17, height: 9, altitude: 62 },
  flame: { width: 14, height: 14 },
};
/** Who lives where. The last one of each flies, and comes later. */
const DWELLERS: readonly (readonly FoeName[])[] = [
  ['mimic', 'cube', 'pit', 'bat'],
  ['hen', 'cabbages', 'well', 'tomato'],
  ['stump', 'wolf', 'mushroom', 'wisp'],
  ['crab', 'siren', 'quicksand', 'gull'],
  ['kobold', 'flame', 'lava', 'book'],
];

/** Pixels in a metre, and metres in a place. */
const METRE = 10;
export const PLACE = 200;

const [START_SPEED, TOP_SPEED, SPEED_PER_METRE] = [120, 212, 0.095];
/** From there on, the foes come as thick as they ever will. */
const THICKEST = 1000;
/** Metres between two lucky dice, at least and at most: they are worth looking for. */
const [DIE_AFTER, DIE_BEFORE] = [100, 190];
const GRAVITY = 980;
const JUMP = 268;
/** Released early, a jump is cut short. */
const CUT = 0.45;
/** Pressed a little too soon, it waits for the ground. */
const PATIENCE = 0.12;
const STEP = 1 / 120;

/** The body that can be touched: narrower than the drawing, which forgives a lot. */
const BODY = { half: 8, height: 44 };
const FORGIVEN = 4;

const MERCY = 1.3;
/** A natural 20 cracks the big die: it takes a while to come back. */
export const LEAD = 10;
export const DICE_PER_REROLL = 3;

export interface Foe {
  id: number;
  'name': FoeName;
  /** Its left side, in pixels from the start. */
  at: number;
  width: number;
  height: number;
  altitude: number;
  isCleared: boolean;
}

export interface Pickup {
  at: number;
  altitude: number;
  isTaken: boolean;
}

export interface Race {
  /** Of the view. The runner stands still in it, and the world goes by. */
  width: number;
  runnerAt: number;
  /** A narrow view shows less of what comes: time itself slows down with it, so that a jump goes as far. */
  pace: number;
  phase: 'running' | 'rolling' | 'fallen';
  time: number;
  /** What is left of the last picture, too short for a step: a fast screen does not make time go faster. */
  owed: number;
  /** In pixels. */
  distance: number;
  height: number;
  climb: number;
  isHeld: boolean;
  /** When the last jump was asked for, as long as it waits. */
  askedAt: number;
  hasJumped: boolean;
  cat: { height: number; climb: number };
  foes: Foe[];
  pickups: Pickup[];
  /** Dice picked up towards the next second chance, and the chances in hand. */
  dice: number;
  rerolls: number;
  /** Nothing can touch the runner before this moment. */
  mercyUntil: number;
  /** The big die is far behind until then. */
  leadUntil: number;
  /** Each roll makes the next one harder. */
  rolls: number;
  touched: Foe | null;
  fallenAt: number;
  nextFoeAt: number;
  nextPickupAt: number;
  count: number;
  seed: number;
}

const LARGEST_SEED = 2147483647;
/** Always the same for a seed. The dice alone use the chance of the browser. */
function draw(race: Race) {
  const state = race;
  state.seed = (state.seed * 48271) % LARGEST_SEED;
  return state.seed / LARGEST_SEED;
}

/** `from` tells how many metres are already behind. */
export function createRace(width: number, seed: number, from = 0): Race {
  const runnerAt = Math.round(width / 2 - 22);
  const race: Race = {
    width,
    runnerAt,
    pace: Math.min(1, (width - runnerAt) / 142),
    phase: 'running',
    time: 0,
    owed: 0,
    distance: from * METRE,
    height: 0,
    climb: 0,
    isHeld: false,
    askedAt: -Infinity,
    hasJumped: false,
    cat: { height: 0, climb: 0 },
    foes: [],
    pickups: [],
    dice: 0,
    rerolls: 0,
    mercyUntil: 0,
    leadUntil: 0,
    rolls: 0,
    touched: null,
    fallenAt: 0,
    nextFoeAt: 0,
    nextPickupAt: 0,
    count: 0,
    seed: (Math.floor(seed) % (LARGEST_SEED - 1)) + 1,
  };
  // Two neighbouring seeds begin alike: a few draws tell them apart.
  for (let index = 0; index < 4; index += 1) draw(race);
  race.nextFoeAt = race.distance + START_SPEED * 2.8 + runnerAt;
  race.nextPickupAt = race.distance + (DIE_AFTER / 2) * METRE;
  return race;
}

export const metresOf = ({ distance }: Pick<Race, 'distance'>) => Math.floor(distance / METRE);
export const placeAt = (metres: number) => Math.floor(metres / PLACE) % DWELLERS.length;
export const speedOf = (race: Race) => Math.min(TOP_SPEED, START_SPEED + metresOf(race) * SPEED_PER_METRE);
/** How many foes come at once, from 0 at the start to 1. */
const crowdAt = (metres: number) => Math.min(1, metres / THICKEST);
export const difficultyOf = ({ rolls }: Pick<Race, 'rolls'>) => 10 + rolls * 2;

const overlaps = (from: number, to: number, start: number, end: number) => from < end && to > start;

function isTouching(race: Race, foe: Foe) {
  const runner = race.distance + race.runnerAt;
  // One falls into a hole by the feet, once they are both over it.
  if (!foe.height) return race.height <= 0 && runner > foe.at + 5 && runner < foe.at + foe.width - 5;
  return overlaps(runner - BODY.half, runner + BODY.half, foe.at + FORGIVEN, foe.at + foe.width - FORGIVEN)
    && overlaps(race.height, race.height + BODY.height, foe.altitude + 1, foe.altitude + foe.height - 2);
}

/** What comes next, far enough for a runner who has just landed to see it and jump again. */
function populate(race: Race) {
  const state = race;
  while (state.nextFoeAt < state.distance + state.width + 40) {
    const at = state.nextFoeAt;
    const metres = Math.floor(at / METRE);
    const boundary = Math.round(metres / PLACE) * PLACE;
    const speed = speedOf(state);
    if (boundary && Math.abs(metres - boundary) < 9) state.nextFoeAt = (boundary + 9) * METRE;
    else {
      const dwellers = DWELLERS[placeAt(metres)];
      const crowd = crowdAt(metres);
      const pick = draw(state);
      // Nothing flies during the first hundred metres: one thing at a time.
      const name = pick > 0.82 - crowd * 0.1 && metres > 100 ? dwellers[3] : dwellers[Math.floor(draw(state) * (metres > 60 ? 3 : 2))];
      const { width, height, altitude = 0 } = FOES[name];
      // Later, the small ones come by two, as long as a single jump is enough for both.
      const isPair = height > 0 && height < 15 && !altitude && width * 2 < speed * 0.26 && draw(state) < crowd * 0.55;
      const total = isPair ? width * 2 : width;
      for (let left = at; left < at + total; left += width) {
        state.count += 1;
        state.foes.push({
          id: state.count, name, at: left, width, height, altitude, isCleared: false,
        });
      }
      const gap = speed * (1.15 - crowd * 0.45 + draw(state) * (0.95 - crowd * 0.6));
      if (at >= state.nextPickupAt) {
        // Over a foe, for who dares, or on the way to the next one.
        const isOver = !altitude && draw(state) < 0.6;
        state.pickups.push({ at: isOver ? at + total / 2 : at + total + gap / 2, altitude: isOver ? 64 : 16, isTaken: false });
        state.nextPickupAt = at + (DIE_AFTER + draw(state) * (DIE_BEFORE - DIE_AFTER)) * METRE;
      }
      state.nextFoeAt = at + total + gap;
    }
  }
  const behind = state.distance - 60;
  if (state.foes.length && state.foes[0].at + 40 < behind) state.foes.shift();
  if (state.pickups.length && state.pickups[0].at < behind) state.pickups.shift();
}

const leap = (race: Race) => {
  const state = race;
  Object.assign(state, {
    climb: JUMP, height: Math.max(state.height, 0.01), askedAt: -Infinity, hasJumped: true,
  });
};

export function press(race: Race) {
  const state = race;
  if (state.phase !== 'running') return;
  state.isHeld = true;
  if (state.height <= 0) leap(state);
  else state.askedAt = state.time;
}

export function release(race: Race) {
  const state = race;
  state.isHeld = false;
  if (state.climb > JUMP * CUT) state.climb = JUMP * CUT;
}

/** The cat does not need anybody to tell it when. */
function moveCat(race: Race, speed: number) {
  const { cat } = race;
  const nose = race.distance + race.runnerAt - 26;
  if (cat.height <= 0 && race.foes.some(({ at, altitude, width }) => !altitude && overlaps(nose, nose + speed * 0.13, at - 4, at + width - 6))) cat.climb = 250;
  if (cat.climb || cat.height > 0) {
    cat.height += cat.climb * STEP;
    cat.climb -= GRAVITY * 0.92 * STEP;
    if (cat.height <= 0) Object.assign(cat, { height: 0, climb: 0 });
  }
}

function tick(race: Race) {
  const state = race;
  state.time += STEP;
  if (state.phase !== 'running') return;
  const speed = speedOf(state);
  state.distance += speed * STEP;
  if (state.height > 0) {
    state.height += state.climb * STEP;
    state.climb -= GRAVITY * STEP;
    if (state.height <= 0) {
      Object.assign(state, { height: 0, climb: 0 });
      if (state.time - state.askedAt < PATIENCE) {
        leap(state);
        if (!state.isHeld) release(state);
      }
    }
  }
  moveCat(state, speed);
  const runner = state.distance + state.runnerAt;
  state.pickups.forEach((pickup) => {
    if (pickup.isTaken || Math.abs(pickup.at - runner) > 12 || !overlaps(state.height, state.height + 50, pickup.altitude - 4, pickup.altitude + 5)) return;
    Object.assign(pickup, { isTaken: true });
    state.dice += 1;
    if (state.dice === DICE_PER_REROLL) Object.assign(state, { dice: 0, rerolls: state.rerolls + 1 });
  });
  const touched = state.time < state.mercyUntil ? undefined : state.foes.find((foe) => !foe.isCleared && isTouching(state, foe));
  if (!touched) return;
  touched.isCleared = true;
  // With nothing on their heels, one just stumbles.
  if (state.time < state.leadUntil) {
    leap(state);
    release(state);
    state.mercyUntil = state.time + MERCY / 2;
  } else Object.assign(state, { phase: 'rolling', touched, isHeld: false });
}

/** Lets some time go by. A long absence, such as another tab, counts as an instant. */
export function advance(race: Race, seconds: number) {
  const state = race;
  state.owed += Math.min(seconds, 0.1) * race.pace;
  for (; state.owed > STEP - 1e-6; state.owed -= STEP) {
    if (state.phase === 'running') populate(state);
    tick(state);
  }
}

/** What the dice have decided. */
export function settle(race: Race, outcome: 'saved' | 'triumph' | 'caught') {
  const state = race;
  if (state.phase !== 'rolling') return;
  state.rolls += 1;
  if (outcome === 'caught') {
    Object.assign(state, { phase: 'fallen', fallenAt: state.time });
    return;
  }
  Object.assign(state, { phase: 'running', touched: null, mercyUntil: state.time + MERCY });
  leap(state);
  if (outcome === 'triumph') state.leadUntil = state.time + LEAD;
}
