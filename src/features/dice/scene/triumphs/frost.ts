import {
  Color, Float32BufferAttribute, LatheGeometry, Vector2, Vector3,
} from 'three';
import {
  between, easeOut, envelope, TAU,
} from '../criticalEffect';
import { addMist, addShockwave } from './decor';
import { addGlints, paintEmblem } from './props';
import { addSolids, matterOf } from './solids';
import { pop, type Triumph } from './theatre';

/** One needle of ice: where it is rooted, where it points, and when it grows. */
interface Needle {
  angle: number;
  /** How much it stands up from the table. */
  raised: number;
  root: readonly [x: number, y: number];
  long: number;
  wide: number;
  start: number;
}

/** Six branches with their twigs, as a snowflake has, and a bed of shorter needles from which they come. */
function growIce(): Needle[] {
  const at = (angle: number, reach: number) => [Math.cos(angle) * reach, Math.sin(angle) * reach] as const;
  const branches = Array.from({ length: 6 }, (_, branch): Needle[] => {
    const angle = (branch / 6) * TAU + TAU / 12;
    const twig = (reach: number, side: 1 | -1, long: number, start: number): Needle => ({
      angle: angle + side * (TAU / 6), raised: 0.12, root: at(angle, reach), long, wide: 0.15, start,
    });
    return [
      {
        angle, raised: 0.16, root: at(angle, 0.7), long: 3.7, wide: 0.3, start: 0.05,
      },
      ...([1, -1] as const).map((side): Needle => ({
        angle: angle + side * 0.27, raised: 0.4, root: at(angle + side * 0.2, 0.75), long: between(1.7, 2.3), wide: 0.25, start: 0.16,
      })),
      {
        angle: angle + TAU / 12, raised: 0.5, root: at(angle + TAU / 12, 0.8), long: between(1.5, 1.9), wide: 0.3, start: 0.24,
      },
      twig(2.1, 1, 1.35, 0.34), twig(2.1, -1, 1.35, 0.34), twig(3.05, 1, 0.9, 0.46), twig(3.05, -1, 0.9, 0.46),
    ];
  }).flat();
  const bed = Array.from({ length: 16 }, (_, index): Needle => {
    const angle = index * 2.39996;
    return {
      angle: angle + between(-0.2, 0.2), raised: between(0.6, 1.05), root: at(angle, between(0.85, 1.15)), long: between(0.8, 1.35), wide: between(0.16, 0.26), start: between(0.1, 0.4),
    };
  });
  return [...branches, ...bed];
}

/** Ice grows around the die, then it snows. */
export const frost: Triumph = (theatre) => {
  const needles = growIce();
  const [up, heading] = [new Vector3(0, 1, 0), new Vector3()];
  // Clear at the tip, deep at the root. It mostly shows what is around it, as ice does.
  const ice = matterOf(theatre, {
    vertexColors: true, metalness: 0.78, roughness: 0.05, envMapIntensity: 3.1, emissive: 0x0f4f8e, emissiveIntensity: 0.5, flatShading: true, transparent: true, opacity: 0.8,
  });
  const cut = new LatheGeometry([[0, 0], [0.86, 0], [1, 0.08], [0.9, 0.74], [0, 1]].map(([x, y]) => new Vector2(x, y)), 6);
  const [deep, clear, tone] = [new Color(0x3f93d6), new Color(0xf4fcff), new Color()];
  const heights = cut.getAttribute('position');
  cut.setAttribute('color', new Float32BufferAttribute(Array.from({ length: heights.count }, (_, index) => tone.lerpColors(deep, clear, heights.getY(index) ** 0.8).toArray()).flat(), 3));
  addSolids(theatre, needles.length, { geometry: cut, matter: ice }, (index) => {
    const {
      angle, raised, root: [x, y], long, wide, start,
    } = needles[index];
    const flat = Math.cos(raised);
    return (piece, seconds) => {
      // It shoots up, a little too far, and in the end goes back where it came from.
      const grown = pop((seconds - start) / 0.42) * (1 - easeOut((seconds - 2.72 - start * 0.3) / 0.5));
      if (grown < 0.01) return false;
      piece.position.set(x, y, 0.05);
      piece.quaternion.setFromUnitVectors(up, heading.set(Math.cos(angle) * flat, Math.sin(angle) * flat, Math.sin(raised)));
      piece.rotateY(index);
      piece.scale.set(wide * Math.min(1, grown * 1.4), long * grown, wide * Math.min(1, grown * 1.4));
      ice.envMapRotation.set(0.4 * Math.sin(seconds), 0, seconds * 0.8);
      return true;
    };
  });

  addMist(theatre, 7, {
    light: '120 190 240', reach: [1.5, 5.5], from: 0.1, to: 3.3, strength: 0.24,
  });
  addShockwave(theatre, {
    at: 0.34, light: '170 226 255', reach: 26, lasts: 0.8, strength: 0.85,
  });
  // A snowfall in three depths: the closest flakes are the largest, and the fastest.
  const map = paintEmblem('frost', '#ffffff');
  [[190, 0.14, 1.5, 0.6], [100, 0.28, 2.5, 0.85], [34, 0.6, 4.2, 0.9]].forEach(([count, large, fast, shine], depth) => theatre.swarm(count, {
    map, isWide: true, order: 5, z: 1.8 + depth,
  }, (index) => {
    const [side, high, speed, sway, size] = [between(-0.6, 0.6), index / count, fast * between(0.8, 1.25), between(0, TAU), large * between(0.7, 1.3)];
    return (seconds, { width, height }) => {
      const fall = (high * height + seconds * speed) % (height + 1);
      // A gust, in the middle of it.
      const blown = side * width + Math.sin(sway + seconds * 1.7) * 0.5 + (seconds + Math.sin(seconds * 2.2)) * 0.5 * (depth + 1);
      return {
        x: ((((blown + width / 2) % (width + 1)) + width + 1) % (width + 1)) - width / 2, y: height / 2 + 0.5 - fall, turn: sway + seconds * 0.8, width: size,
      };
    };
  }, (seconds) => shine * envelope(seconds, [0.3, 0.9, 2.7, 3.4])));
  addGlints(theatre, 14, { color: '#e8f8ff', reach: [1.4, 4.6] });
};
