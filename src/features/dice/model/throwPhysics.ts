import {
  Body, ContactMaterial, ConvexPolyhedron, GSSolver, Material, Plane, Quaternion, Vec3, World,
} from 'cannon-es';
import { getDieMesh, isStandardDie, type Vector } from './dieMesh';

export const THROW_STEP_MS = 1000 / 120;
/** A hand throw keeps the speed of the gesture, within what the table can contain. */
export const MAX_THROW_SPEED = 42;
const MIN_THROW_STEPS = 108;
const MAX_THROW_STEPS = 300;
const BOOST_SETTLE_STEPS = 90;
const FLATTEN_STEPS = 14;
/** The felt slows round dice down: without it a d20 rolls on for seconds. */
const FELT_STEPS = 150;
const FELT_DAMPING = 0.9;
/** A throw that ends with dice jammed together is played again, within this budget. */
const MAX_ATTEMPTS = 4;
const RETRY_BUDGET_MS = 40;
/** A die leaning more than this, or lying on another, is cocked: it gets knocked over, as at the table. */
const COCKED_ALIGNMENT = Math.cos((4 * Math.PI) / 180);
const COCKED_HEIGHT = 0.08;
const MAX_NUDGES = 6;
const NUDGE_SETTLE_STEPS = 120;
const LAUNCH_CELL = 2.25;
/** High enough for a die released at once, in any position, not to start inside the table. */
const MIN_LAUNCH_HEIGHT = 1.1;
const UP = new Vec3(0, 0, 1);
const DIE_SURFACE = new Material('die');
const TABLE_SURFACE = new Material('table');
const WALL_SURFACE = new Material('wall');
const hulls = new Map<number, ConstructorParameters<typeof ConvexPolyhedron>[0]>();

export interface DiePose {
  position: Vector;
  rotation: Quaternion;
}

export interface TablePoint {
  x: number;
  y: number;
}

/** Where a die leaves the hand. Without a pose of its own, it starts from any. */
export interface LaunchPoint extends TablePoint {
  height?: number;
  rotation?: { x: number; y: number; z: number; w: number };
}

export interface ThrowMotion {
  power?: number;
  spin?: number;
  random?: () => number;
  /** A throw by hand: where each die leaves from, and the direction and speed they share. */
  gesture?: { origins: LaunchPoint[]; heading: number; speed: number };
}

export interface SimulatedThrow {
  /** Pose of every die at each physics step. The last frame lies flat on the table. */
  poses: DiePose[][];
  /** Index of the face each die is read from: the top one, or the hidden one for a d4. */
  landingFaces: number[];
}

interface ThrownDie {
  body: Body;
  normals: Vec3[];
  /** Height of the center when a face lies on the table. */
  restingHeight: number;
  readFromBottom: boolean;
}

interface Attempt extends SimulatedThrow {
  clean: boolean;
}

function getShape(sides: number) {
  const key = isStandardDie(sides) ? sides : 20;

  let hull = hulls.get(key);
  if (!hull) {
    const { faces } = getDieMesh(key, 1);
    const points = [...new Set(faces.flatMap(({ vertices }) => vertices))];
    hull = {
      vertices: points.map((point) => new Vec3(...point)),
      faces: faces.map(({ vertices }) => vertices.map((point) => points.indexOf(point))),
      normals: faces.map(({ normal }) => new Vec3(...normal)),
    };
    hulls.set(key, hull);
  }
  return new ConvexPolyhedron(hull);
}

function addPlane(world: World, position: Vec3, normal: Vec3, material: Material) {
  const plane = new Body({ shape: new Plane(), material, position });
  plane.quaternion.setFromVectors(UP, normal);
  world.addBody(plane);
}

function createTable(width: number, height: number) {
  const world = new World({ gravity: new Vec3(0, 0, -65), allowSleep: true });
  const solver = new GSSolver();
  solver.iterations = 12;
  world.solver = solver;
  world.addContactMaterial(new ContactMaterial(DIE_SURFACE, TABLE_SURFACE, { friction: 0.52, restitution: 0.36 }));
  world.addContactMaterial(new ContactMaterial(DIE_SURFACE, DIE_SURFACE, { friction: 0.12, restitution: 0.42 }));
  // Slippery walls: a die cannot come to rest propped up against the edge of the screen.
  world.addContactMaterial(new ContactMaterial(DIE_SURFACE, WALL_SURFACE, { friction: 0, restitution: 0.42 }));
  addPlane(world, new Vec3(), UP, TABLE_SURFACE);
  addPlane(world, new Vec3(-width / 2, 0, 0), new Vec3(1, 0, 0), WALL_SURFACE);
  addPlane(world, new Vec3(width / 2, 0, 0), new Vec3(-1, 0, 0), WALL_SURFACE);
  addPlane(world, new Vec3(0, -height / 2, 0), new Vec3(0, 1, 0), WALL_SURFACE);
  addPlane(world, new Vec3(0, height / 2, 0), new Vec3(0, -1, 0), WALL_SURFACE);
  return world;
}

/** Pick distinct launch cells so even a large mixed roll starts without intersections. */
function pickLaunchPoints(count: number, width: number, height: number, random: () => number) {
  const columns = Math.max(1, Math.floor(width / LAUNCH_CELL));
  const rows = Math.max(1, Math.floor(height / LAUNCH_CELL));
  const free: number[] = [];
  return Array.from({ length: count }, (_, index) => {
    if (!free.length) free.push(...Array.from({ length: columns * rows }, (__, cell) => cell));
    const [cell] = free.splice(Math.floor(random() * free.length), 1);
    return {
      x: (((cell % columns) + 0.5) / columns - 0.5) * width + (random() - 0.5) * 0.24,
      y: ((Math.floor(cell / columns) + 0.5) / rows - 0.5) * height + (random() - 0.5) * 0.24,
      layer: Math.floor(index / (columns * rows)),
    };
  });
}

/** The face a die is read from, and how well it lines up with the vertical. */
function readLanding({ body, normals, readFromBottom }: ThrownDie) {
  const axis = body.quaternion.conjugate().vmult(new Vec3(0, 0, readFromBottom ? -1 : 1));
  let face = 0;
  let alignment = -Infinity;
  normals.forEach((normal, index) => {
    const facing = normal.dot(axis);
    if (facing > alignment) {
      face = index;
      alignment = facing;
    }
  });
  return { face, alignment };
}

const isCocked = (die: ThrownDie) => (
  die.body.position.z > die.restingHeight + COCKED_HEIGHT || readLanding(die).alignment < COCKED_ALIGNMENT
);

/** Finish exactly on the landing face: the solver stops within a few degrees of it. */
function flatten(die: ThrownDie, face: number) {
  const from = die.body.quaternion.clone();
  const normal = from.vmult(die.normals[face]);
  const correction = new Quaternion().setFromVectors(normal, new Vec3(0, 0, die.readFromBottom ? -1 : 1));
  const to = correction.mult(from);
  to.normalize();
  const { x, y, z } = die.body.position;
  return Array.from({ length: FLATTEN_STEPS }, (_, index): DiePose => {
    const progress = (index + 1) / FLATTEN_STEPS;
    const eased = progress * progress * (3 - 2 * progress);
    return {
      position: [x, y, z + (die.restingHeight - z) * eased],
      rotation: from.slerp(to, eased),
    };
  });
}

/** Push a cocked die away from what it leans on: the closest die, or the edge of the table. */
function escapeHeading({ body }: ThrownDie, dice: ThrownDie[]) {
  const { x, y } = body.position;
  const [support] = dice
    .filter((other) => other.body !== body)
    .map((other) => ({ other, distance: other.body.position.distanceTo(body.position) }))
    .filter(({ distance }) => distance < 2.1)
    .sort((a, b) => a.distance - b.distance);
  if (!support) return Math.atan2(-y, -x);
  return Math.atan2(y - support.other.body.position.y, x - support.other.body.position.x);
}

const defaultRandom = () => crypto.getRandomValues(new Uint32Array(1))[0] / 0x100000000;

function attemptThrow(
  sides: number[],
  width: number,
  height: number,
  {
    power = 1, spin = 1, gesture, random = defaultRandom,
  }: ThrowMotion,
): Attempt {
  const world = createTable(width, height);
  const between = (min: number, max: number) => min + (max - min) * random();
  const launchPoints = pickLaunchPoints(sides.length, width, height, random);
  const grouped = Boolean(gesture) && sides.length > 1;

  const dice = sides.map((size, index): ThrownDie => {
    const {
      x, y, layer, height: heldAt, rotation,
    }: LaunchPoint & { layer: number } = { ...launchPoints[index], ...gesture?.origins[index] };
    const heading = gesture
      ? gesture.heading + (grouped ? between(-0.2, 0.2) : 0)
      : Math.atan2(-y, -x) + between(-1.35, 1.35);
    const speed = (gesture?.speed ?? between(21, 31)) * power * (grouped ? between(0.85, 1.15) : 1);
    const shape = getShape(size);
    const body = new Body({
      shape,
      mass: 1,
      position: new Vec3(x, y, heldAt === undefined ? between(2.1, 4.3) + layer * 4.5 : Math.max(MIN_LAUNCH_HEIGHT, heldAt)),
      velocity: new Vec3(speed * Math.cos(heading), speed * Math.sin(heading), between(0.5, 4) * power),
      angularVelocity: new Vec3(between(-13, 13) * spin, between(-13, 13) * spin, between(-8, 8) * spin),
      linearDamping: 0.55,
      angularDamping: 0.57,
      sleepSpeedLimit: 0.3,
      sleepTimeLimit: 0.12,
      material: DIE_SURFACE,
    });
    if (rotation) body.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
    else body.quaternion.setFromEuler(between(0, 2 * Math.PI), between(0, 2 * Math.PI), between(0, 2 * Math.PI));
    world.addBody(body);
    return {
      body,
      normals: shape.faceNormals,
      restingHeight: shape.faceNormals[0].dot(shape.vertices[shape.faces[0][0]]),
      readFromBottom: size === 4,
    };
  });

  const nudges = new Map<ThrownDie, number>();
  const nudgeCount = (die: ThrownDie) => nudges.get(die) ?? 0;
  const knockOver = (die: ThrownDie) => {
    const { body } = die;
    const heading = escapeHeading(die, dice) + between(-0.7, 0.7);
    nudges.set(die, nudgeCount(die) + 1);
    body.wakeUp();
    body.velocity.set(5 * Math.cos(heading), 5 * Math.sin(heading), between(5, 8));
    body.angularVelocity.set(between(-7, 7), between(-7, 7), between(-3, 3));
  };

  const snapshot = () => dice.map(({ body }): DiePose => ({
    position: [body.position.x, body.position.y, body.position.z],
    rotation: body.quaternion.clone(),
  }));
  const poses = [snapshot()];
  let lastStep = MAX_THROW_STEPS + Math.ceil(Math.max(0, power - 1, spin - 1) * BOOST_SETTLE_STEPS);
  const hardLimit = lastStep + NUDGE_SETTLE_STEPS;
  for (let step = 1; step <= lastStep; step += 1) {
    if (step === FELT_STEPS) {
      for (const { body } of dice) {
        body.linearDamping = FELT_DAMPING;
        body.angularDamping = FELT_DAMPING;
      }
    }
    world.step(THROW_STEP_MS / 1000);
    poses.push(snapshot());
    let resting = true;
    for (const die of dice) {
      const asleep = die.body.sleepState === Body.SLEEPING;
      if ((asleep || step === lastStep) && step < hardLimit && nudgeCount(die) < MAX_NUDGES && isCocked(die)) {
        knockOver(die);
        lastStep = Math.min(hardLimit, Math.max(lastStep, step + NUDGE_SETTLE_STEPS));
        resting = false;
      } else if (!asleep) resting = false;
    }
    if (resting && step >= MIN_THROW_STEPS) break;
  }

  const clean = !dice.some(isCocked);
  const landingFaces = dice.map((die) => readLanding(die).face);
  const endings = dice.map((die, index) => flatten(die, landingFaces[index]));
  for (let step = 0; step < FLATTEN_STEPS; step += 1) poses.push(endings.map((ending) => ending[step]));
  return { poses, landingFaces, clean };
}

/** Simulate in units of one die radius, with Z pointing up from the table. */
export function simulateThrow(sides: number[], width: number, height: number, motion: ThrowMotion = {}): SimulatedThrow {
  const start = performance.now();
  let attempt = attemptThrow(sides, width, height, motion);
  for (let count = 1; !attempt.clean && count < MAX_ATTEMPTS && performance.now() - start < RETRY_BUDGET_MS; count += 1) {
    attempt = attemptThrow(sides, width, height, motion);
  }
  const { poses, landingFaces } = attempt;
  return { poses, landingFaces };
}
