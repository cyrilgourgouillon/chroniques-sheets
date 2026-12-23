import { BufferGeometry, Float32BufferAttribute } from 'three';
import { between } from './criticalEffect';
import { paintTexture } from './textures';

export type Point = [x: number, y: number];

/** A broken line from one point to another. */
export function jaggedLine([fromX, fromY]: Point, [toX, toY]: Point, steps: number, spread: number): Point[] {
  const length = Math.hypot(toX - fromX, toY - fromY);
  const [acrossX, acrossY] = [-(toY - fromY) / length, (toX - fromX) / length];
  return Array.from({ length: steps + 1 }, (_, step) => {
    const progress = step / steps;
    const offset = step === 0 || step === steps ? 0 : between(-spread, spread);
    return [fromX + (toX - fromX) * progress + acrossX * offset, fromY + (toY - fromY) * progress + acrossY * offset];
  });
}

/** Ribbons along several lines, thinner towards their end by this share. The texture runs across them. */
export function createRibbons(lines: Point[][], width: number, height: number, taper = 0.8) {
  const positions: number[] = [];
  const uvs: number[] = [];
  lines.forEach((line) => {
    // Neighbours share the edge at their corner, so that the light runs through it.
    const edges = line.map(([x, y], index) => {
      const [fromX, fromY] = line[Math.max(0, index - 1)];
      const [toX, toY] = line[Math.min(line.length - 1, index + 1)];
      const reach = ((width / 2) * (1 - (index / line.length) * taper)) / (Math.hypot(toX - fromX, toY - fromY) || 1);
      const [acrossX, acrossY] = [-(toY - fromY) * reach, (toX - fromX) * reach];
      return [[x - acrossX, y - acrossY, height], [x + acrossX, y + acrossY, height]];
    });
    edges.slice(1).forEach(([left, right], index) => {
      const [fromLeft, fromRight] = edges[index];
      positions.push(...fromLeft, ...fromRight, ...right, ...fromLeft, ...right, ...left);
      uvs.push(0, 0.5, 1, 0.5, 1, 0.5, 0, 0.5, 1, 0.5, 0, 0.5);
    });
  });
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('uv', new Float32BufferAttribute(uvs, 2));
}

/** Bright in the middle, gone at the edges: turns a ribbon into a beam. */
export const paintBeam = (core: string, edge: string) => paintTexture(64, (context, radius) => {
  const gradient = context.createLinearGradient(-radius, 0, radius, 0);
  gradient.addColorStop(0, `${edge} / 0)`);
  gradient.addColorStop(0.36, `${edge} / 0.5)`);
  gradient.addColorStop(0.5, core);
  gradient.addColorStop(0.64, `${edge} / 0.5)`);
  gradient.addColorStop(1, `${edge} / 0)`);
  context.fillStyle = gradient;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
});
