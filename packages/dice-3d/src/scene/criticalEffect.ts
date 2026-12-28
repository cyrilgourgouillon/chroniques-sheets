import {
  AdditiveBlending, Color, DoubleSide, InstancedMesh, Mesh, MeshBasicMaterial, NormalBlending, PlaneGeometry,
  type Blending, type BufferGeometry, type Object3D, type Scene, type Texture,
} from 'three';
import { tinted } from './tinted';

/** The visible table in pixels, and the size of one die radius. */
export interface EffectView {
  width: number;
  height: number;
  unit: number;
  /** How much of the height the result takes, in pixels: under the scene, or over it when it is negative. */
  card?: number;
}

export interface CriticalEffect {
  /** Draws the effect at a time after the landing. Returns false once there is nothing left to animate. */
  draw: (seconds: number, view: EffectView) => boolean;
  destroy: () => void;
}

export const TAU = Math.PI * 2;
export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
export const easeOut = (progress: number) => 1 - (1 - clamp01(progress)) ** 3;
/** Rises between `from` and `to`, holds, then falls between `leave` and `end`. */
export const envelope = (time: number, [from, to, leave, end]: [number, number, number, number]) => (
  clamp01((time - from) / (to - from)) * (1 - clamp01((time - leave) / (end - leave)))
);
export const between = (min: number, max: number) => min + (max - min) * Math.random();

interface Paint {
  color?: number;
  map?: Texture | null;
  additive?: boolean;
  opacity?: number;
}

/** Everything one effect adds to the scene, released together. */
export function createEffectKit(scene: Scene) {
  const objects: Object3D[] = [];
  const disposables: { dispose: () => void }[] = [];
  const createMaterial = ({
    color = 0xffffff, map = null, additive = false, opacity = 1,
  }: Paint) => {
    const blending: Blending = additive ? AdditiveBlending : NormalBlending;
    const material = tinted(new MeshBasicMaterial({
      color, map, blending, opacity, transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false,
    }));
    disposables.push(material);
    if (map) disposables.push(map);
    return material;
  };
  const place = <T extends Object3D>(object: T, order: number) => {
    // Light adds up in this order, and the confetti falls over it.
    Object.assign(object, { renderOrder: order });
    objects.push(object);
    scene.add(object);
    return object;
  };

  return {
    /** Anything else, with what it holds of the graphics card. */
    addObject<T extends Object3D>(object: T, order: number, held: readonly { dispose: () => void }[]) {
      disposables.push(...held);
      return place(object, order);
    },
    /** A flat image lying on the table. */
    addSheet(paint: Paint, order: number) {
      const geometry = new PlaneGeometry(1, 1);
      disposables.push(geometry);
      return place(new Mesh(geometry, createMaterial(paint)), order);
    },
    addShape(geometry: BufferGeometry, paint: Paint, order: number) {
      disposables.push(geometry);
      return place(new Mesh(geometry, createMaterial(paint)), order);
    },
    /** Many identical pieces moving on their own. */
    addPieces(count: number, [width, height]: [number, number], colors: number[], paint: Paint, order: number) {
      const geometry = new PlaneGeometry(width, height);
      disposables.push(geometry);
      const mesh = new InstancedMesh(geometry, createMaterial(paint), count);
      const tint = new Color();
      for (let index = 0; index < count; index += 1) mesh.setColorAt(index, tint.set(colors[index % colors.length]));
      mesh.frustumCulled = false;
      disposables.push(mesh);
      return place(mesh, order);
    },
    /** Brings everything on stage at once, or keeps it behind the curtain. */
    show(isShown: boolean) {
      objects.forEach((object) => Object.assign(object, { visible: isShown }));
    },
    destroy() {
      objects.forEach((object) => object.removeFromParent());
      disposables.forEach((item) => item.dispose());
    },
  };
}
