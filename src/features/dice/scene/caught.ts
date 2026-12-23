import {
  BoxGeometry, Color, ConeGeometry, CylinderGeometry, Euler, Matrix4, Quaternion, SphereGeometry, TorusGeometry, Vector3, type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { colored, createJewel } from './triumphs/hoard';

const [GOLD, OLD_GOLD, STEEL, IVORY, LEATHER] = [0xffc83a, 0xc97f12, 0xe4ecf6, 0xfff3d8, 0x7a4526];

/** What adventurers carry, and what is left of them. Each thing is about one long, from the bottom to the top. */
export const THINGS = {
  coin: () => mergeGeometries([
    colored(new CylinderGeometry(0.44, 0.44, 0.12, 20).rotateX(Math.PI / 2), OLD_GOLD),
    colored(new CylinderGeometry(0.33, 0.33, 0.16, 20).rotateX(Math.PI / 2), GOLD),
  ]),
  bone: () => mergeGeometries([
    colored(new CylinderGeometry(0.09, 0.09, 0.74, 8), IVORY),
    ...[-1, 1].flatMap((end) => [-1, 1].map((side) => colored(new SphereGeometry(0.145, 8, 6).translate(side * 0.1, end * 0.38, 0), IVORY))),
  ]),
  key: () => mergeGeometries([
    colored(new TorusGeometry(0.17, 0.06, 6, 14).translate(0, 0.3, 0), GOLD),
    colored(new CylinderGeometry(0.055, 0.055, 0.66, 8).translate(0, -0.18, 0), GOLD),
    ...[-0.46, -0.28].map((y) => colored(new BoxGeometry(0.2, 0.09, 0.08).translate(0.1, y, 0), GOLD)),
  ]),
  sword: () => mergeGeometries([
    colored(new BoxGeometry(0.13, 0.56, 0.05).translate(0, 0.12, 0), STEEL),
    colored(new ConeGeometry(0.092, 0.16, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.4).translate(0, 0.48, 0), STEEL),
    colored(new BoxGeometry(0.42, 0.08, 0.1).translate(0, -0.18, 0), GOLD),
    colored(new CylinderGeometry(0.05, 0.05, 0.22, 6).translate(0, -0.31, 0), LEATHER),
    colored(new SphereGeometry(0.075, 8, 6).translate(0, -0.45, 0), GOLD),
  ]),
  /** A cut stone. Its facets keep their own light. */
  jewel: (hex = 0xffffff) => {
    const [stone, tint] = [createJewel().scale(0.46, 0.46, 0.46), new Color(hex)];
    const colors = stone.getAttribute('color');
    for (let point = 0; point < colors.count; point += 1) colors.setXYZ(point, colors.getX(point) * tint.r, colors.getX(point) * tint.g, colors.getX(point) * tint.b);
    return stone;
  },
} as const;

interface Swallowed {
  thing: keyof typeof THINGS;
  /** From the middle of the die, for a die whose sides are at a distance of 1. */
  at: [x: number, y: number, z: number];
  turned: [x: number, y: number, z: number];
  size: number;
}

/** What each die has swallowed. A percentile pair shares the same meal. */
const MEALS: Partial<Record<number, readonly Swallowed[]>> = {
  4: [{
    thing: 'coin', at: [0, 0.1, 0], turned: [0.7, 0.4, 0], size: 1.3,
  }],
  6: [{
    thing: 'bone', at: [0.05, 0, 0], turned: [0.35, 0.5, 0.8], size: 1.95,
  }],
  8: [{
    thing: 'coin', at: [0.36, 0.3, 0.1], turned: [0.4, 0.6, 0], size: 1.2,
  }, {
    thing: 'coin', at: [-0.42, -0.36, -0.1], turned: [-0.5, 0.3, 0], size: 1,
  }],
  10: [{
    thing: 'key', at: [0, 0, 0], turned: [0.3, 0.4, 0.9], size: 1.85,
  }],
  12: [{
    thing: 'sword', at: [0, 0, 0], turned: [0.3, 0.3, -0.8], size: 1.95,
  }],
  20: [{
    thing: 'jewel', at: [0.42, 0.34, 0.1], turned: [0.3, 0.5, 0], size: 1.1,
  }, {
    thing: 'bone', at: [-0.36, -0.34, 0], turned: [0.3, -0.3, 0.9], size: 1.35,
  }],
};

const [place, turn, stretch] = [new Vector3(), new Quaternion(), new Vector3()];

/** Everything that a die of jelly has swallowed, in one solid. `reach` is how far its sides are from its middle, and `tint` the colour of the stone. */
export function createCaught(sides: number, reach: number, tint?: string) {
  return mergeGeometries((MEALS[sides] ?? MEALS[8] ?? []).map(({
    thing, at, turned, size: long,
  }) => THINGS[thing](new Color(tint).getHex()).applyMatrix4(new Matrix4().compose(place.set(...at).multiplyScalar(reach), turn.setFromEuler(new Euler(...turned)), stretch.setScalar(long * reach)))));
}
