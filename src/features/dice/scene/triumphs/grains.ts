import {
  InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, type IUniform,
} from 'three';
import { createPainting } from './shaders';
import type { Theatre } from './theatre';

/** One speck among many: where it starts from and when, four numbers that its flight makes something of, its colour and its size. */
export interface Speck {
  from: readonly [x: number, y: number, z: number];
  start: number;
  own: readonly [number, number, number, number];
  tone: number;
  size: number;
}

/** The three channels of a colour, as the screen shows them. */
export const channelsIn = (tone: number) => [65536, 256, 1].map((unit) => (Math.floor(tone / unit) % 256) / 255) as [number, number, number];

const vertexOf = (flight: string) => /* glsl */`
attribute vec3 aFrom;
attribute float aStart;
attribute vec4 aOwn;
attribute vec4 aTone;
uniform float uTime;
varying vec2 vIn;
varying vec4 vTone;
${flight}
void main() {
  vIn = position.xy * 2.;
  vec3 at = aFrom;
  vec2 trail = vec2(0.);
  vec4 light = vec4(1.);
  float size = aTone.w, age = uTime - aStart;
  if (age > 0.) fly(age, aOwn, at, size, trail, light);
  else size = 0.;
  // What goes fast is seen all along its way.
  float far = length(trail);
  vec2 along = far > .0001 ? trail / far : vec2(cos(aOwn.x * 9.), sin(aOwn.x * 9.));
  if (size <= 0.) far = 0.;
  vec2 corner = along * position.x * (size + far) + vec2(-along.y, along.x) * position.y * size;
  vTone = vec4(aTone.rgb * light.rgb, light.a);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(at + vec3(corner, 0.), 1.);
}`;

/** A speck of dust is soft, and a chip has sides. How much it hides is told apart from how much it shines. */
const fragmentOf = (isChip: boolean) => /* glsl */`
varying vec2 vIn;
varying vec4 vTone;
void main() {
  ${isChip
    ? 'float away = max(abs(vIn.x) * .75 + abs(vIn.y) * .5, abs(vIn.y) * .95), whole = smoothstep(1., .82, away) * (.8 + .3 * vIn.y);'
    : 'float whole = pow(max(0., 1. - length(vIn)), 1.5);'}
  gl_FragColor = vec4(vTone.rgb * whole, ${isChip ? 'min(1., whole * 1.4)' : 'whole'} * vTone.a);
}`;

/**
 * Thousands of specks, which the graphics card moves by itself. `flight` is written for it: `void fly(float age, vec4 own,
 * inout vec3 at, inout float size, inout vec2 trail, inout vec4 light)`, where the light is by how much the colour is
 * multiplied, then how much of what is behind it hides: 0 for a spark, 1 for dust. They are gone at `until`, which is no
 * sooner than the last of them dies out, or lie still from `rests` on.
 */
export function addGrains({ put }: Pick<Theatre, 'put'>, specks: readonly Speck[], {
  flight, until, rests = Infinity, uniforms = {}, order = 5, z = 0, isChip = false,
}: { flight: string; until: number; rests?: number; uniforms?: Record<string, IUniform>; order?: number; z?: number; isChip?: boolean }) {
  const quad = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(quad.getIndex()).setAttribute('position', quad.getAttribute('position'));
  geometry.instanceCount = specks.length;
  const give = (name: string, size: number, of: (speck: Speck) => readonly number[]) => geometry.setAttribute(name, new InstancedBufferAttribute(Float32Array.from(specks.flatMap(of)), size));
  give('aFrom', 3, ({ from }) => from);
  give('aStart', 1, ({ start }) => [start]);
  give('aOwn', 4, ({ own }) => own);
  give('aTone', 4, ({ tone, size }) => [...channelsIn(tone), size]);
  const uTime = { value: 0 };
  const paint = createPainting(fragmentOf(isChip), { ...uniforms, uTime }, { vertexShader: vertexOf(flight), meets: 'veil' });
  const grains = new Mesh(geometry, paint);
  grains.frustumCulled = false;
  const begins = specks.reduce((least, { start }) => Math.min(least, start), Infinity);
  put(grains, { order, z }, [geometry, paint], (seconds) => {
    uTime.value = Math.min(seconds, rests);
    grains.visible = seconds > begins && seconds < until;
  });
}
