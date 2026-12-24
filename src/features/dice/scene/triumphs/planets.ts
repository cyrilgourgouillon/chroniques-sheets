import {
  Color, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, Vector4,
} from 'three';
import { cloudMapOnce } from '../cloudMap';
import { clamp01, easeOut, TAU } from '../criticalEffect';
import { createPainting } from './shaders';
import type { Span, Theatre } from './theatre';

const BALL = {
  vertex: /* glsl */`
attribute vec3 aDark;
attribute vec3 aPale;
attribute vec4 aWeather;
varying vec2 vIn;
varying vec3 vDark;
varying vec3 vPale;
varying vec4 vWeather;
varying vec2 vSunwards;
void main() {
  vIn = position.xy * 2.4;
  vDark = aDark;
  vPale = aPale;
  vWeather = aWeather;
  vSunwards = -normalize(instanceMatrix[3].xy);
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
}`,
  fragment: /* glsl */`
varying vec2 vIn;
varying vec3 vDark;
varying vec3 vPale;
varying vec4 vWeather;
varying vec2 vSunwards;
uniform sampler2D uClouds;
uniform float uClock;
uniform float uLit;
void main() {
  float away = length(vIn);
  float soft = 1.3 * fwidth(away);
  float disc = smoothstep(1., 1. - soft, away);
  float up = sqrt(max(0., 1. - away * away));
  // Belts, seas or plains: the same clouds, more or less stretched, that turn with it.
  vec2 at = vIn / (1. + up) * vec2(.22, .22 * vWeather.x) + vec2(vWeather.w + uClock * .03, vWeather.w);
  vec2 torn = texture2D(uClouds, at * 1.7).rg - .5;
  float ground = texture2D(uClouds, at + torn * vWeather.y).r;
  // The large ones have nothing but weather: it goes round them in belts.
  float belts = .5 + .5 * sin(vIn.y / (.6 + .4 * up) * vWeather.x * 1.7 + (torn.x + ground - .5) * 1.6 + 1.);
  ground = mix(ground, belts, .72 * step(4., vWeather.x));
  vec3 color = mix(vDark, vPale, smoothstep(.5 - vWeather.z, .5 + vWeather.z, ground));
  // The sun is on one side only.
  vec3 faces = vec3(vIn, up);
  float day = smoothstep(-.12, .75, dot(faces, normalize(vec3(vSunwards, .42))));
  float air = pow(1. - up, 3.) * max(0., dot(vIn, vSunwards));
  float glow = exp(-max(0., away - 1.) * 9.) * (1. - disc) * .4 * smoothstep(1.2, 1., away);
  vec3 light = (color * (.05 + 1.05 * day) + vPale * air * .7) * disc + vPale * glow;
  gl_FragColor = vec4(light, disc + glow * .5) * uLit;
}`,
};

interface Planet {
  dark: string;
  pale: string;
  /** How flat its clouds are, how torn, how much its two colours mix, and which part of them it shows. */
  weather: readonly [flat: number, torn: number, mixed: number, from: number];
  size: number;
  /** Its place on the line, between the sun and the edge of the view: before it, or after it. */
  place: number;
  /** Where it comes from, as a share of a turn. */
  from: number;
}

/** Those that the dice of the set are, from the d4 to the d10. */
const PLANETS: readonly Planet[] = [
  {
    dark: '#7a1512', pale: '#ff8a5c', weather: [1.3, 0.16, 0.2, 0.1], size: 0.34, place: 0.14, from: 0.3,
  },
  {
    dark: '#0d5f86', pale: '#7fe0a0', weather: [1.1, 0.12, 0.05, 0.42], size: 0.42, place: -0.16, from: -0.42,
  },
  {
    dark: '#8f5528', pale: '#ffe9c8', weather: [6.4, 0.05, 0.42, 0.7], size: 0.82, place: 0.6, from: -0.24,
  },
  {
    dark: '#1236c4', pale: '#8fd0ff', weather: [4.2, 0.05, 0.5, 0.25], size: 0.58, place: -0.66, from: 0.2,
  },
];

/** The other dice of the set come round, and stop on the line of the sun and the moon. `nearest` is how close to the sun they may be. */
export function addPlanets(theatre: Theatre, {
  course, nearest, light, aligned: [from, to],
}: { course: (span: Span) => number; nearest: number; light: (seconds: number) => number; aligned: readonly [from: number, to: number] }) {
  const { put, x, y } = theatre;
  const plane = new PlaneGeometry(1, 1);
  const tones = (key: 'dark' | 'pale') => new InstancedBufferAttribute(new Float32Array(PLANETS.flatMap((planet) => new Color(planet[key]).getRGB({ r: 0, g: 0, b: 0 }, 'srgb')).flatMap(({ r, g, b }) => [r, g, b])), 3);
  plane.setAttribute('aDark', tones('dark')).setAttribute('aPale', tones('pale'));
  plane.setAttribute('aWeather', new InstancedBufferAttribute(new Float32Array(PLANETS.flatMap(({ weather }) => new Vector4(...weather).toArray())), 4));
  const uniforms = { uClouds: { value: cloudMapOnce() }, uClock: { value: 0 }, uLit: { value: 0 } };
  const paint = createPainting(BALL.fragment, uniforms, { vertexShader: BALL.vertex, meets: 'veil' });
  const planets = new InstancedMesh(plane, paint, PLANETS.length);
  planets.frustumCulled = false;
  const matrix = new Matrix4();
  put(planets, { order: 1, z: 0.006 }, [plane, paint, planets], (seconds, span) => {
    uniforms.uClock.value = seconds;
    uniforms.uLit.value = light(seconds);
    planets.visible = uniforms.uLit.value > 0;
    if (!planets.visible) return;
    const angle = course(span);
    const [along, up] = [Math.cos(angle), Math.sin(angle)];
    /** How far the view goes on this side of the sun. */
    const roomOn = (side: number) => Math.min((span.width / 2 - side * x - 1) / Math.abs(along), (span.height / 2 - side * y - 1) / Math.abs(up));
    PLANETS.forEach(({
      size, place, from: turn,
    }, index) => {
      const side = Math.sign(place);
      // On a phone, they are smaller and further apart, for each of them to have its place.
      const room = roomOn(side);
      const tight = 0.3 * clamp01((12 - room) / 5);
      const first = nearest * (1 - tight * 0.45);
      const away = first + Math.max(0.4, room - first) * Math.abs(place) ** (1 - tight);
      const left = 1 - easeOut((seconds - from - index * 0.07) / (to - from));
      // They go on their way once it is over, without a hurry.
      const own = angle + (side < 0 ? TAU / 2 : 0) + turn * TAU * left + Math.sign(turn) * -0.05 * Math.max(0, seconds - to - 0.2) * clamp01(seconds - to);
      const wide = size * (1 - tight) * 2.4 * (0.6 + 0.4 * (1 - left));
      planets.setMatrixAt(index, matrix.makeScale(wide, wide, 1).setPosition(Math.cos(own) * away, Math.sin(own) * away, 0));
    });
    planets.instanceMatrix.needsUpdate = true;
  });
}
