/** The corners of a body around its middle, turning the way that a clock does. Down is positive, as on the screen. */
export interface Point {
  x: number;
  y: number;
}

export interface Body {
  corners: readonly Point[];
  /** Out of each side, from a corner to the next one. */
  normals: readonly Point[];
  /** How far it reaches around its middle. */
  reach: number;
  x: number;
  y: number;
  angle: number;
  vx: number;
  vy: number;
  spin: number;
  /** Both are 0 for what nothing can move. */
  inverseMass: number;
  inverseInertia: number;
  /** Where its corners are, once it is turned. Kept from one step to the next. */
  outline: Point[];
  facing: Point[];
}

/** A corner of one against a side of the other. */
interface Touch {
  key: number;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  gap: number;
  /** What it has given so far: apart, and along. The next step starts from there, which is what keeps a tower still. */
  push: number;
  rub: number;
  pushMass: number;
  rubMass: number;
}

export interface Contact {
  a: Body;
  b: Body;
  /** From the first to the second. */
  nx: number;
  ny: number;
  /** One of them cannot give way. */
  isFirm: boolean;
  touches: Touch[];
}

export interface World {
  bodies: Body[];
  contacts: Contact[];
}

export const STEP = 1 / 120;
const SUBSTEPS = 5;
const MOMENT = STEP / SUBSTEPS;
export const GRAVITY = 620;
const FRICTION = 0.62;
/** Bodies this close are told of each other, before they touch. In pixels. */
const MARGIN = 0.6;
/** How fast two bodies found one in the other are moved apart, at most. */
const APART_SPEED = 60;
/** Under these, what moves is called back to rest: a tower holds its breath, it does not creep. */
const [CALM_SPEED, CALM_SPIN, CALM] = [2.4, 0.05, 0.86];
const AIR = 0.999;

const turned = ({ x, y }: Point, cos: number, sin: number): Point => ({ x: x * cos - y * sin, y: x * sin + y * cos });

/** Works out where its corners are. */
function place(body: Body) {
  const state = body;
  const [cos, sin] = [Math.cos(body.angle), Math.sin(body.angle)];
  state.outline = body.corners.map((corner) => {
    const { x, y } = turned(corner, cos, sin);
    return { x: x + body.x, y: y + body.y };
  });
  state.facing = body.normals.map((normal) => turned(normal, cos, sin));
}

/** Of a shape whose middle is where it is heaviest. `density` is 0 for what does not move. */
export function createBody(shape: readonly Point[], x: number, y: number, { angle = 0, density = 1 } = {}): Body {
  let [area, middleX, middleY] = [0, 0, 0];
  shape.forEach((from, index) => {
    const to = shape[(index + 1) % shape.length];
    const cross = from.x * to.y - to.x * from.y;
    area += cross / 2;
    middleX += ((from.x + to.x) * cross) / 6;
    middleY += ((from.y + to.y) * cross) / 6;
  });
  const corners = shape.map((corner) => ({ x: corner.x - middleX / area, y: corner.y - middleY / area }));
  let inertia = 0;
  const normals = corners.map((from, index) => {
    const to = corners[(index + 1) % corners.length];
    inertia += ((from.x * to.y - to.x * from.y) * (from.x ** 2 + from.x * to.x + to.x ** 2 + from.y ** 2 + from.y * to.y + to.y ** 2)) / 12;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    return { x: (to.y - from.y) / length, y: (from.x - to.x) / length };
  });
  const body: Body = {
    corners,
    normals,
    reach: Math.max(...corners.map((corner) => Math.hypot(corner.x, corner.y))),
    x,
    y,
    angle,
    vx: 0,
    vy: 0,
    spin: 0,
    inverseMass: density ? 1 / (area * density) : 0,
    inverseInertia: density ? 1 / (inertia * density) : 0,
    outline: [],
    facing: [],
  };
  place(body);
  return body;
}

/** The side of one from which the other is the furthest, and by how much. Under 0, they overlap. */
function widestGap(from: Body, to: Body) {
  let [gap, side] = [-Infinity, 0];
  from.outline.forEach((corner, index) => {
    const normal = from.facing[index];
    let nearest = Infinity;
    to.outline.forEach(({ x, y }) => { nearest = Math.min(nearest, (x - corner.x) * normal.x + (y - corner.y) * normal.y); });
    if (nearest > gap) [gap, side] = [nearest, index];
  });
  return { gap, side };
}

/** Where two bodies touch, in two points at most: enough for one to stand on the other. */
export function meet(a: Body, b: Body, before?: Contact): Contact | null {
  if (Math.hypot(b.x - a.x, b.y - a.y) > a.reach + b.reach + MARGIN) return null;
  const ofA = widestGap(a, b);
  if (ofA.gap > MARGIN) return null;
  const ofB = widestGap(b, a);
  if (ofB.gap > MARGIN) return null;
  // The side of the first is preferred: two sides that are as good as each other would take turns, and the tower would shiver.
  const isSwapped = ofB.gap > ofA.gap + 0.08;
  const [flat, other, { side }] = isSwapped ? [b, a, ofB] : [a, b, ofA];
  const normal = flat.facing[side];
  const from = flat.outline[side];
  const to = flat.outline[(side + 1) % flat.outline.length];
  let opposite = 0;
  other.facing.forEach(({ x, y }, index) => { if (x * normal.x + y * normal.y < other.facing[opposite].x * normal.x + other.facing[opposite].y * normal.y) opposite = index; });
  const ends = [other.outline[opposite], other.outline[(opposite + 1) % other.outline.length]];
  // Only what stands over the side counts.
  const along = { x: -normal.y, y: normal.x };
  const reachOf = ({ x, y }: Point) => x * along.x + y * along.y;
  const [first, last] = [reachOf(from), reachOf(to)];
  const [start, finish] = ends.map(reachOf);
  const cut = (at: number): Point => {
    const share = finish === start ? 0 : (at - start) / (finish - start);
    return { x: ends[0].x + (ends[1].x - ends[0].x) * share, y: ends[0].y + (ends[1].y - ends[0].y) * share };
  };
  const within = (at: number) => Math.min(Math.max(first, last), Math.max(Math.min(first, last), at));
  if (Math.max(start, finish) < Math.min(first, last) || Math.min(start, finish) > Math.max(first, last)) return null;
  const isFirm = !a.inverseMass || !b.inverseMass;
  const [nx, ny] = isSwapped ? [-normal.x, -normal.y] : [normal.x, normal.y];
  const touches = [start, finish].flatMap((at, end): Touch[] => {
    const { x, y } = cut(within(at));
    const gap = (x - from.x) * normal.x + (y - from.y) * normal.y;
    if (gap > MARGIN) return [];
    const key = Number(isSwapped) + 2 * (end + 2 * (side + 16 * opposite));
    const known = before?.touches.find((touch) => touch.key === key);
    const [middleX, middleY] = [x - (normal.x * gap) / 2, y - (normal.y * gap) / 2];
    const [ax, ay, bx, by] = [middleX - a.x, middleY - a.y, middleX - b.x, middleY - b.y];
    const massAlong = (dx: number, dy: number) => 1 / (a.inverseMass + b.inverseMass + a.inverseInertia * (ax * dy - ay * dx) ** 2 + b.inverseInertia * (bx * dy - by * dx) ** 2);
    return [{
      key, ax, ay, bx, by, gap, push: known?.push ?? 0, rub: known?.rub ?? 0, pushMass: massAlong(nx, ny), rubMass: massAlong(-ny, nx),
    }];
  });
  return touches.length ? {
    a, b, nx, ny, isFirm, touches,
  } : null;
}

/** Gives a body and its neighbour the same shove, each its own way. */
function shove({ a, b }: Contact, touch: Touch, x: number, y: number) {
  Object.assign(a, { vx: a.vx - x * a.inverseMass, vy: a.vy - y * a.inverseMass, spin: a.spin - (touch.ax * y - touch.ay * x) * a.inverseInertia });
  Object.assign(b, { vx: b.vx + x * b.inverseMass, vy: b.vy + y * b.inverseMass, spin: b.spin + (touch.bx * y - touch.by * x) * b.inverseInertia });
}

/** A contact is a very stiff spring, that does not bounce. */
function springOf(hertz: number) {
  const pace = 2 * Math.PI * hertz;
  const damped = 20 + MOMENT * pace;
  const stiff = MOMENT * pace * damped;
  return { rate: pace / damped, mass: stiff / (1 + stiff), give: 1 / (1 + stiff) };
}
const [SOFT, FIRM] = [springOf(60), springOf(120)];

/** `moved` tells how far each body has gone since the contact was found. */
function solve(contacts: readonly Contact[], moved: ReadonlyMap<Body, Point & { angle: number }>, isPushing: boolean) {
  contacts.forEach((contact) => {
    const {
      a, b, nx, ny, isFirm, touches,
    } = contact;
    const spring = isFirm ? FIRM : SOFT;
    const [ofA, ofB] = [moved.get(a), moved.get(b)];
    touches.forEach((touch) => {
      const state = touch;
      const {
        ax, ay, bx, by,
      } = touch;
      // A small turn moves a point sideways, by as much as it is far.
      const goneX = (ofB ? ofB.x - ofB.angle * by : 0) - (ofA ? ofA.x - ofA.angle * ay : 0);
      const goneY = (ofB ? ofB.y + ofB.angle * bx : 0) - (ofA ? ofA.y + ofA.angle * ax : 0);
      const gap = touch.gap + goneX * nx + goneY * ny;
      let [bias, mass, give] = [0, 1, 0];
      if (gap > 0) bias = gap / MOMENT;
      else if (isPushing) [bias, mass, give] = [Math.max(spring.rate * gap, -APART_SPEED), spring.mass, spring.give];
      const speed = (b.vx - b.spin * by - a.vx + a.spin * ay) * nx + (b.vy + b.spin * bx - a.vy - a.spin * ax) * ny;
      const push = Math.max(0, touch.push - touch.pushMass * mass * (speed + bias) - give * touch.push);
      shove(contact, touch, nx * (push - touch.push), ny * (push - touch.push));
      state.push = push;
    });
    touches.forEach((touch) => {
      const state = touch;
      const {
        ax, ay, bx, by,
      } = touch;
      const speed = (b.vx - b.spin * by - a.vx + a.spin * ay) * -ny + (b.vy + b.spin * bx - a.vy - a.spin * ax) * nx;
      const most = FRICTION * touch.push;
      const rub = Math.max(-most, Math.min(most, touch.rub - touch.rubMass * speed));
      shove(contact, touch, -ny * (rub - touch.rub), nx * (rub - touch.rub));
      state.rub = rub;
    });
  });
}

/** `guide` steers what a hand holds, many times in a step: it is held like the rest is, and may bump into it. */
export function step(world: World, guide?: (moment: number) => void, isHeld: (body: Body) => boolean = () => false) {
  const state = world;
  const { bodies } = world;
  const before = new Map<Body, Contact[]>();
  world.contacts.forEach((contact) => before.set(contact.a, [...before.get(contact.a) ?? [], contact]));
  state.contacts = [];
  bodies.forEach((a, index) => {
    for (let other = index + 1; other < bodies.length; other += 1) {
      const b = bodies[other];
      const contact = a.inverseMass || b.inverseMass ? meet(a, b, before.get(a)?.find((known) => known.b === b)) : null;
      if (contact) state.contacts.push(contact);
    }
  });
  const moving = bodies.filter(({ inverseMass, vx, vy }) => inverseMass || vx || vy);
  const moved = new Map(moving.map((body) => [body, { x: 0, y: 0, angle: 0 }]));
  for (let count = 0; count < SUBSTEPS; count += 1) {
    moving.forEach((body) => { if (body.inverseMass && !isHeld(body)) Object.assign(body, { vy: body.vy + GRAVITY * MOMENT }); });
    guide?.(MOMENT);
    state.contacts.forEach((contact) => contact.touches.forEach((touch) => shove(contact, touch, contact.nx * touch.push - contact.ny * touch.rub, contact.ny * touch.push + contact.nx * touch.rub)));
    solve(state.contacts, moved, true);
    moving.forEach((body) => {
      const gone = moved.get(body);
      if (gone) Object.assign(gone, { x: gone.x + body.vx * MOMENT, y: gone.y + body.vy * MOMENT, angle: gone.angle + body.spin * MOMENT });
    });
    solve(state.contacts, moved, false);
  }
  moving.forEach((body) => {
    const gone = moved.get(body);
    if (!gone) return;
    const isCalm = body.inverseMass > 0 && !isHeld(body) && Math.hypot(body.vx, body.vy) < CALM_SPEED && Math.abs(body.spin) < CALM_SPIN;
    const kept = isCalm ? CALM : AIR;
    const { vx, vy, spin } = body;
    Object.assign(body, {
      x: body.x + gone.x, y: body.y + gone.y, angle: body.angle + gone.angle, vx: vx * kept, vy: vy * kept, spin: spin * kept,
    });
    place(body);
  });
}
