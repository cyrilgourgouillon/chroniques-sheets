import { Mesh, PlaneGeometry } from 'three';
import { between, envelope, TAU } from '../criticalEffect';
import { once, paintTexture } from '../textures';
import {
  addCircle, addMist, addShockwave, addWisps, paintRunes, paintStar,
} from './decor';
import { paintSpot } from './props';
import { CLOUDS, createPainting } from './shaders';
import type { Triumph } from './theatre';

/** Somebody, long ago: hollows where there were eyes, and a mouth that still asks. The tail is down. */
const paintSoul = () => paintTexture(128, (context, radius) => {
  context.scale(radius / 100, radius / 100);
  const light = context.createLinearGradient(0, -84, 0, 98);
  light.addColorStop(0, 'rgb(214 255 230 / 0.92)');
  light.addColorStop(0.35, 'rgb(120 240 170 / 0.6)');
  light.addColorStop(1, 'rgb(40 200 120 / 0)');
  context.fillStyle = light;
  context.beginPath();
  context.moveTo(-38, -36);
  context.bezierCurveTo(-40, -98, 40, -98, 38, -36);
  context.bezierCurveTo(36, 10, 14, 34, 18, 98);
  context.bezierCurveTo(4, 58, -2, 66, -10, 94);
  context.bezierCurveTo(-10, 40, -36, 14, -38, -36);
  context.fill();
  for (const [x, y, wide, high] of [[-15, -44, 11, 14], [15, -44, 11, 14], [0, -8, 9, 20]]) {
    context.save();
    context.translate(x, y);
    context.scale(wide, high);
    const hollow = context.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    hollow.addColorStop(0, 'rgb(2 26 16 / 0.95)');
    hollow.addColorStop(0.55, 'rgb(2 26 16 / 0.8)');
    hollow.addColorStop(1, 'rgb(2 26 16 / 0)');
    context.fillStyle = hollow;
    context.fillRect(-1, -1, 2, 2);
    context.restore();
  }
});

/** The iris, from the edge of the pupil at half its radius to its own edge: hundreds of threads, as in a real one. */
const paintIris = () => paintTexture(1024, (context, radius) => {
  const disc = context.createRadialGradient(0, 0, radius * 0.46, 0, 0, radius);
  disc.addColorStop(0, '#0a2a18');
  disc.addColorStop(0.08, '#b9f08c');
  disc.addColorStop(0.26, '#4fd68a');
  disc.addColorStop(0.6, '#138a54');
  disc.addColorStop(0.86, '#07442b');
  disc.addColorStop(1, '#010b07');
  context.fillStyle = disc;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
  context.lineCap = 'round';
  const at = (angle: number, reach: number) => [Math.cos(angle) * reach * radius, Math.sin(angle) * reach * radius] as const;
  for (let thread = 0; thread < 1100; thread += 1) {
    const angle = Math.random() * TAU;
    const [from, to] = thread % 3 ? [between(0.5, 0.6), between(0.72, 0.97)] : [between(0.48, 0.5), between(0.58, 0.68)];
    const bend = between(-0.05, 0.05);
    const isPale = Math.random() > 0.42;
    context.strokeStyle = isPale ? `rgb(${Math.round(between(150, 235))} 255 ${Math.round(between(170, 215))} / ${between(0.08, 0.4).toFixed(2)})` : `rgb(1 34 20 / ${between(0.15, 0.55).toFixed(2)})`;
    context.lineWidth = between(0.6, isPale ? 2.4 : 4);
    context.beginPath();
    context.moveTo(...at(angle, from));
    context.quadraticCurveTo(...at(angle + bend, (from + to) / 2), ...at(angle + bend * 0.4, to));
    context.stroke();
  }
});

/** How far the eye reaches from its middle, when it is open. Its lids move: the iris behind them stays round. */
const [WIDE, HIGH] = [2.95, 1.62];
const FIELD = { width: 7.4, height: 4.6 };
const EYE = /* glsl */`
uniform sampler2D uIris;
uniform float uTime, uOpen, uPupil, uLight;
varying vec2 vUv;
${CLOUDS}
void main() {
  vec2 place = (vUv - .5) * vec2(${FIELD.width.toFixed(1)}, ${FIELD.height.toFixed(1)});
  float across = place.x / ${WIDE.toFixed(2)};
  float room = max(0., 1. - across * across);
  // Higher towards one corner, as an eye is.
  float upper = ${HIGH.toFixed(2)} * uOpen * pow(room, .74) * (1. + .16 * across);
  float lower = -${(HIGH * 0.8).toFixed(2)} * uOpen * pow(room, .92) * (1. - .12 * across);
  float inside = min(upper - place.y, place.y - lower);
  // Beyond a corner, what counts is how far the corner is.
  if (abs(across) > 1.) inside = -length(vec2((abs(across) - 1.) * ${WIDE.toFixed(2)}, place.y));

  // The dark of the socket, and the light that leaks from between the lids.
  float leak = exp(min(0., inside) * 4.2);
  vec4 around = vec4(mix(vec3(.0, .05, .03), vec3(.12, .75, .4), leak * leak), leak * .62) * uOpen;

  float away = length(place);
  vec2 heading = place / max(away, .001);
  float veins = pow(1. - abs(2. * clouds(vec3(place * 1.7, 3.)) - .94), 14.);
  vec3 color = mix(vec3(.035, .13, .085), vec3(.01, .035, .025), smoothstep(1.4, 2.9, away));
  color += veins * vec3(.1, .62, .32) * smoothstep(1.3, 2.6, away) * .8;
  // The pupil opens and closes: the threads of the iris follow it.
  float share = (away - uPupil) / (1.78 - uPupil);
  vec3 iris = texture2D(uIris, heading * (.5 + .5 * clamp(share, -.1, 1.)) * .5 + .5).rgb;
  iris *= .82 + .3 * cloud(vec3(heading * 3., uTime * .8));
  color = mix(iris * uLight, color, smoothstep(.93, 1.06, share));
  // The lid throws its shadow, the lower one holds a little water, and a window shines on all of it.
  color *= mix(.18, 1., smoothstep(.0, .75, upper - place.y));
  color += vec3(.35, .85, .6) * exp(-abs(place.y - lower - .03) * 26.) * .5;
  vec2 shine = (place - vec2(-.98, .74)) / vec2(.3, .17);
  color += vec3(.85, 1., .92) * smoothstep(1., .25, length(shine)) * .75;
  gl_FragColor = mix(around, vec4(color, 1.), smoothstep(-.015, .03, inside) * step(.02, uOpen));
}`;

const SOULS = 9;
const TRAIL = 14;
/** They leave one after the other, all at the same pace: the circle stays round. */
const [APART, PACE] = [0.13, 2.5];

const [irisOnce, runesOnce, starOnce] = [once(paintIris), once(() => paintRunes('96 246 160')), once(() => paintStar('96 246 160'))];

/** The eye opens, and lets go of those it was keeping. */
export const phylactery: Triumph = (theatre) => {
  const iris = irisOnce();
  // The circle that holds it, its flames, and the mist of the crypt.
  addMist(theatre, 14, {
    light: '40 190 110', reach: [2, 5.4], from: 0, to: 3.3, strength: 0.3,
  });
  addCircle(theatre, {
    runes: runesOnce(), star: starOnce(), size: 10.6, from: 0.05, to: 3.25,
  });
  addWisps(theatre, 7, {
    light: '70 240 150', circle: 10.6, from: 0.3, to: 3.2, size: 1.05, turning: -0.22,
  });
  addShockwave(theatre, {
    at: 0.42, light: '110 255 170', reach: 24, lasts: 0.8, strength: 0.8,
  });
  const uniforms = {
    uIris: { value: iris }, uTime: { value: 0 }, uOpen: { value: 0 }, uPupil: { value: 0 }, uLight: { value: 0 },
  };
  const eye = new Mesh(new PlaneGeometry(FIELD.width, FIELD.height), createPainting(EYE, uniforms, { additive: false }));
  theatre.put(eye, { order: 1, z: 0.02 }, [eye.geometry, eye.material, iris], (seconds) => {
    // It opens, blinks once, and closes for good.
    const blink = 1 - envelope(seconds, [1.72, 1.8, 1.82, 1.96]) * 0.97;
    uniforms.uTime.value = seconds;
    uniforms.uOpen.value = envelope(seconds, [0.08, 0.5, 2.72, 3.1]) * blink;
    // Dazzled at first, then it gets used to the light.
    uniforms.uPupil.value = 0.96 - 0.3 * envelope(seconds, [0.2, 0.55, 0.7, 1.5]) + Math.sin(seconds * 5) * 0.012;
    uniforms.uLight.value = 1 + 0.5 * envelope(seconds, [0.3, 0.6, 0.7, 1.6]);
    eye.visible = uniforms.uOpen.value > 0.005;
  });
  const souls = Array.from({ length: SOULS }, (_, index) => ({
    start: 0.3 + index * APART, first: index * (TAU / SOULS + APART * PACE), size: between(0.85, 1.25),
  }));
  const placeOf = (index: number, seconds: number) => {
    const { start, first } = souls[index];
    const age = Math.max(0, seconds - start);
    const [angle, reach] = [first + PACE * age, 0.7 + age * 2.6];
    return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach * 0.86 + age ** 2 * 0.7 };
  };
  const shine = (index: number, seconds: number) => envelope(seconds - souls[index].start, [0, 0.35, 1.3, 2]);
  theatre.swarm(SOULS * TRAIL, {
    map: paintSpot('70 236 146', 0.15), additive: true, order: 3, z: 1.7,
  }, (piece) => {
    const [index, rank] = [Math.floor(piece / TRAIL), piece % TRAIL];
    return (seconds) => {
      const then = seconds - (rank + 1) * 0.034;
      const size = shine(index, then) * souls[index].size * (0.95 - rank * 0.06);
      return size > 0 ? { ...placeOf(index, then), width: size } : null;
    };
  }, (seconds) => 0.27 * (1 - envelope(seconds, [2.7, 3.35, 8, 9])));
  theatre.swarm(SOULS, { map: paintSoul(), order: 4, z: 1.75 }, (index) => (seconds) => {
    const size = shine(index, seconds) * souls[index].size;
    if (!size) return null;
    const [now, next] = [placeOf(index, seconds), placeOf(index, seconds + 0.03)];
    return {
      ...now, turn: Math.atan2(next.y - now.y, next.x - now.x) - TAU / 4 + Math.sin(seconds * 9 + index) * 0.16, width: size * 0.8, height: size * 1.1,
    };
  }, () => 0.95);
  // What was left of the wax, and of the years.
  theatre.swarm(46, { map: paintSpot('150 255 196', 0.3), additive: true, order: 5 }, (index) => {
    const [side, speed, start, size] = [between(-4.4, 4.4), between(1, 2.6), (index / 46) * 1.6, between(0.08, 0.22)];
    return (seconds) => {
      const age = seconds - start;
      const left = envelope(age, [0, 0.2, 0.8, 1.6]);
      return left ? { x: side + Math.sin(age * 4 + side) * 0.2, y: speed * age - 0.8, width: size * left } : null;
    };
  });
};
