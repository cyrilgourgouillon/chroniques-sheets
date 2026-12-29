import {
  Body, ContactMaterial, ConvexPolyhedron, GSSolver, Material, Plane, Quaternion, Vec3, World,
} from 'cannon-es';
import { getDieMesh, isStandardDie, type Vector } from './dieMesh';

export const THROW_STEP_MS = 1000 / 120;
/** A hand throw keeps the speed of the gesture, within what the table can contain. */
export const MAX_THROW_SPEED = 64;
const MIN_THROW_STEPS = 108;
const MAX_THROW_STEPS = 330;
const FLATTEN_STEPS = 14;
/** The felt slows round dice down: without it a d20 rolls on for seconds. */
const FELT_STEPS = 150;
const FELT_DAMPING = 0.9;
/**
 * A die that has stopped against an edge or another die may be cocked. The player already reads it:
 * it must not change its mind. The throw is first played again out of sight, until no die ends that
 * way or the time is up. What is left lies down gently, on the face that was in view. A die that
 * nothing blocks is left alone: it rocks, and gravity lays it down.
 */
const MAX_ATTEMPTS = 12;
const RETRY_BUDGET_MS = 40;
const COCKED_ALIGNMENT = Math.cos((4 * Math.PI) / 180);
const COCKED_HEIGHT = 0.08;
/** Slower than this for a moment, in radii and radians per second, a die has stopped to the eye. */
const STILL_SPEED = 1;
const STILL_TURN = 1.35;
const STILL_STEPS = 6;
/** How fast a cocked die lies down: the share of the lean lost each second, and its limit. */
const LAY_RATE = 11;
const MAX_LAY_TURN = 5;
/** It slips away from what it leans on, and faster off the top of others. */
const SLIP_SPEED = 2.4;
const FALL_OFF_SPEED = 4;
const LAY_EASE_STEPS = 12;
const LAID_ALIGNMENT = Math.cos((0.6 * Math.PI) / 180);
const LAY_STEPS = 150;
const EDGE_REACH = 1.15;
const STACKED_PENALTY = 100;
/** The pace of a throw no hand has given, and what a hand cannot control in its own. */
const AVERAGE_THROW_SPEED = 26;
const STRAY_TURN = 3;
const LAUNCH_CELL = 2.25;
/** A die thrown again leaps from where it lies, high enough to turn over a few times. In radii per second. */
const LEAP = { rise: [14.5, 17], speed: [6, 12], turn: [13, 19] } as const;
/** Its power follows the settings, without ever leaving it on the table or sending it across. */
const LEAP_POWER = { least: 0.5, most: 1.7 };
/** Those that join it fall from above the dice that stay. */
const JOINING_HEIGHT = [5, 7] as const;
/** High enough for a die released at once, in any position, not to start inside the table. */
const MIN_LAUNCH_HEIGHT = 1.1;
const UP = new Vec3(0, 0, 1);
const DIE_SURFACE = new Material('die');
const TABLE_SURFACE = new Material('table');
const WALL_SURFACE = new Material('wall');
const hulls = new Map<number, ConstructorParameters<typeof ConvexPolyhedron>[0]>();

/** Where a die is, whoever turned it. */
export interface LyingPose {
  position: Vector;
  rotation: { x: number; y: number; z: number; w: number };
}

export interface DiePose extends LyingPose {
  rotation: Quaternion;
}

export interface TablePoint {
  x: number;
  y: number;
}

/** Where a die leaves the hand. Without a pose or a turn of its own, it starts from any. */
export interface LaunchPoint extends TablePoint {
  height?: number;
  rotation?: LyingPose['rotation'];
  /** How the hand was turning it, in radians per second. */
  turn?: TablePoint & { z: number };
}

/** A throw by hand: where each die leaves from, and the direction and speed they share. */
export interface ThrowGesture { origins: LaunchPoint[]; heading: number; speed: number }

export interface ThrowMotion {
  /** A flat-topped hexagon with vertices at the midpoints of the left and right edges. */
  hexagonal?: boolean;
  random?: () => number;
  gesture?: ThrowGesture;
  /** How strong the throw is and how much the dice tumble, 1 being normal. A gesture decides both by itself. */
  power?: number;
  spin?: number;
  /** Dice are already on the table. */
  again?: {
    /** Where each die that is thrown leaps from. Without a place, it comes from above. */
    from: readonly (LyingPose | undefined)[];
    /** Those that stay. Nothing moves them. */
    around: readonly { sides: number; pose: LyingPose }[];
  };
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

/** A die being laid down, on the face it has already shown. */
interface Laying {
  face: number;
  steps: number;
}

interface Attempt extends SimulatedThrow {
  /** Dice an edge or another die has propped up. Those that stay on top of others count for many. */
  propped: number;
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

function createTable(width: number, height: number, hexagonal: boolean) {
  const world = new World({ gravity: new Vec3(0, 0, -65), allowSleep: true });
  const solver = new GSSolver();
  solver.iterations = 12;
  world.solver = solver;
  world.addContactMaterial(new ContactMaterial(DIE_SURFACE, TABLE_SURFACE, { friction: 0.52, restitution: 0.36 }));
  world.addContactMaterial(new ContactMaterial(DIE_SURFACE, DIE_SURFACE, { friction: 0.12, restitution: 0.42 }));
  // Slippery walls: a die cannot come to rest propped up against the edge of the screen.
  world.addContactMaterial(new ContactMaterial(DIE_SURFACE, WALL_SURFACE, { friction: 0, restitution: 0.42 }));
  addPlane(world, new Vec3(), UP, TABLE_SURFACE);
  if (hexagonal) {
    // Each pair of side walls passes through one tip. Their inward normals
    // follow |x| + width / (2 * height) * |y| = width / 2.
    for (const x of [-1, 1]) {
      for (const y of [-1, 1]) {
        const inward = new Vec3(-x, (-y * width) / (2 * height), 0).unit();
        addPlane(world, new Vec3((x * width) / 2, 0, 0), inward, WALL_SURFACE);
      }
    }
  } else {
    addPlane(world, new Vec3(-width / 2, 0, 0), new Vec3(1, 0, 0), WALL_SURFACE);
    addPlane(world, new Vec3(width / 2, 0, 0), new Vec3(-1, 0, 0), WALL_SURFACE);
  }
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

const isHeldUp = ({ body, restingHeight }: ThrownDie) => body.position.z > restingHeight + COCKED_HEIGHT;

const isCocked = (die: ThrownDie) => (
  isHeldUp(die) || readLanding(die).alignment < COCKED_ALIGNMENT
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

/** Away from the dice within reach, and from the edges of the table. No length when the die stands clear. */
function wayOut({ body }: ThrownDie, solids: Body[], width: number, height: number) {
  const { x, y } = body.position;
  const way = new Vec3();
  for (const other of solids) {
    const distance = other.position.distanceTo(body.position);
    if (other !== body && distance < 2.1) {
      way.x += (x - other.position.x) / distance ** 2;
      way.y += (y - other.position.y) / distance ** 2;
    }
  }
  if (Math.abs(x) > width / 2 - EDGE_REACH) way.x -= Math.sign(x);
  if (Math.abs(y) > height / 2 - EDGE_REACH) way.y -= Math.sign(y);
  return way;
}

/** Turns a die toward one of its faces, by the shortest way. Returns how far it leans from it. */
function turnToFace({ body, normals, readFromBottom }: ThrownDie, face: number, share = 1) {
  const normal = body.quaternion.vmult(normals[face]);
  const target = new Vec3(0, 0, readFromBottom ? -1 : 1);
  const lean = Math.acos(Math.min(1, Math.max(-1, normal.dot(target))));
  const axis = normal.cross(target);
  if (axis.length() > 1e-6) axis.normalize();
  axis.scale(Math.min(MAX_LAY_TURN, lean * LAY_RATE) * share, body.angularVelocity);
  return lean;
}

/** A cocked die lies down on the face it already shows, while it slips off what holds it up. */
function layDown(die: ThrownDie, { face, steps }: Laying, way: Vec3) {
  const { body } = die;
  body.wakeUp();
  // Without a jolt: it was still a moment ago.
  const share = Math.min(1, (steps + 1) / LAY_EASE_STEPS);
  const lean = turnToFace(die, face, share);
  const heldUp = isHeldUp(die);
  // Caught between two dice or on top of a pile, it goes toward the middle of the table.
  if (heldUp || way.length() < 0.05) {
    const toMiddle = new Vec3(-body.position.x, -body.position.y, 0);
    toMiddle.normalize();
    way.normalize();
    way.vadd(toMiddle, way);
  }
  way.normalize();
  const slip = (heldUp ? FALL_OFF_SPEED : SLIP_SPEED * Math.min(1, lean * 2)) * share;
  // It lies down, it does not hop.
  body.velocity.set(slip * way.x, slip * way.y, Math.min(0, body.velocity.z));
}

/** Dice that nothing moves any more. Those that are thrown among them bounce off. */
function layAround(world: World, around: NonNullable<ThrowMotion['again']>['around']) {
  return around.map(({ sides, pose: { position, rotation } }) => {
    const body = new Body({
      shape: getShape(sides), type: Body.STATIC, position: new Vec3(...position), material: DIE_SURFACE,
    });
    body.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
    world.addBody(body);
    return body;
  });
}

const defaultRandom = () => crypto.getRandomValues(new Uint32Array(1))[0] / 0x100000000;

function attemptThrow(
  sides: number[],
  width: number,
  height: number,
  {
    gesture, power = 1, spin = 1, random = defaultRandom, again, hexagonal = false,
  }: ThrowMotion,
): Attempt {
  const world = createTable(width, height, hexagonal);
  const between = (min: number, max: number) => min + (max - min) * random();
  const launchPoints = pickLaunchPoints(sides.length, hexagonal ? width / 2 : width, height, random);
  const grouped = Boolean(gesture) && sides.length > 1;

  /** From where it lies: up, and rather towards the middle of the table. */
  const leap = (body: Body, { position, rotation }: LyingPose) => {
    const [x, y, z] = position;
    const heading = Math.hypot(x, y) < 2 ? between(-Math.PI, Math.PI) : Math.atan2(-y, -x) + between(-1.2, 1.2);
    const vigor = Math.min(LEAP_POWER.most, Math.max(LEAP_POWER.least, power));
    const speed = between(...LEAP.speed) * vigor;
    const turn = between(...LEAP.turn) * spin;
    body.position.set(x, y, z);
    body.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
    body.velocity.set(speed * Math.cos(heading), speed * Math.sin(heading), between(...LEAP.rise));
    // It rolls the way it goes.
    body.angularVelocity.set(-turn * Math.sin(heading), turn * Math.cos(heading), between(-6, 6) * spin);
  };

  const dice = sides.map((size, index): ThrownDie => {
    const {
      x, y, layer, height: heldAt, rotation, turn,
    }: LaunchPoint & { layer: number } = { ...launchPoints[index], ...gesture?.origins[index] };
    const heading = gesture
      ? gesture.heading + (grouped ? between(-0.2, 0.2) : 0)
      : Math.atan2(-y, -x) + between(-1.35, 1.35);
    const speed = gesture ? gesture.speed * (grouped ? between(0.85, 1.15) : 1) : between(21, 31) * power;
    // Everything comes from the gesture: a die let go gently neither jumps nor spins.
    const vigor = gesture ? Math.min(1, speed / AVERAGE_THROW_SPEED) : power;
    const tumble = gesture ? 1 : spin;
    const [turnX, turnY, turnZ] = turn
      ? [turn.x, turn.y, turn.z]
      : [between(-13, 13) * tumble, between(-13, 13) * tumble, between(-8, 8) * tumble];
    const stray = turn ? between(-STRAY_TURN, STRAY_TURN) * vigor : 0;
    const shape = getShape(size);
    const body = new Body({
      shape,
      mass: 1,
      position: new Vec3(x, y, heldAt === undefined ? between(2.1, 4.3) + layer * 4.5 : Math.max(MIN_LAUNCH_HEIGHT, heldAt)),
      velocity: new Vec3(speed * Math.cos(heading), speed * Math.sin(heading), between(0.5, 4) * vigor),
      angularVelocity: new Vec3(turnX + stray, turnY - stray, turnZ + stray / 2),
      linearDamping: 0.55,
      angularDamping: 0.57,
      sleepSpeedLimit: 0.3,
      sleepTimeLimit: 0.12,
      material: DIE_SURFACE,
    });
    if (rotation) body.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
    else body.quaternion.setFromEuler(between(0, 2 * Math.PI), between(0, 2 * Math.PI), between(0, 2 * Math.PI));
    const lying = again?.from[index];
    if (lying) leap(body, lying);
    else if (again) body.position.z = between(...JOINING_HEIGHT);
    world.addBody(body);
    return {
      body,
      normals: shape.faceNormals,
      restingHeight: shape.faceNormals[0].dot(shape.vertices[shape.faces[0][0]]),
      readFromBottom: size === 4,
    };
  });
  const solids = [...dice.map(({ body }) => body), ...layAround(world, again?.around ?? [])];

  const laying = new Map<ThrownDie, Laying>();
  const propped = new Set<ThrownDie>();
  /** Dice at rest, with the face they show. One that lies down may push them aside, not turn them over. */
  const atRest = new Map<ThrownDie, number>();
  const stillSteps = new Map<ThrownDie, number>();
  /** Dice held by an edge or by another die, and not only by the table. */
  const touching = new Set<ThrownDie>();
  const readContacts = () => {
    const held = new Set<Body>();
    for (const { bi, bj } of world.contacts) {
      if (bi.material !== TABLE_SURFACE && bj.material !== TABLE_SURFACE) held.add(bi).add(bj);
    }
    // A die asleep has no contact left to read: it keeps those it fell asleep with.
    for (const die of dice) {
      if (held.has(die.body)) touching.add(die);
      else if (die.body.sleepState !== Body.SLEEPING) touching.delete(die);
    }
  };
  const hasStopped = (die: ThrownDie) => {
    const { body } = die;
    const isStill = body.velocity.length() < STILL_SPEED && body.angularVelocity.length() < STILL_TURN;
    const steps = isStill ? (stillSteps.get(die) ?? 0) + 1 : 0;
    stillSteps.set(die, steps);
    return steps >= STILL_STEPS || body.sleepState === Body.SLEEPING;
  };
  const isLaid = (die: ThrownDie, face: number) => {
    const landing = readLanding(die);
    return landing.face === face && landing.alignment > LAID_ALIGNMENT && die.body.position.z < die.restingHeight + COCKED_HEIGHT / 2;
  };

  const snapshot = () => dice.map(({ body }): DiePose => ({
    position: [body.position.x, body.position.y, body.position.z],
    rotation: body.quaternion.clone(),
  }));
  const poses = [snapshot()];
  for (let step = 1; step <= MAX_THROW_STEPS + LAY_STEPS; step += 1) {
    if (step === FELT_STEPS) {
      for (const { body } of dice) {
        body.linearDamping = FELT_DAMPING;
        body.angularDamping = FELT_DAMPING;
      }
    }
    for (const [die, lying] of laying) layDown(die, lying, wayOut(die, solids, width, height));
    if (laying.size) for (const [die, face] of atRest) turnToFace(die, face);
    world.step(THROW_STEP_MS / 1000);
    readContacts();
    poses.push(snapshot());
    for (const die of dice) {
      const lying = laying.get(die);
      const stopped = hasStopped(die);
      if (lying) {
        lying.steps += 1;
        if (isLaid(die, lying.face) || lying.steps > LAY_STEPS) {
          laying.delete(die);
          atRest.set(die, lying.face);
          die.body.velocity.setZero();
          die.body.angularVelocity.setZero();
        }
      } else if (!laying.size && !stopped) atRest.delete(die);
      else if ((stopped || step >= MAX_THROW_STEPS) && !atRest.has(die)) {
        const { face } = readLanding(die);
        if (!isCocked(die)) atRest.set(die, face);
        else if (touching.has(die) || step >= MAX_THROW_STEPS) {
          laying.set(die, { face, steps: 0 });
          propped.add(die);
        } else die.body.wakeUp(); // Balanced on an edge in the open: it falls by itself.
      }
    }
    const resting = !laying.size && dice.every(({ body }) => body.sleepState === Body.SLEEPING);
    if ((resting && step >= MIN_THROW_STEPS) || (step >= MAX_THROW_STEPS && !laying.size)) break;
  }

  const landingFaces = dice.map((die) => laying.get(die)?.face ?? readLanding(die).face);
  const stacked = dice.filter(isHeldUp).length;
  const endings = dice.map((die, index) => flatten(die, landingFaces[index]));
  for (let step = 0; step < FLATTEN_STEPS; step += 1) poses.push(endings.map((ending) => ending[step]));
  return { poses, landingFaces, propped: propped.size + stacked * STACKED_PENALTY };
}

/** Simulate in units of one die radius, with Z pointing up from the table. */
export function simulateThrow(sides: number[], width: number, height: number, motion: ThrowMotion = {}): SimulatedThrow {
  const start = performance.now();
  let best = attemptThrow(sides, width, height, motion);
  for (let count = 1; best.propped && count < MAX_ATTEMPTS && performance.now() - start < RETRY_BUDGET_MS; count += 1) {
    const attempt = attemptThrow(sides, width, height, motion);
    if (attempt.propped < best.propped) best = attempt;
  }
  const { poses, landingFaces } = best;
  return { poses, landingFaces };
}
