import {
  Color, Mesh, type BufferGeometry, type Material, type MeshPhysicalMaterial,
} from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { channelsOf } from '../paint';
import { paintTexture } from '../textures';
import { skinOf } from '../triumphs/pieces';
import { paintGlint, paintSpot } from '../triumphs/props';
import { CLOUDS } from '../triumphs/shaders';
import { ease } from '../triumphs/sky';
import { around, type Theatre, type Triumph } from '../triumphs/theatre';
import { puffOnce } from './mishaps';

/** Nobody thinks of it any more: it is gone with the first breath of wind. Its numbers are the last to leave. */
const [FADES, GOES, GONE] = [0.42, 0.72, 2.05];
/** Where the wind blows. */
const [WIND_X, WIND_Y] = [0.93, 0.37];

/** The same matter, that turns to dust from the side where the wind takes it. */
function vanishing(matter: Material, uniforms: { uGone: { value: number }; uGlow: { value: Color } }) {
  const faint = matter.clone() as MeshPhysicalMaterial;
  faint.customProgramCacheKey = () => `faint-${matter.customProgramCacheKey()}`;
  faint.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    Object.assign(shader, {
      vertexShader: shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGrain;\nvarying vec2 vPlace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = position;\nvPlace = (mat3(modelMatrix) * position).xy;'),
      fragmentShader: shader.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vGrain;\nvarying vec2 vPlace;\nuniform float uGone;\nuniform vec3 uGlow;\n${CLOUDS}`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
  float vivid = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)) - min(gl_FragColor.r, min(gl_FragColor.g, gl_FragColor.b));
  float written = smoothstep(.2, .42, vivid);
  float left = .5 - .36 * dot(vPlace, vec2(${WIND_X}, ${WIND_Y})) + .5 * (clouds(vGrain * 5.) - .5) + .24 * (grain(floor(vGrain * 34.)) - .5) + .4 * written - uGone;
  if (left < 0.) discard;
  float near = smoothstep(.0, .06, uGone);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uGlow, near * .55 * smoothstep(.2, .02, left));
  gl_FragColor.rgb += near * uGlow * .5 * written;`),
    });
  };
  return faint;
}

/** Takes the place of the die, which keeps its own look for the next throw. */
function vanish(theatre: Theatre, goneAt: (seconds: number) => number) {
  const { body, gem: { metal } } = theatre;
  const die = skinOf(body);
  if (!die) return;
  // Written as it is seen: this comes after the light and the colours of the screen.
  const uniforms = { uGone: { value: 0 }, uGlow: { value: new Color(metal[1]).convertLinearToSRGB() } };
  const matters = die.material.map((matter) => vanishing(matter, uniforms));
  const remains = new Mesh<BufferGeometry>(die.geometry, matters);
  theatre.put(remains, { order: 0 }, matters, (seconds) => {
    die.visible = false;
    remains.visible = seconds < GONE + 0.1;
    uniforms.uGone.value = goneAt(seconds);
    remains.position.copy(body.position);
    remains.quaternion.copy(body.quaternion).multiply(die.quaternion);
    remains.scale.copy(body.scale);
  });
}

/** The dust around it did not settle where it was: that place is all that is left of it. */
const paintTrace = () => paintTexture(512, (context, radius) => {
  const unit = radius / 2.4;
  /** From the middle to the side of a hexagon that stands on its tip. */
  const sideAt = (angle: number) => 0.86 / Math.cos(((angle + TAU / 12) % (TAU / 6)) - TAU / 12);
  const haze = context.createRadialGradient(0, 0, unit * 0.8, 0, 0, unit * 2.3);
  ([[0, 0.46], [0.35, 0.26], [1, 0]] as const).forEach(([at, share]) => haze.addColorStop(at, `rgb(206 194 170 / ${share})`));
  context.fillStyle = haze;
  context.beginPath();
  context.arc(0, 0, unit * 2.3, 0, TAU);
  for (let corner = 0; corner < 6; corner += 1) context[corner ? 'lineTo' : 'moveTo'](Math.sin((corner / 6) * TAU) * unit * 0.99, Math.cos((corner / 6) * TAU) * unit * 0.99);
  context.closePath();
  context.fill('evenodd');
  for (let grain = 0; grain < 2200; grain += 1) {
    const [angle, away] = [Math.random() * TAU, Math.random() ** 0.8 * 1.4];
    const reach = (sideAt(angle) + 0.03 + away) * unit;
    context.fillStyle = `rgb(214 203 180 / ${(1 - away / 1.4) ** 1.5 * between(0.2, 0.85)})`;
    context.beginPath();
    context.arc(Math.cos(angle) * reach, Math.sin(angle) * reach, between(0.8, 2.6), 0, TAU);
    context.fill();
  }
});

export const vanished: Triumph = (theatre) => {
  const { gem: { metal } } = theatre;
  theatre.lasts(3.2);
  const progress = (seconds: number) => clamp01((seconds - GOES) / (GONE - GOES));
  theatre.lead((seconds) => {
    const flown = clamp01(seconds / 0.4);
    // Lighter and lighter.
    return { lift: 0.7 * 4 * flown * (1 - flown) + 0.35 * ease(progress(seconds)), turn: -0.08 * ease(progress(seconds)), isGone: progress(seconds) > 0.72 };
  });
  // Its light wavers, then goes out.
  theatre.sheet({
    map: paintSpot(channelsOf(metal[1]), 0.14), additive: true, order: 1, z: 0.01,
  }, (seconds) => ({ width: 5.6 + 1.6 * progress(seconds), opacity: (0.5 + 0.14 * Math.sin(seconds * 33)) * envelope(seconds, [FADES - 0.2, FADES + 0.1, GOES + 0.4, GONE]) }));
  theatre.sheet({ map: paintTrace(), order: 0, z: 0.006 }, (seconds) => ({ width: 4.8, opacity: 0.66 * ease((seconds - GOES) / 1) }));
  vanish(theatre, (seconds) => 1.55 * progress(seconds) ** 1.12);

  /** What each grain of it does: it stays a moment, then the wind has it, in long waves. */
  const grainOf = (index: number, count: number, size: number) => {
    const [angle, away] = [around(index, count, 2), Math.sqrt(Math.random()) * 0.98];
    const [x, y] = [Math.cos(angle) * away, Math.sin(angle) * away];
    const start = GOES + 0.05 + (GONE - GOES) * 0.78 * clamp01(0.5 - 0.42 * (x * WIND_X + y * WIND_Y) + between(-0.12, 0.12));
    const [speed, lasts, sway, wave, lean] = [between(1.6, 4.2), between(0.75, 1.35), between(0, TAU), between(0.12, 0.42), between(-0.3, 0.42)];
    return (seconds: number) => {
      const age = seconds - start;
      if (age <= 0 || age >= lasts) return null;
      const [flown, share] = [speed * (0.35 * age + 1.05 * age ** 2), age / lasts];
      const aside = wave * Math.sin(sway + age * 5) * Math.min(1, age * 3) + lean * flown * 0.4;
      return {
        x: x + WIND_X * flown - WIND_Y * aside, y: y + WIND_Y * flown + WIND_X * aside, turn: sway + age * 3, width: size * easeOut(age / 0.12) * (1 - share ** 2),
      };
    };
  };
  const [ashes, embers] = [90, 120];
  theatre.swarm(ashes, { colors: [0xcfc3aa, 0x8f8571, 0x4a4640, 0xe8dec8], order: 3, z: 1.7 }, (index) => grainOf(index, ashes, between(0.04, 0.11)), () => 0.9);
  const tones = metal.slice(0, 3).map((tone) => Number.parseInt(tone.slice(1), 16));
  theatre.swarm(embers, {
    map: paintSpot('255 255 255', 0.32), colors: [...tones, 0xffffff], additive: true, order: 5, z: 1.9,
  }, (index) => grainOf(index, embers, between(0.12, 0.34)));
  const glints = 12;
  theatre.swarm(glints, {
    map: paintGlint('#fffaf0'), additive: true, order: 6, z: 2,
  }, (index) => grainOf(index, glints, between(0.4, 0.75)));
  const wisps = 9;
  theatre.swarm(wisps, {
    map: puffOnce(), colors: tones, order: 2, z: 1.6,
  }, (index) => grainOf(index, wisps, between(1.3, 2.3)), () => 0.24);
};
