import type { Texture } from 'three';
import { TAU } from './criticalEffect';
import { channelsOf } from './paint';
import { paintTexture } from './textures';

/** Kept for good: there are only a few of them, and they are small. */
const casts = new Map<string, Texture>();

/** What a die that one sees through throws on the table: its colours, inside a thin shadow. */
export function castOf(colors: readonly string[]) {
  const key = colors.join();
  const cast = casts.get(key) ?? paintTexture(128, (context, radius) => {
    const pen = context;
    const stain = (x: number, y: number, size: number, color: string, strength: number) => {
      const light = pen.createRadialGradient(x, y, 0, x, y, size);
      light.addColorStop(0, `rgb(${channelsOf(color)} / ${strength})`);
      light.addColorStop(0.55, `rgb(${channelsOf(color)} / ${strength * 0.72})`);
      light.addColorStop(1, `rgb(${channelsOf(color)} / 0)`);
      pen.fillStyle = light;
      pen.fillRect(-radius, -radius, radius * 2, radius * 2);
    };
    const shade = pen.createRadialGradient(0, 0, radius * 0.3, 0, 0, radius);
    ([[0, 0.3], [0.45, 0.42], [0.72, 0.24], [1, 0]] as const).forEach(([at, share]) => shade.addColorStop(at, `rgb(20 12 14 / ${share})`));
    pen.fillStyle = shade;
    pen.fillRect(-radius, -radius, radius * 2, radius * 2);
    colors.forEach((color, index) => {
      const [turn, away] = [(index / colors.length) * TAU + 0.4, colors.length > 1 ? radius * 0.42 : 0];
      stain(Math.cos(turn) * away, Math.sin(turn) * away, radius * (colors.length > 1 ? 0.5 : 0.86), color, 0.92);
    });
  });
  casts.set(key, cast);
  return cast;
}
