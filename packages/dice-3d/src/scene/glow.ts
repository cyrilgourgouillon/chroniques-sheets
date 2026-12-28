import {
  NormalBlending, Sprite, SpriteMaterial, type Blending,
} from 'three';
import { paintDisc } from './textures';

/** Soft discs lying on the table: the shadow under a die, or the halo around it. */
export function createGlow([red, green, blue]: [number, number, number], { core, blending = NormalBlending }: {
  /** Share of the disc before it starts to fade. */
  core: number;
  blending?: Blending;
}) {
  const color = `${red} ${green} ${blue}`;
  const texture = paintDisc(128, [
    [core, `rgb(${color})`], [(1 + core) / 2, `rgb(${color} / 0.45)`], [1, `rgb(${color} / 0)`],
  ]);
  const discs: Sprite[] = [];

  return {
    add(scene: { add: (disc: Sprite) => unknown }) {
      const disc = Object.assign(new Sprite(new SpriteMaterial({
        map: texture, blending, transparent: true, depthWrite: false,
      })), { renderOrder: -2 });
      discs.push(disc);
      scene.add(disc);
      return disc;
    },
    destroy() {
      discs.forEach((disc) => {
        disc.removeFromParent();
        disc.material.dispose();
      });
      texture.dispose();
    },
  };
}
