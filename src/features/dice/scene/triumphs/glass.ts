import { Mesh, MeshBasicMaterial, RingGeometry } from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { once, paintTexture } from '../textures';
import { addShockwave } from './decor';
import { addGrains, type Speck } from './grains';
import { addPlane } from './plane';
import { addGlints } from './props';
import { ease } from './sky';
import { stageIn, type Theatre, type Triumph } from './theatre';

/** When the rings of the window stop turning, all at once. */
const FITS = 0.95;
export const RADIUS = 4.5;
/** Where the window is cut, as shares of its radius: each ring turns on its own. */
const CUTS = [0.12, 0.45, 0.66, 1];

/** Mostly blue and red, as in the old cathedrals. The rest is only there to answer them. */
const [RUBY, SAPPHIRE, EMERALD, AMBER, VIOLET] = [[236, 24, 60], [36, 104, 246], [18, 190, 118], [255, 186, 44], [158, 66, 232]];
type Glass = readonly number[];

/** The whole window, painted once. A pane is never quite like its neighbour: that is what makes it look blown. */
const paintWindow = () => paintTexture(1024, (context, radius) => {
  context.scale(radius / 100, radius / 100);
  context.lineJoin = 'round';
  const at = (angle: number, reach: number) => [Math.cos(angle) * reach, Math.sin(angle) * reach] as const;
  const pane = ([red, green, blue]: Glass, middle: readonly [number, number], size: number, lead: number, draw: () => void) => {
    const thickness = 0.8 + Math.random() * 0.42;
    const tone = (share: number) => `rgb(${[red, green, blue].map((channel) => Math.round(Math.min(255, (channel * thickness + 255 * Math.max(0, share)) * (share < 0 ? 1 + share : 1)))).join(' ')})`;
    const light = context.createRadialGradient(...middle, size * 0.05, ...middle, size);
    light.addColorStop(0, tone(0.34));
    light.addColorStop(0.55, tone(0.1));
    light.addColorStop(1, tone(-0.24));
    context.beginPath();
    draw();
    context.closePath();
    context.fillStyle = light;
    context.fill();
    // A line of paint follows the edge, as the masters did.
    context.save();
    context.clip();
    context.strokeStyle = 'rgb(8 4 14 / 0.2)';
    context.lineWidth = lead * 2.6;
    context.stroke();
    context.restore();
    // The lead: dark, and rounded by a thread of light.
    context.strokeStyle = '#0c0910';
    context.lineWidth = lead;
    context.stroke();
    context.strokeStyle = 'rgb(150 140 160 / 0.35)';
    context.lineWidth = lead * 0.22;
    context.stroke();
  };
  /** A cell between two angles and two distances. */
  const cell = (color: Glass, [from, to]: [number, number], [near, far]: [number, number], lead = 1.5) => pane(color, at((from + to) / 2, (near + far) / 2), Math.max(far - near, (to - from) * far) * 0.72, lead, () => {
    context.arc(0, 0, far, from, to);
    context.arc(0, 0, near, to, from, true);
  });
  const turns = (count: number, draw: (from: number, to: number, index: number) => void) => {
    for (let index = 0; index < count; index += 1) draw((index / count) * TAU, ((index + 1) / count) * TAU, index);
  };
  /** Pointed like an arch, its foot towards the die. */
  const petal = (color: Glass, angle: number, half: number, [near, far]: [number, number]) => pane(color, at(angle, near + (far - near) * 0.62), (far - near) * 0.62, 1.5, () => {
    const wide = near + (far - near) * 0.6;
    context.moveTo(...at(angle, near));
    context.quadraticCurveTo(...at(angle - half * 1.15, wide * 0.86), ...at(angle - half * 0.72, wide));
    context.quadraticCurveTo(...at(angle - half * 0.5, far * 0.97), ...at(angle, far));
    context.quadraticCurveTo(...at(angle + half * 0.5, far * 0.97), ...at(angle + half * 0.72, wide));
    context.quadraticCurveTo(...at(angle + half * 1.15, wide * 0.86), ...at(angle, near));
  });

  // The heart: blue behind, with twelve red petals.
  turns(12, (from, to) => cell(SAPPHIRE, [from, to], [12, 45]));
  turns(12, (from) => petal(RUBY, from + TAU / 24, TAU / 24, [15, 43]));
  // Lancets, side by side, each under its own arch.
  turns(24, (from, to, index) => cell(index % 2 ? VIOLET : SAPPHIRE, [from, to], [46, 66]));
  turns(24, (from, to, index) => petal(index % 2 ? RUBY : AMBER, (from + to) / 2, TAU / 62, [47.5, 64]));
  // Twelve red roundels on a blue ground, and the star that each of them holds.
  turns(12, (from, to) => {
    const middle = (from + to) / 2;
    cell(SAPPHIRE, [from, middle], [67, 96]);
    cell(SAPPHIRE, [middle, to], [67, 96]);
  });
  turns(12, (from, to, index) => {
    const middle = at((from + to) / 2, 81.5);
    pane(RUBY, middle, 14, 2, () => context.arc(...middle, 13, 0, TAU));
    pane(index % 3 ? AMBER : EMERALD, middle, 10, 1.4, () => {
      for (let point = 0; point < 12; point += 1) {
        const [x, y] = at((point / 12) * TAU + from, point % 2 ? 4.6 : 9.6);
        context.lineTo(middle[0] + x, middle[1] + y);
      }
    });
  });
  // Bubbles and streaks: no light goes through old glass evenly.
  for (let flaw = 0; flaw < 2600; flaw += 1) {
    const [x, y] = at(Math.random() * TAU, Math.sqrt(Math.random()) * 98);
    context.fillStyle = flaw % 3 ? 'rgb(6 2 16 / 0.07)' : 'rgb(255 246 226 / 0.16)';
    context.beginPath();
    context.ellipse(x, y, 0.3 + Math.random() * 1.7, 0.2 + Math.random() * 0.5, Math.random() * TAU, 0, TAU);
    context.fill();
  }
  for (const cut of [...CUTS.slice(0, -1), 0.965, 0.99]) {
    context.strokeStyle = '#0c0910';
    context.lineWidth = 2.6;
    context.beginPath();
    context.arc(0, 0, cut * 100, 0, TAU);
    context.stroke();
  }
});

export const windowOnce = once(paintWindow);
/** The rings of the window, from the heart to the edge. Each keeps the place that it has in the painting. */
export function addRings(theatre: Theatre, turnRing: (pane: Mesh<RingGeometry, MeshBasicMaterial>, index: number, seconds: number) => void) {
  const map = windowOnce();
  CUTS.slice(1).forEach((far, index) => {
    const ring = new RingGeometry(CUTS[index] * RADIUS, far * RADIUS, 96, 1);
    const [points, uvs] = [ring.getAttribute('position'), ring.getAttribute('uv')];
    for (let point = 0; point < points.count; point += 1) uvs.setXY(point, points.getX(point) / RADIUS / 2 + 0.5, points.getY(point) / RADIUS / 2 + 0.5);
    const pane = new Mesh(ring, new MeshBasicMaterial({
      map, transparent: true, depthWrite: false, toneMapped: false,
    }));
    theatre.put(pane, { order: 2, z: 0.03 + index * 0.002 }, [ring, pane.material, map], (seconds) => turnRing(pane, index, seconds));
  });
}

/** How far a ring still has to turn before it fits, and its share of the way there. */
export function fitting(index: number, seconds: number, fits = FITS) {
  const start = index * 0.09;
  const progress = easeOut((seconds - start) / (fits - start));
  return { start, progress, turn: (index % 2 ? 1 : -1) * (2.4 - index * 0.5) * (1 - progress) };
}

/** The light that comes through it: each point of the air has the colour of the panes that the sun goes through on its way there. */
const SHAFTS = /* glsl */`
uniform sampler2D uWindow;
const int STEPS = 26;
void main() {
  vec2 at = vAt / uSmall;
  float away = length(at), turn = -uTurn;
  mat2 back = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
  vec2 sun = uSun * vec2(1.7, .9);
  vec3 sum = vec3(0.);
  // Never the same steps for two points side by side: no line shows where they are.
  float weight = 1., whole = 0., grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  for (int step_ = 0; step_ < STEPS; step_++) {
    // From here to the sun, which is behind the window.
    vec2 place = mix(at, sun, (float(step_) + grain * .6) / float(STEPS) * .62);
    float inside = step(length(place), ${(RADIUS * 0.96).toFixed(2)});
    sum += texture2D(uWindow, back * place / ${(RADIUS * 2).toFixed(1)} + .5, 2.6).rgb * inside * weight;
    whole += weight * inside;
    weight *= .97;
  }
  vec3 light = sum / max(whole, .8);
  light = pow(light, vec3(1.5)) * 1.9;
  // It is the dust of the nave that shows it.
  float dust = .55 + .9 * texture2D(uClouds, at * .1 - vec2(uTime * .05, uTime * .02)).r * (.5 + texture2D(uClouds, at * .21 + uTime * .03).g);
  float outside = smoothstep(${(RADIUS * 0.94).toFixed(2)}, ${(RADIUS * 1.04).toFixed(2)}, away);
  light *= dust * mix(.45, 1.5, outside) * smoothstep(6.4, 4.2, away);
  // The sun itself, that goes past behind the glass.
  vec2 off = at - sun;
  light += texture2D(uWindow, back * at / ${(RADIUS * 2).toFixed(1)} + .5).rgb * (1. - outside) * exp(-dot(off, off) * .16) * .95;
  light *= uLit;
  gl_FragColor = vec4(light, .25 * outside * max(light.r, max(light.g, light.b)));
}`;
/** `lit` is how strong the sun is, `sun` where it is from one side of the window to the other, and `turn` that of the outer ring. */
export const addShafts = (theatre: Theatre, act: (seconds: number) => { lit: number; sun: number; turn: number }) => {
  const rose = windowOnce();
  addPlane(theatre, SHAFTS, {
    uLit: 0, uSun: 0, uTurn: 0, uSmall: 1,
  }, {
    size: 12.8, order: 3, z: 0.05, uniforms: { uWindow: { value: rose } }, held: [rose],
  }, (seconds, span) => {
    const { lit, sun, turn } = act(seconds);
    return lit > 0 ? {
      uLit: lit, uSun: sun, uTurn: turn, uSmall: stageIn(span),
    } : null;
  });
};
/** Dust in the beams: each speck takes the colour of the one that it goes through. */
const DUST = /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  float turn = own.x + age * .22, away = own.y + age * own.w * .5;
  at.xy = vec2(cos(turn), sin(turn)) * away + vec2(0., .16 * age);
  at.z = 1.;
  float wave = pow(.5 + .5 * sin(own.z + age * (2. + 3. * own.w)), 3.);
  size *= smoothstep(0., .3, age) * smoothstep(6.6, 5.4, away) * (1. - smoothstep(2.55, 3.1, uTime));
  light = vec4(vec3(.3 + 1.5 * wave), 0.);
}`;
const motes = (count: number, from: number) => Array.from({ length: count }, (_, index): Speck => ({
  from: [0, 0, 1], start: from + between(0, 0.35), own: [between(0, TAU), 1.3 + 4.6 * Math.random() ** 0.7, between(0, TAU), Math.random()], tone: [0xff8aa4, 0xffd98a, 0x86f0c0, 0x8ab8ff, 0xd0a0ff][index % 5], size: 0.06 + 0.16 * Math.random() ** 2.4,
}));

/** A rose window whose rings turn until they fit. Then the sun goes past behind it, and its colours fill the air. */
export const glass: Triumph = (theatre) => {
  const turnAt = (seconds: number) => Math.max(0, seconds - FITS) * 0.05;
  theatre.strike({ at: FITS, shake: 0.12 });
  addRings(theatre, ({ material, rotation, scale }, index, seconds) => {
    const { start, progress, turn } = fitting(index, seconds);
    // Dark until it fits, then lit from behind, more at first.
    material.color.setScalar(seconds < FITS ? 0.5 + 0.25 * progress : 0.94 + 0.8 * Math.exp(-3 * (seconds - FITS)));
    Object.assign(material, { opacity: 0.97 * envelope(seconds, [start, start + 0.25, 2.7, 3.25]) });
    rotation.set(0, 0, turn + turnAt(seconds));
    scale.setScalar(0.82 + 0.18 * progress + 0.06 * clamp01((seconds - 2.7) / 0.55));
  });
  addShafts(theatre, (seconds) => ({
    lit: (1 + 1.5 * Math.exp(-4 * Math.max(0, seconds - FITS))) * envelope(seconds, [FITS - 0.05, FITS + 0.08, 2.6, 3.2]), sun: -1.3 + 2.6 * ease((seconds - FITS) / 1.9), turn: turnAt(seconds),
  }));
  addShockwave(theatre, {
    at: FITS, light: '255 236 214', reach: 14, strength: 0.7,
  });
  addGrains(theatre, motes(700, FITS), { flight: DUST, until: 3.2 });
  addGlints(theatre, 16, { color: '#ffffff', reach: [1.6, 4.6], from: FITS });
};
