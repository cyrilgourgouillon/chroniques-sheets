import {
  Mesh, Vector3, type Object3D, type Quaternion,
} from 'three';
import { TAU } from './criticalEffect';
import type { Point } from './ribbons';

/** How far something goes from its middle, in each direction, as it is seen from above. */
export type Reach = (angle: number) => number;

/** The outline of a die in a given pose, as a line stretched around it: what is left of it against the light. */
export function silhouetteOf(body: Object3D, pose: Quaternion, size = 1): Reach {
  const skin = body.children.find((child): child is Mesh => child instanceof Mesh);
  if (!skin) return () => size;
  const places = skin.geometry.getAttribute('position');
  const turned = pose.clone().multiply(skin.quaternion);
  const [corner, points] = [new Vector3(), new Map<string, Point>()];
  for (let index = 0; index < places.count; index += 1) {
    const { x, y } = corner.fromBufferAttribute(places, index).applyQuaternion(turned).multiplyScalar(size);
    points.set(`${x.toFixed(3)} ${y.toFixed(3)}`, [x, y]);
  }
  // For each direction, the point that goes the furthest: the sides of the outline are where it changes.
  const directions = 720;
  const sides = Array.from({ length: directions }, (_, index) => {
    const angle = (index / directions) * TAU;
    const [across, up] = [Math.cos(angle), Math.sin(angle)];
    let away = 0;
    points.forEach(([x, y]) => { away = Math.max(away, x * across + y * up); });
    return { angle, away };
  });
  return (angle) => sides.reduce((least, side) => {
    const facing = Math.cos(angle - side.angle);
    return facing > 0.01 ? Math.min(least, side.away / facing) : least;
  }, Infinity);
}

/** The same outline, as a line that comes back to where it started. */
export const outlineOf = (reach: Reach, corners = 180): Point[] => Array.from({ length: corners + 1 }, (_, index) => {
  const angle = (index / corners) * TAU;
  const away = reach(angle);
  return [Math.cos(angle) * away, Math.sin(angle) * away];
});
