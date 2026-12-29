import {
  Mesh, PlaneGeometry, Vector2, type IUniform,
} from 'three';
import { cloudMapOnce } from '../cloudMap';
import { createPainting, FRAMED } from './shaders';
import type { Span, Theatre } from './theatre';

const held = <Kind>(value: Kind) => ({ value });
/** Numbers that a shader looks up, by their name. */
type Numbers = Record<string, number>;

interface Plane {
  /** In die radii. Without it, it covers the whole view. */
  size?: number;
  order?: number;
  z?: number;
  /** What else the shader reads, besides the numbers that its act gives. */
  uniforms?: Record<string, IUniform>;
  /** What it holds of the graphics card. */
  held?: readonly { dispose: () => void }[];
}

/**
 * A picture computed point by point. `vAt` is measured from the die, in die radii. It can read `uTime`, the clouds in
 * `uClouds`, and `uSpan`, how large it is. Its act gives the numbers of the moment, or null when there is nothing to see.
 * Its colours are premultiplied: what it hides and what it sheds are two different things.
 */
export function addPlane<Given extends Numbers>({ put, x, y }: Theatre, shader: string, first: Given, {
  size, order = 1, z = 0.008, uniforms = {}, held: owned = [],
}: Plane, act: (seconds: number, span: Span) => Given | null) {
  const numbers = Object.fromEntries(Object.entries(first).map(([name, value]) => [name, held(value)])) as Record<string, { value: number }>;
  const [uTime, uSpan, uCentre, clouds] = [held(0), held(new Vector2(size, size)), held(new Vector2(size ? 0 : x, size ? 0 : y)), cloudMapOnce()];
  const header = `#define TAU 6.2831853\nvarying vec2 vAt;\nuniform sampler2D uClouds;\nuniform vec2 uSpan;\nuniform float uTime;\n${Object.keys(numbers).map((name) => `uniform float ${name};`).join('\n')}\n`;
  const paint = createPainting(header + shader, {
    ...uniforms, ...numbers, uTime, uSpan, uCentre, uClouds: held(clouds),
  }, { vertexShader: FRAMED, meets: 'veil' });
  const geometry = new PlaneGeometry(1, 1);
  const plane = new Mesh(geometry, paint);
  put(plane, { order, z, isWide: !size }, [geometry, paint, clouds, ...owned], (seconds, span) => {
    const given = act(seconds, span);
    plane.visible = given !== null;
    if (!given) return;
    uTime.value = seconds;
    Object.entries(given).forEach(([name, value]) => { numbers[name].value = value; });
    if (!size) uSpan.value.set(span.width * 1.04, span.height * 1.04);
    plane.scale.set(uSpan.value.x, uSpan.value.y, 1);
  });
  return plane;
}

/** Numbers that look drawn at random, for a point: one, or two. */
export const CHANCE = /* glsl */`
float chanceOf(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
vec2 chancesOf(vec2 p) { float one = chanceOf(p); return vec2(one, chanceOf(p + one * 7.31 + 3.7)); }`;
