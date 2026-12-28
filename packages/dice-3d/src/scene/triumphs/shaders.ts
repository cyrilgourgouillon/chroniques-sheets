import {
  AdditiveBlending, DoubleSide, NormalBlending, ShaderMaterial, type IUniform,
} from 'three';
import { TINT, TINT_UNIFORMS } from '../tinted';

/** Clouds at every scale: what fire and smoke are made of. */
export const CLOUDS = /* glsl */`
float grain(vec3 p) {
  p = fract(p * vec3(.1031, .11369, .13787));
  p += dot(p, p.yzx + 19.19);
  return fract((p.x + p.y) * p.z);
}
float cloud(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(mix(grain(i), grain(i + vec3(1, 0, 0)), f.x), mix(grain(i + vec3(0, 1, 0)), grain(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(grain(i + vec3(0, 0, 1)), grain(i + vec3(1, 0, 1)), f.x), mix(grain(i + vec3(0, 1, 1)), grain(i + vec3(1, 1, 1)), f.x), f.y),
    f.z
  );
}
float clouds(vec3 p) {
  float sum = 0., share = .5;
  for (int octave = 0; octave < 4; octave++) {
    sum += share * cloud(p);
    p = p * 2.03 + vec3(7.1, 3.3, 1.7);
    share *= .5;
  }
  return sum;
}`;

/** From nothing to embers, then to white: the colour of a heat. */
export const FIRE = /* glsl */`
vec4 fire(float heat) {
  vec3 color = mix(vec3(.55, .03, .0), vec3(1., .24, .02), smoothstep(.0, .34, heat));
  color = mix(color, vec3(1., .6, .1), smoothstep(.28, .62, heat));
  color = mix(color, vec3(1., .96, .74), smoothstep(.6, 1., heat));
  return vec4(color, smoothstep(.0, .3, heat));
}`;

const VERTEX = /* glsl */`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;

/** A piece of the view, measured in die radii from the middle of what it shows. */
export const FRAMED = /* glsl */`
uniform vec2 uSpan;
uniform vec2 uCentre;
varying vec2 vAt;
void main() {
  vAt = position.xy * uSpan - uCentre;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;

/** How a surface meets what is under it: its light adds up, it covers, or its opacity only says how much it hides, whatever its light. */
type Meeting = 'light' | 'paint' | 'veil';

/** The last thing that a shader does. */
const withTint = (fragmentShader: string) => `${TINT}\n${fragmentShader.trimEnd().slice(0, -1)}  gl_FragColor.rgb = tintOf(gl_FragColor.rgb);\n}`;

/** A surface computed point by point. Its colours are those of the screen: nothing lights it. */
export const createPainting = (fragmentShader: string, uniforms: Record<string, IUniform>, { vertexShader = VERTEX, meets = 'light' }: { vertexShader?: string; meets?: Meeting } = {}) => new ShaderMaterial({
  fragmentShader: withTint(fragmentShader), vertexShader, uniforms: Object.assign(uniforms, TINT_UNIFORMS), transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, blending: meets === 'light' ? AdditiveBlending : NormalBlending, premultipliedAlpha: meets === 'veil',
});
