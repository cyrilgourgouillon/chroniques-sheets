import { AdditiveBlending, type Sprite, type Vector3 } from 'three';
import type { Gem } from '../model/gems';
import { TAU } from './criticalEffect';
import { once, paintTexture } from './textures';

/** What only shows once the sun is hidden: a ring of light, and streamers that leave from it, longer on two sides. */
const paintCorona = (size: number, streamers: number, reach: number) => paintTexture(size, (context, radius) => {
  // Light adds up.
  context.globalCompositeOperation = 'lighter';
  const veil = context.createRadialGradient(0, 0, radius * 0.24, 0, 0, radius * reach);
  ([[0, 0.9], [0.1, 0.5], [0.3, 0.2], [0.62, 0.06], [1, 0]] as const).forEach(([place, strength]) => veil.addColorStop(place, `rgb(255 255 255 / ${strength})`));
  context.fillStyle = veil;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
  for (let streamer = 0; streamer < streamers; streamer += 1) {
    const chance = (salt: number) => Math.abs((Math.sin(streamer * 12.9898 + salt * 78.233) * 43758.5453) % 1);
    const angle = (streamer / streamers) * TAU + chance(1) * 0.2;
    const long = radius * (0.42 + 0.55 * Math.abs(Math.cos(angle)) ** 1.4 * chance(2) + 0.12 * chance(3));
    const half = 0.012 + chance(4) * 0.05;
    const light = context.createRadialGradient(0, 0, radius * 0.2, 0, 0, long);
    light.addColorStop(0, 'rgb(255 255 255 / 0.2)');
    light.addColorStop(0.45, 'rgb(255 255 255 / 0.07)');
    light.addColorStop(1, 'rgb(255 255 255 / 0)');
    context.fillStyle = light;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(Math.cos(angle - half) * long, Math.sin(angle - half) * long);
    context.lineTo(Math.cos(angle + half) * long, Math.sin(angle + half) * long);
    context.fill();
  }
});

const smallOnce = once(() => paintCorona(256, 90, 0.86));
/** The same, for the whole table. */
export const largeCoronaOnce = once(() => paintCorona(1024, 260, 0.8));

/**
 * Turns the shadow of a die into the light around it, which then follows it everywhere. Nothing more is drawn than for
 * a shadow. Gives back what to call each time that the die has moved.
 */
export function asCorona(shadow: Sprite, { color, size, strength }: NonNullable<Gem['corona']>) {
  const { material } = shadow;
  Object.assign(material, { map: smallOnce(), blending: AdditiveBlending });
  material.color.set(color);
  return ({ x, y, z }: Vector3, isLit: boolean) => {
    // Through the middle of the die: whatever is above hides the rest.
    shadow.position.set(x, y, z);
    // It turns as the die goes, and never by itself: a die at rest asks nothing more of the graphics card.
    material.rotation = (x + y) * 0.22;
    material.opacity = isLit ? strength : 0;
    shadow.scale.setScalar(size);
  };
}
