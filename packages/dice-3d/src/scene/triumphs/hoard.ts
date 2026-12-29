import {
  Color, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, Matrix4, NoColorSpace, RingGeometry, Shape, SphereGeometry, Vector2, Vector3, type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { between, clamp01, TAU } from '../criticalEffect';
import { EMBLEMS } from '../emblems';
import { paintTexture } from '../textures';

/** From the die to the last coins, in die radii. */
export const HEAP = { near: 1.05, far: 4.5 };
/** Hardly more on some sides than on others: any deeper, and a hollow in the outline looks like a wall that stops the coins. */
export const spreadAt = (angle: number) => 1 + 0.02 * Math.sin(angle * 3 + 0.8) + 0.007 * Math.sin(angle * 5 + 2.6);
/** Nobody has tidied it: how far each coin is from where it should have stopped. */
export const untidy = () => between(-0.24, 0.24);
/** How high the gold is piled up, this far from the die. It leaves its place to the die, and thins out at the edge. */
export const heightAt = (away: number) => 0.92 * clamp01((away - 0.7) / 0.7) * (1 - clamp01((away - 1.5) / 2.9) ** 1.3);

const turned = (segments: number, ...profile: [x: number, y: number][]) => new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), segments);

/** A coin lying flat, a unit in radius. There are many of them: it is no more than a disc, and the stamp does the rest. */
export function createCoin() {
  const coin = new CylinderGeometry(1, 1, 0.17, 16);
  // The die was struck from above: each point takes what the stamp has over it.
  const [points, uvs] = [coin.getAttribute('position'), coin.getAttribute('uv')];
  for (let point = 0; point < points.count; point += 1) uvs.setXY(point, points.getX(point) / 2 + 0.5, points.getZ(point) / 2 + 0.5);
  return coin;
}

/** What the coins were struck with: the crown of the hoard, in a ring of pearls, inside a rim. The paler, the higher. */
export function paintStamp() {
  const stamp = paintTexture(256, (context, radius) => {
    context.fillStyle = '#3a3a3a';
    context.fillRect(-radius, -radius, radius * 2, radius * 2);
    context.strokeStyle = '#ffffff';
    context.lineWidth = radius * 0.15;
    context.beginPath();
    context.arc(0, 0, radius * 0.93, 0, TAU);
    context.stroke();
    context.fillStyle = '#c8c8c8';
    for (let pearl = 0; pearl < 40; pearl += 1) {
      context.beginPath();
      context.arc(Math.cos((pearl / 40) * TAU) * radius * 0.7, Math.sin((pearl / 40) * TAU) * radius * 0.7, radius * 0.032, 0, TAU);
      context.fill();
    }
    context.scale(radius / 44, radius / 44);
    context.translate(-24, -25);
    context.fillStyle = '#ffffff';
    context.fill(new Path2D(EMBLEMS.dragon.path), 'evenodd');
  });
  stamp.colorSpace = NoColorSpace;
  return stamp;
}

/** Everything under the coins that are really there: hundreds of others, painted from the lowest to the highest. */
export const paintHeap = () => paintTexture(1024, (context, radius) => {
  const share = radius / HEAP.far;
  for (let coin = 0; coin < 1500; coin += 1) {
    const depth = coin / 1500;
    const angle = Math.random() * TAU;
    const away = (HEAP.near * 0.8 + (HEAP.far * 0.86 - HEAP.near * 0.8 - 0.3) * Math.random() ** 0.72) * spreadAt(angle) + untidy() * 0.7;
    const size = between(0.27, 0.38) * share;
    // The last ones, at the edge, lie on the table.
    context.save();
    context.translate(Math.cos(angle) * away * share, Math.sin(angle) * away * share);
    context.rotate(Math.random() * TAU);
    context.scale(1, between(0.62, 1));
    context.fillStyle = 'rgb(38 14 2 / 0.5)';
    context.beginPath();
    context.arc(size * 0.1, size * 0.14, size * 1.06, 0, TAU);
    context.fill();
    const tone = (light: number) => `rgb(${Math.round(255 * light)} ${Math.round(160 * light)} ${Math.round(34 * light)})`;
    const shine = (0.2 + depth * 0.46) * between(0.66, 1.3);
    const face = context.createLinearGradient(-size, -size, size, size);
    face.addColorStop(0, tone(Math.min(1, shine * 1.5)));
    face.addColorStop(0.5, tone(shine));
    face.addColorStop(1, tone(shine * 0.55));
    context.fillStyle = tone(shine * 0.42);
    context.beginPath();
    context.arc(0, 0, size, 0, TAU);
    context.fill();
    context.fillStyle = face;
    context.beginPath();
    context.arc(-size * 0.03, -size * 0.04, size * 0.92, 0, TAU);
    context.fill();
    context.strokeStyle = tone(shine * 0.5);
    context.lineWidth = size * 0.07;
    context.beginPath();
    context.arc(0, 0, size * 0.68, 0, TAU);
    context.stroke();
    context.restore();
  }
});

/** The ground of the heap, hollow in the middle, where the die lies. */
export function createMound() {
  const mound = new RingGeometry(HEAP.near * 0.72, HEAP.far, 72, 14);
  const [points, uvs] = [mound.getAttribute('position'), mound.getAttribute('uv')];
  for (let point = 0; point < points.count; point += 1) {
    const [x, y] = [points.getX(point), points.getY(point)];
    points.setZ(point, heightAt(Math.hypot(x, y)) * 0.9);
    uvs.setXY(point, x / HEAP.far / 2 + 0.5, y / HEAP.far / 2 + 0.5);
  }
  return mound;
}

/** A cut stone, its table up: three rows of facets, and each of them is flat. */
export function createJewel() {
  const cut = turned(8, [0, -0.72], [1, -0.04], [1, 0.05], [0.84, 0.24], [0.56, 0.37], [0, 0.37]).toNonIndexed();
  cut.computeVertexNormals();
  const tones = Array.from({ length: cut.getAttribute('position').count / 3 }, () => between(0.55, 1.9));
  return cut.setAttribute('color', new Float32BufferAttribute(tones.flatMap((tone) => Array.from({ length: 9 }, () => tone)), 3));
}

/** The same shape, all of one colour, ready to be joined to others. */
export const colored = (geometry: BufferGeometry, hex: number) => {
  const plain = geometry.index ? geometry.toNonIndexed() : geometry;
  const color = new Color(hex).toArray();
  return plain.setAttribute('color', new Float32BufferAttribute(Array.from({ length: plain.getAttribute('position').count }, () => color).flat(), 3));
};

/** One of the points of the crown: a lily, flat, its foot on the ground. */
function createLily() {
  const lily = new Shape();
  lily.moveTo(-0.24, 0);
  lily.bezierCurveTo(-0.16, 0.16, -0.1, 0.2, -0.11, 0.36);
  lily.bezierCurveTo(-0.24, 0.28, -0.4, 0.4, -0.33, 0.55);
  lily.bezierCurveTo(-0.27, 0.65, -0.17, 0.6, -0.15, 0.53);
  lily.bezierCurveTo(-0.17, 0.72, -0.06, 0.86, 0, 1);
  lily.bezierCurveTo(0.06, 0.86, 0.17, 0.72, 0.15, 0.53);
  lily.bezierCurveTo(0.17, 0.6, 0.27, 0.65, 0.33, 0.55);
  lily.bezierCurveTo(0.4, 0.4, 0.24, 0.28, 0.11, 0.36);
  lily.bezierCurveTo(0.1, 0.2, 0.16, 0.16, 0.24, 0);
  return new ExtrudeGeometry(lily, {
    depth: 0.05, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.04, bevelSegments: 1, curveSegments: 4,
  });
}

/** Where the points stand, and how large they are: a great one, a small one. */
const POINTS = Array.from({ length: 10 }, (_, index) => ({ angle: (index / 10) * TAU + TAU / 4, size: index % 2 ? 0.95 : 1.5 }));
const [GOLD, PEARL] = [0xffb52e, 0xfff6ea];
/** They lean outwards, so that they are seen from above. */
const LEAN = 0.5;

/** A crown wide enough for the die, seen from above. Its stones are set apart, since they are not of gold. */
export function createCrown() {
  const parts = [
    colored(turned(48, [1.24, -0.2], [1.5, -0.27], [1.62, -0.2], [1.52, -0.1], [1.5, 0.08], [1.6, 0.17], [1.5, 0.26], [1.27, 0.2], [1.2, 0], [1.24, -0.2]).rotateX(Math.PI / 2), GOLD),
  ];
  const settings: { place: Vector3; size: number }[] = [];
  POINTS.forEach(({ angle, size }) => {
    const out = new Vector3(Math.cos(angle), Math.sin(angle), 0);
    const along = new Vector3(-Math.sin(angle), Math.cos(angle), 0);
    const up = out.clone().multiplyScalar(Math.cos(LEAN)).add(new Vector3(0, 0, Math.sin(LEAN)));
    const face = new Vector3().crossVectors(along, up).multiplyScalar(-1);
    const foot = out.clone().multiplyScalar(1.48).setZ(0.14);
    const placed = new Matrix4().makeBasis(along.clone().multiplyScalar(-1), up, face).scale(new Vector3(size, size, 1)).setPosition(foot);
    parts.push(colored(createLily().applyMatrix4(placed), GOLD));
    const tip = foot.clone().addScaledVector(up, size * 1.06);
    parts.push(colored(new SphereGeometry(0.095 * size, 8, 6).translate(tip.x, tip.y, tip.z), PEARL));
    settings.push({ place: foot.clone().addScaledVector(up, size * 0.44).addScaledVector(face, 0.1), size: 0.15 * size });
  });
  return { gold: mergeGeometries(parts), settings };
}
