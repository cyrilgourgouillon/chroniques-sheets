import { Color, Mesh, type BufferGeometry } from 'three';
import { clamp01 } from '../criticalEffect';
import { skinOf } from './pieces';
import { createPainting } from './shaders';
import type { Theatre } from './theatre';

/** A light that runs over the die, and nowhere else: it follows its sides, and catches on its edges. */
export function addGleam(theatre: Theatre, {
  at, lasts, light, strength = 1,
}: { at: number; lasts: number; light: string; strength?: number }) {
  const { body, put } = theatre;
  const die = skinOf(body);
  if (!die) return;
  const uSweep = { value: -9 };
  const { r, g, b } = new Color(light).convertLinearToSRGB();
  const paint = createPainting(/* glsl */`
varying vec3 vFacing;
varying vec2 vPlace;
uniform float uSweep;
void main() {
  // Each side takes it a little before or after the next one.
  float off = dot(vPlace, vec2(.8, -.6)) - uSweep + .34 * dot(vFacing.xy, vec2(-.6, .8));
  float band = ${strength.toFixed(2)} * (exp(-off * off * 16.) + .35 * exp(-off * off * 3.));
  gl_FragColor = vec4(mix(vec3(${[r, g, b].map((channel) => channel.toFixed(3)).join(', ')}), vec3(1.), .55) * band * (.35 + .65 * max(0., vFacing.z)), 0.);
}`, { uSweep }, {
    vertexShader: /* glsl */`
varying vec3 vFacing;
varying vec2 vPlace;
void main() {
  vFacing = normalize(mat3(modelMatrix) * normal);
  vPlace = (mat3(modelMatrix) * position).xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`,
    meets: 'veil',
  });
  // Right on the skin of the die, and not in it.
  Object.assign(paint, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const gleam = new Mesh<BufferGeometry>(die.geometry, paint);
  put(gleam, { order: 6 }, [paint], (seconds) => {
    const way = (seconds - at) / lasts;
    gleam.visible = way > 0 && way < 1;
    if (!gleam.visible) return;
    uSweep.value = -1.7 + 3.4 * clamp01(way);
    // It may have changed its skin since.
    gleam.geometry = die.geometry;
    gleam.position.copy(body.position);
    gleam.quaternion.copy(body.quaternion).multiply(die.quaternion);
    gleam.scale.copy(body.scale);
  });
}
