import { Vector3, type IUniform, type Material } from 'three';
import { FADES, recolored, type Tint } from '../model/tint';

/** The tint of the scene that plays, in turns: where it starts from, by how much it moves, and how far it reaches. */
const uTint: IUniform<Vector3> = { value: new Vector3() };
let current: Tint | null = null;

/** The colours of a scene are written once, for its set as it is found. They follow the dice from here. `isPainted` when the scene sees to it by itself. */
export function setSceneTint(tint: Tint | null, isPainted = false) {
  current = tint;
  if (tint && !isPainted) uTint.value.set(tint.from / 360, tint.shift / 360, tint.reach / 360);
  else uTint.value.set(0, 0, 0);
}
/** A colour in words, as the scene that plays shows it. */
export const inSceneColor = (color: string) => recolored(color, current);

export const TINT_UNIFORMS = { uTint };
/** The hue alone moves: what was pale, deep or vivid still is, and white stays white. */
export const TINT = /* glsl */`
uniform vec3 uTint;
vec3 tintOf(vec3 color) {
  float most = max(color.r, max(color.g, color.b)), least = min(color.r, min(color.g, color.b));
  float range = most - least;
  if (uTint.z <= 0. || range < .0001) return color;
  float hue = most == color.r ? (color.g - color.b) / range : most == color.g ? 2. + (color.b - color.r) / range : 4. + (color.r - color.g) / range;
  hue /= 6.;
  float away = abs(fract(hue - uTint.x + .5) - .5);
  hue += uTint.y * (1. - smoothstep(uTint.z, uTint.z + ${(FADES / 360).toFixed(4)}, away));
  return least + range * clamp(abs(fract(hue + vec3(0., 2. / 3., 1. / 3.)) * 6. - 3.) - 1., 0., 1.);
}`;

/** What only belongs to the scene. The die has its own colours already, and so has what is cut out of it. */
export function tinted<Matter extends Material>(material: Matter) {
  return Object.assign(material, {
    // One shader for all, with a tint or without: none is to be compiled in the middle of a game.
    customProgramCacheKey: () => 'tinted',
    onBeforeCompile: (shader: Parameters<Material['onBeforeCompile']>[0]) => {
      Object.assign(shader.uniforms, TINT_UNIFORMS);
      Object.assign(shader, {
        fragmentShader: shader.fragmentShader
          .replace('#include <common>', `#include <common>\n${TINT}`)
          .replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\n  gl_FragColor.rgb = tintOf(gl_FragColor.rgb);'),
      });
    },
  });
}
