import { DoubleSide, type Material, type MeshPhysicalMaterial } from 'three';
import { TINT, TINT_UNIFORMS } from './tinted';
import { CLOUDS } from './triumphs/shaders';

/** The share of the matter that is gone: under the first one it is whole, and above the second there is none left. */
export const [WHOLE, BURNT] = [0.13, 0.91];

/**
 * The same matter, eaten away by a fire: what is left of it is black near the edge, and the edge glows. `glow` is the
 * light of the fire, then of its thin edge, as the shaders write them.
 */
export function burning(matter: Material, uniforms: { uBurnt: { value: number } }, glow: readonly [fire: string, edge: string]) {
  const burnt = matter.clone() as MeshPhysicalMaterial;
  burnt.side = DoubleSide;
  burnt.customProgramCacheKey = () => `burnt-${glow[0]}-${matter.customProgramCacheKey()}`;
  burnt.onBeforeCompile = (shader, renderer) => {
    matter.onBeforeCompile(shader, renderer);
    Object.assign(shader.uniforms, uniforms, TINT_UNIFORMS);
    Object.assign(shader, {
      vertexShader: shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBurnt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBurnt = position;'),
      fragmentShader: shader.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vBurnt;\nuniform float uBurnt;\n${TINT}\n${CLOUDS}`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
  float left = clouds(vBurnt * 2.7 + 4.) + .1 * vBurnt.y - uBurnt;
  if (left < 0.) discard;
  float near = uBurnt > .12 ? 1. : 0.;
  gl_FragColor.rgb *= mix(1., smoothstep(.0, .24, left) * (gl_FrontFacing ? 1. : .15), near);
  gl_FragColor.rgb += near * (tintOf(vec3(${glow[0]})) * smoothstep(.085, .02, left) + tintOf(vec3(${glow[1]})) * smoothstep(.03, .0, left));`),
    });
  };
  return burnt;
}
