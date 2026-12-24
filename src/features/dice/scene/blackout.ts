import type { Material, MeshPhysicalMaterial } from 'three';
import type { DieFigure } from './dieFigure';
import { skinOf } from './triumphs/pieces';

/** The same matter, with all of its light gone but that of its numerals, by as much as `uDark` says. */
function darkened(matter: Material, uniforms: { uDark: { value: number } }) {
  const dark = matter.clone() as MeshPhysicalMaterial;
  // The picture of the finish marks the ink of the numerals in red, and hardly the rim around it. An edge has neither.
  const ink = dark.roughnessMap ? 'smoothstep(.7, .95, texelRoughness.r)' : '0.';
  dark.customProgramCacheKey = () => `dark-${ink.length}-${matter.customProgramCacheKey()}`;
  dark.onBeforeCompile = (shader, renderer) => {
    matter.onBeforeCompile(shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    Object.assign(shader, {
      fragmentShader: shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uDark;')
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(${ink}), uDark);`),
    });
  };
  return dark;
}

/** A die against the light: black, with its numerals in white. From 0, as it is, to 1. */
export function createBlackout({ object }: Pick<DieFigure, 'object'>) {
  const skin = skinOf(object);
  const own = skin?.material;
  const uniforms = { uDark: { value: 0 } };
  const matters = own?.map((matter) => darkened(matter, uniforms)) ?? [];
  if (skin) skin.material = matters;
  return {
    set(share: number) { uniforms.uDark.value = share; },
    dispose() {
      // The other throws have the same matter: it goes back as it was.
      if (skin && own && skin.material === matters) skin.material = own;
      matters.forEach((matter) => matter.dispose());
    },
  };
}
