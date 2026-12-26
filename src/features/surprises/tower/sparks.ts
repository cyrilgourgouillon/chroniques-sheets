import type { Object3D } from 'three';
import { addGrains, type Speck } from '@/features/dice/scene/triumphs/grains';
import type { Point } from './physics';
import { RADIUS } from './shapes';

/** How many for a die that is put down, and for how long. Hardly more than what a match gives. */
const [COUNT, LASTS] = [14, 0.7];
/** Warm, whatever the dice are made of. The die gives its own colour to the others. */
const GOLD = 0xffd98a;

/** Thrown aside, they slow down at once, then fall. */
const FLIGHT = /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  float left = 1. - age / own.w, held = exp(-age * 6.);
  if (left <= 0.) { size = 0.; return; }
  at.xy += own.xy * (1. - held) / 6. - vec2(0., 2.6 * age * age);
  trail = (own.xy * held - vec2(0., 5.2 * age)) * .03;
  size *= .5 + .5 * left;
  light = vec4(vec3(2.4 * left), 0.);
}`;

/** They do not mind the size of the table. */
const NOWHERE = { width: 0, height: 0 };

const between = (from: number, to: number) => from + (to - from) * Math.random();

/** From where a die has touched what is under it, on both sides. In die radii, upwards being over 0. */
export function specksOf(touched: readonly Point[], color: string): Speck[] {
  const [left, right] = [Math.min(...touched.map(({ x }) => x)), Math.max(...touched.map(({ x }) => x))];
  const row = touched.reduce((sum, { y }) => sum + y, 0) / touched.length;
  const own = Number.parseInt(color.slice(1), 16);
  return Array.from({ length: COUNT }, (_, index) => {
    const side = index % 2 ? 1 : -1;
    const climb = between(0.1, 1.1);
    const speed = between(3.5, 9);
    return {
      from: [(side > 0 ? right : left) / RADIUS, -row / RADIUS, 0],
      start: 0,
      own: [side * Math.cos(climb) * speed, Math.sin(climb) * speed, 0, between(0.5, 1) * LASTS],
      tone: index % 3 && Number.isFinite(own) ? own : GOLD,
      size: between(0.1, 0.19),
    };
  });
}

/** A handful of sparks. Gives back what draws them at a time in seconds, false once they are out. */
export function addSparks(scene: Object3D, specks: readonly Speck[]) {
  let sparks: Object3D | undefined;
  let play: (seconds: number) => void = () => {};
  const owned: { dispose: () => void }[] = [];
  addGrains({
    put(object, { order = 0 }, resources, draw) {
      sparks = object;
      Object.assign(object, { renderOrder: order });
      owned.push(...resources);
      play = (seconds) => draw(seconds, NOWHERE);
      scene.add(object);
      return object;
    },
  }, specks, { flight: FLIGHT, until: LASTS });
  return {
    draw(seconds: number, { y, z, size }: { y: number; z: number; size: number }) {
      sparks?.position.set(0, y, z);
      sparks?.scale.setScalar(size);
      play(seconds);
      return seconds < LASTS;
    },
    destroy() {
      sparks?.removeFromParent();
      owned.forEach((resource) => resource.dispose());
    },
  };
}
