import { Object3D, type BufferGeometry, type Texture } from 'three';
import {
  clamp01, easeOut, TAU, type createEffectKit,
} from '../criticalEffect';
import { createRibbons, type Point } from '../ribbons';
import { SMOKE, type Gem } from '../../model/gems';

/** The visible table, in die radii. */
export interface Span {
  width: number;
  height: number;
}

/** Where a piece is, how it is turned, and how large. What is left out does not change. */
export interface Pose {
  x?: number;
  y?: number;
  /** For a piece of a swarm that flies: above where the others are. */
  z?: number;
  turn?: number;
  width?: number;
  height?: number;
  opacity?: number;
}

/** As large as it should be, unless the view is narrower than that. */
export const fitted = (size: number, { width, height }: Span) => Math.min(size, width * 0.97, height * 0.97);

/** No scene is larger than this, in die radii: it plays around the die, and never takes the whole screen. Only an eclipse does. */
export const STAGE = 12.8;
/** By how much a scene made for that size is reduced, when the view is smaller. */
export const stageIn = (span: Span) => fitted(STAGE, span) / STAGE;

/** What a piece does at a time after the landing. Null as long as it is not on stage. */
export type Part = (seconds: number, span: Span) => Pose | null;

interface Look {
  map?: Texture;
  additive?: boolean;
  /** The higher is drawn over the lower. */
  order?: number;
  /** Measured from the middle of the view, instead of from the die. */
  isWide?: boolean;
  /** Above the table. A die at rest is a little under 1.6 high. */
  z?: number;
}

/** How the die moves meanwhile. Turning keeps the same face up. */
export interface DiePose {
  lift: number;
  turn: number;
  x?: number;
  y?: number;
  size?: number;
  /** Its size along each axis of the table, for what is soft. */
  squash?: { x: number; y: number; z: number };
  /** It has left the stage, or something else plays it. */
  isGone?: boolean;
}

/** A blow on the table, and how much it shakes. */
interface Blow {
  at: number;
  shake: number;
}

type Thread = Look & { width: number; taper?: number; color?: number };
/** How much of a line is drawn, and where it is when it is not around the die. */
type Showing = (seconds: number, span: Span) => { drawn: number; opacity?: number; size?: number; turn?: number; x?: number; y?: number };

const HIDDEN = 0.0001;
/** In seconds. Some need a little longer, but the result does not wait for them. */
const USUAL = 3.4;

/** Everything a signature needs: it says who comes on stage and what they do, and the rest follows. */
export function createTheatre(kit: ReturnType<typeof createEffectKit>, body: Object3D, {
  reflections = null, language = '', centre: { x, y } = body.position, gem = SMOKE, renew = () => {},
}: { reflections?: Texture | null; language?: string; centre?: { x: number; y: number }; gem?: Pick<Gem, 'ramp' | 'metal'>; renew?: () => void } = {}) {
  const acts: ((seconds: number, span: Span) => void)[] = [];
  const blows: Blow[] = [];
  let duration = USUAL;
  let dieAt = (seconds: number, _span: Span): DiePose => ({ lift: seconds < 0.75 ? Math.sin((seconds / 0.75) * Math.PI) * 1.9 : 0, turn: TAU * easeOut(seconds / 1.05) });
  const piece = new Object3D();
  const settle = (object: Object3D, { isWide = false, z = 0.04 }: Look) => object.position.set(isWide ? 0 : x, isWide ? 0 : y, z);

  function strokes(lines: Point[][], {
    width, taper = 0, color, ...look
  }: Thread, showAt: Showing) {
    const geometry = createRibbons(lines, width, 0, taper);
    const mesh = kit.addShape(geometry, { ...look, color }, look.order ?? 2);
    settle(mesh, look);
    const { x: left, y: bottom } = mesh.position;
    const steps = lines.reduce((sum, line) => sum + line.length - 1, 0);
    acts.push((seconds, span) => {
      const {
        drawn, opacity = 1, size = 1, turn = 0, x: aside = 0, y: up = 0,
      } = showAt(seconds, span);
      // Two triangles for each step of a line.
      geometry.setDrawRange(0, Math.round(clamp01(drawn) * steps) * 6);
      mesh.position.x = left + aside;
      mesh.position.y = bottom + up;
      mesh.scale.set(size, size, 1);
      mesh.rotation.z = turn;
      Object.assign(mesh.material, { opacity });
    });
  }

  return {
    /** The die itself, and the place where its scene plays. */
    body,
    x,
    y,
    /** The colours of the die and of its numerals, for what comes out of it. */
    gem,
    /** The die looks like it did on its first day. */
    renew,
    /** What polished things reflect: the same studio as the dice. */
    reflections,
    /** That of the page, for the scenes that have something to say. */
    isFrench: language !== 'en',
    lasts(seconds: number) { duration = seconds; },
    get duration() { return duration; },
    /** The die plays its part otherwise than by a leap. */
    lead(part: (seconds: number, span: Span) => DiePose) { dieAt = part; },
    dieAt: (seconds: number, span: Span) => dieAt(seconds, span),
    /** The waves leave from the die at the first of these blows. */
    strike(...given: Blow[]) { blows.push(...given); },
    get firstBlow() { return blows[0]?.at ?? 0; },
    /** By how much the whole table is moved. */
    shakenBy(seconds: number) {
      const force = blows.reduce((sum, { at, shake }) => sum + (seconds > at ? shake * Math.exp(-7 * (seconds - at)) : 0), 0);
      return { x: Math.sin(seconds * 71) * force, y: Math.cos(seconds * 83) * force };
    },
    /** Something of its own kind, which brings what it holds and says what it does. */
    put<T extends Object3D>(object: T, look: Look, held: readonly { dispose: () => void }[], act: (seconds: number, span: Span) => void) {
      kit.addObject(object, look.order ?? 2, held);
      settle(object, look);
      acts.push(act);
      return object;
    },
    /** Many small pieces of one kind. They share their light: one leaves by getting smaller. */
    swarm(count: number, { colors = [0xffffff], ...look }: Look & { colors?: number[] }, partOf: (index: number) => Part, opacityAt: (seconds: number) => number = () => 1) {
      const mesh = kit.addPieces(count, [1, 1], colors, look, look.order ?? 3);
      settle(mesh, look);
      const parts = Array.from({ length: count }, (_, index) => partOf(index));
      acts.push((seconds, span) => {
        parts.forEach((part, index) => {
          const pose = part(seconds, span);
          const { width = 1, height = pose?.width ?? 1 } = pose ?? {};
          piece.position.set(pose?.x ?? 0, pose?.y ?? 0, pose?.z ?? 0);
          piece.rotation.set(0, 0, pose?.turn ?? 0);
          piece.scale.set(pose ? width || HIDDEN : HIDDEN, pose ? height || HIDDEN : HIDDEN, 1);
          piece.updateMatrix();
          mesh.setMatrixAt(index, piece.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
        Object.assign(mesh.material, { opacity: opacityAt(seconds) });
      });
    },
    /** One image, with its own light. */
    sheet({ color, ...look }: Look & { color?: number }, part: Part) {
      const mesh = kit.addSheet({ ...look, color }, look.order ?? 2);
      settle(mesh, look);
      const { x: left, y: bottom } = mesh.position;
      acts.push((seconds, span) => {
        const pose = part(seconds, span);
        mesh.visible = pose !== null && (pose.opacity ?? 1) > 0;
        if (!pose) return;
        const { width = 1, height = width } = pose;
        mesh.position.x = left + (pose.x ?? 0);
        mesh.position.y = bottom + (pose.y ?? 0);
        mesh.rotation.z = pose.turn ?? 0;
        mesh.scale.set(width || HIDDEN, height || HIDDEN, 1);
        Object.assign(mesh.material, { opacity: pose.opacity ?? 1 });
      });
    },
    /** A line drawn from its first point to its last. */
    thread(points: Point[], look: Thread, showAt: Showing) { strokes([points], look, showAt); },
    /** The same, for a hand that lifts its pen between two lines. */
    strokes,
    /** A shape that changes by itself. */
    shape(geometry: BufferGeometry, look: Look & { color?: number }, change: (seconds: number, span: Span) => { opacity: number; color?: [hue: number, saturation: number, lightness: number] }) {
      const mesh = kit.addShape(geometry, look, look.order ?? 2);
      settle(mesh, look);
      // Its points move without its outline being measured again.
      mesh.frustumCulled = false;
      acts.push((seconds, span) => {
        const { opacity, color } = change(seconds, span);
        if (color) mesh.material.color.setHSL(...color);
        Object.assign(mesh.material, { opacity });
      });
    },
    draw(seconds: number, span: Span) {
      acts.forEach((act) => act(seconds, span));
    },
  };
}

export type Theatre = ReturnType<typeof createTheatre>;
/** What a set of dice does for its natural 20. */
export type Triumph = (theatre: Theatre) => void;

/** Thrown from the die: the air slows it down, then its weight takes over. */
export function thrown({
  angle, speed, drag = 1.7, weight = 0,
}: { angle: number; speed: number; drag?: number; weight?: number }, seconds: number) {
  const travel = (speed * (1 - Math.exp(-drag * seconds))) / drag;
  return { x: Math.cos(angle) * travel, y: Math.sin(angle) * travel - weight * seconds ** 2 };
}

/** Grows past its size, and comes back to it. */
export const pop = (progress: number) => {
  const left = clamp01(progress) - 1;
  return progress <= 0 ? 0 : 1 + 2.7 * left ** 3 + 1.7 * left ** 2;
};

/** Evenly around the die, with a little disorder. */
export const around = (index: number, count: number, disorder = 1) => ((index + Math.random() * disorder) / count) * TAU;
