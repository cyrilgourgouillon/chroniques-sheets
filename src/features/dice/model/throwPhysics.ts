import {
  Body, ContactMaterial, ConvexPolyhedron, GSSolver, Material, Plane, Quaternion, Vec3, World,
} from 'cannon-es';
import { getDieMesh, type Vector } from './dieMesh';

export const THROW_STEP_MS = 1000 / 120;
const MIN_THROW_STEPS = 108;
const MAX_THROW_STEPS = 300;
const BOOST_SETTLE_STEPS = 90;
const UP = new Vec3(0, 0, 1);
const DIE_SURFACE = new Material('die');
const TABLE_SURFACE = new Material('table');
const hulls = new Map<number, ConstructorParameters<typeof ConvexPolyhedron>[0]>();

export interface DiePose {
  position: Vector;
  rotation: Quaternion;
  heightAboveTable: number;
}

export interface ThrowMotion {
  power?: number;
  spin?: number;
  random?: () => number;
  gesture?: { x: number; y: number; heading: number; speed: number; origins?: { x: number; y: number }[] };
}

function getShape(sides: number) {
  const key = [4, 6, 8, 10, 12, 20].includes(sides) ? sides : 20;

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

function addWall(world: World, position: Vec3, normal: Vec3) {
  const wall = new Body({ shape: new Plane(), material: TABLE_SURFACE, position });
  wall.quaternion.setFromVectors(UP, normal);
  world.addBody(wall);
}

function readPose(body: Body, vertices: Vec3[], scratch: Vec3): DiePose {
  const { x, y, z } = body.position;
  const support = Math.max(...vertices.map((vertex) => -body.quaternion.vmult(vertex, scratch).z));
  return {
    position: [x, y, z],
    rotation: body.quaternion.clone(),
    heightAboveTable: Math.max(0, z - support),
  };
}

/** Simulate in units of one die radius, with Z pointing up from the table. */
export function simulateThrow(
  sides: number[],
  width: number,
  height: number,
  {
    power = 1,
    spin = 1,
    gesture,
    random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 0x100000000,
  }: ThrowMotion = {},
) {
  const world = new World({ gravity: new Vec3(0, 0, -65), allowSleep: true });
  const solver = new GSSolver();
  solver.iterations = 12;
  world.solver = solver;
  world.addContactMaterial(new ContactMaterial(DIE_SURFACE, TABLE_SURFACE, {
    friction: 0.52, restitution: 0.36,
  }));
  world.addContactMaterial(new ContactMaterial(DIE_SURFACE, DIE_SURFACE, {
    friction: 0.4, restitution: 0.42,
  }));
  addWall(world, new Vec3(), UP);
  addWall(world, new Vec3(-width / 2, 0, 0), new Vec3(1, 0, 0));
  addWall(world, new Vec3(width / 2, 0, 0), new Vec3(-1, 0, 0));
  addWall(world, new Vec3(0, -height / 2, 0), new Vec3(0, 1, 0));
  addWall(world, new Vec3(0, height / 2, 0), new Vec3(0, -1, 0));

  // Pick distinct launch cells so even a large mixed roll starts without intersections.
  const columns = Math.floor(width / 2.25);
  const rows = Math.floor(height / 2.25);
  const cells = Array.from({ length: columns * rows }, (_, index) => index);
  const between = (min: number, max: number) => min + (max - min) * random();
  const dice = sides.map((size, index) => {
    const [cell] = cells.splice(Math.floor(random() * cells.length), 1);
    const x = gesture?.origins?.[index]?.x ?? gesture?.x ?? (((cell % columns) + 0.5) / columns - 0.5) * width + between(-0.12, 0.12);
    const y = gesture?.origins?.[index]?.y ?? gesture?.y ?? ((Math.floor(cell / columns) + 0.5) / rows - 0.5) * height + between(-0.12, 0.12);
    const heading = (gesture?.heading ?? Math.atan2(-y, -x) + between(-1.35, 1.35)) + (gesture && sides.length > 1 ? between(-0.2, 0.2) : 0);
    const speed = (gesture?.speed ?? between(21, 31)) * power * (gesture && sides.length > 1 ? between(0.85, 1.15) : 1);
    const shape = getShape(size);
    const body = new Body({
      shape,
      mass: 1,
      position: new Vec3(x, y, between(2.1, 4.3)),
      velocity: new Vec3(speed * Math.cos(heading), speed * Math.sin(heading), between(0.5, 4) * power),
      angularVelocity: new Vec3(between(-13, 13) * spin, between(-13, 13) * spin, between(-8, 8) * spin),
      linearDamping: 0.55,
      angularDamping: 0.57,
      sleepSpeedLimit: 0.45,
      sleepTimeLimit: 0.18,
      material: DIE_SURFACE,
    });
    body.quaternion.setFromEuler(between(0, 2 * Math.PI), between(0, 2 * Math.PI), between(0, 2 * Math.PI));
    world.addBody(body);
    return { body, vertices: shape.vertices };
  });

  const scratch = new Vec3();
  const snapshot = () => dice.map(({ body, vertices }) => readPose(body, vertices, scratch));
  const frames = [snapshot()];
  const extraSteps = Math.ceil(Math.max(0, power - 1, spin - 1) * BOOST_SETTLE_STEPS);
  for (let step = 1; step <= MAX_THROW_STEPS + extraSteps; step += 1) {
    world.step(THROW_STEP_MS / 1000);
    frames.push(snapshot());
    if (step >= MIN_THROW_STEPS && dice.every(({ body }) => body.sleepState === Body.SLEEPING)) break;
  }
  return frames;
}
