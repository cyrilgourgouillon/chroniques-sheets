import { Matrix4, Mesh, Vector3 } from 'three';
import {
  between, clamp01, easeOut, TAU,
} from '../criticalEffect';
import { paintTexture } from '../textures';
import { stampOnce } from '../triumphs/dragon';
import { addGrains, type Speck } from '../triumphs/grains';
import { createCoin } from '../triumphs/hoard';
import { addPlane } from '../triumphs/plane';
import { matterOf } from '../triumphs/solids';
import { ease } from '../triumphs/sky';
import { stageIn, type Triumph } from '../triumphs/theatre';
import { paintShade } from './mishaps';

/** The golden die falls back into the hoard. There is none: only dust, one copper coin, and what was living in the purse. */
const LANDS = 0.5;
const [DROPS, ROLLS, TIRES, LIES] = [1.12, 1.5, 2.45, 3.12];
const COIN = 0.56;
/** Where the coin touches the ground, and how far it goes around the die. */
const [FIRST, LAP] = [TAU * 0.25, TAU * 0.72];

/** Seen from above, its wings open. */
const paintMoth = () => paintTexture(128, (context, radius) => {
  context.scale(radius / 100, radius / 100);
  for (const side of [-1, 1]) {
    context.save();
    context.scale(side, 1);
    context.fillStyle = '#c9baa0';
    context.fill(new Path2D('M4 2C40 0 72 26 50 58C30 74 10 44 4 24Z'));
    context.fillStyle = '#a8977c';
    context.fill(new Path2D('M4 -14C30 -78 94 -70 84 -20C70 6 30 14 4 6Z'));
    context.fillStyle = 'rgb(84 68 50 / 0.75)';
    for (const [x, y, size] of [[60, -44, 9], [38, 34, 7]]) {
      context.beginPath();
      context.arc(x, y, size, 0, TAU);
      context.fill();
    }
    context.strokeStyle = '#8d7c63';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(3, -26);
    context.quadraticCurveTo(8, -52, 24, -60);
    context.stroke();
    context.restore();
  }
  context.fillStyle = '#6c5b45';
  context.beginPath();
  context.ellipse(0, 4, 7, 32, 0, 0, TAU);
  context.fill();
});

/** What a hoard leaves once it is gone: centuries of dust, which the fall sends up. It rolls outwards, golden at first, then thins out. */
const DUST = /* glsl */`
void main() {
  vec2 at = vAt / uSmall;
  float away = length(at);
  vec2 out_ = at / max(away, .05);
  // It keeps rolling on itself as it goes.
  vec2 bent = texture2D(uClouds, at * .055 - out_ * uGrown * .1 + vec2(0., -uTime * .02)).rg - .5;
  vec2 rolled = at * .1 - out_ * uGrown * .34 + bent * .3;
  float broad = texture2D(uClouds, rolled).r, small = texture2D(uClouds, at * .23 - out_ * uGrown * .5 + bent * .5).g;
  float lump = broad * .68 + small * .4;
  float front = uGrown * 5.7, edge = front - away + (lump - .55) * 2.6;
  float dense = smoothstep(0., 1.5, edge) * mix(1., smoothstep(-.2, 2.6, away - uClear * 3.4), uClear) * smoothstep(.28, .78, lump + .16);
  dense *= smoothstep(6.4, 5., away);
  // Lit by the die, from inside: each roll has a bright side and a dark one.
  float side = lump - (texture2D(uClouds, rolled - out_ * .035).r * .68 + texture2D(uClouds, at * .23 - out_ * uGrown * .5 + bent * .5 - out_ * .05).g * .4);
  float lit = clamp(.5 - side * 3.4 + .3 * exp(-away * .35), 0., 1.);
  vec3 gold = mix(vec3(.42, .24, .07), vec3(1., .82, .46), lit), grey = mix(vec3(.2, .17, .14), vec3(.6, .53, .43), lit);
  vec3 color = mix(gold, grey, uAged) + vec3(1., .66, .2) * uGlow * exp(-away * .62) * .7;
  dense *= uShown * uPart;
  gl_FragColor = vec4(color * dense, dense);
}`;
/** A few specks of gold, all that there is of it. They hang in the light, and settle. */
const MOTES = /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  float gone = 1. - exp(-2.2 * age);
  at.xy += vec2(cos(own.x), sin(own.x)) * own.y * gone + vec2(sin(own.z + age * 1.3) * .25, .5 * gone - .3 * age * age * .5);
  float turning = pow(.5 + .5 * sin(own.z * 7. + age * 4.), 4.);
  size *= smoothstep(0., .15, age) * max(0., 1. - age / own.w);
  light = vec4(vec3(.45 + 1.1 * turning), .1);
}`;

export const dusty: Triumph = (theatre) => {
  theatre.lasts(3.45);
  theatre.lead((seconds) => {
    const progress = clamp01(seconds / LANDS);
    const age = seconds - LANDS;
    const hit = age > 0 ? Math.exp(-9 * age) : 0;
    return { lift: 4 * progress * (1 - progress) * 3.1, turn: TAU * easeOut(seconds / 0.75) + 0.1 * Math.sin(age * 34) * hit };
  });
  theatre.strike({ at: LANDS, shake: 0.2 });
  // Under the die, then a thinner one that goes over it.
  ([[1, 1, 0.03], [0.55, 5, 1.9]] as const).forEach(([part, order, z]) => addPlane(theatre, DUST, {
    uGrown: 0, uClear: 0, uAged: 0, uGlow: 0, uShown: 0, uPart: part, uSmall: 1,
  }, { size: 12.8, order, z }, (seconds, span) => {
    const age = seconds - LANDS;
    return age > 0 && seconds < 3.2 ? {
      uGrown: 1 - Math.exp(-2.7 * age) + 0.05 * age,
      // The die comes out of it first.
      uClear: ease((age - (part < 1 ? 0.12 : 0.55)) / (part < 1 ? 0.7 : 1.5)),
      uAged: ease((age - 0.3) / 1.3),
      uGlow: Math.exp(-2.6 * age),
      uShown: 0.95 * (1 - ease((age - 0.9) / 1.75)),
      uPart: part,
      uSmall: stageIn(span),
    } : null;
  }));
  addGrains(theatre, Array.from({ length: 150 }, (_, index): Speck => ({
    from: [between(-0.8, 0.8), between(-0.8, 0.6), 1], start: LANDS + between(0, 0.35), own: [between(0, TAU), between(0.8, 5), between(0, TAU), between(1.4, 2.6)], tone: [0xffd98a, 0xffc04a, 0xfff2cc][index % 3], size: 0.07 + 0.12 * Math.random() ** 2,
  })), { flight: MOTES, until: 3.44, order: 6 });

  const stamp = stampOnce();
  const copper = matterOf(theatre, {
    color: 0xd98350, metalness: 1, roughness: 0.3, envMapIntensity: 1.7, emissive: 0x4a1c08, emissiveIntensity: 0.4, bumpMap: stamp, bumpScale: 2.4,
  });
  const coin = new Mesh(createCoin(), copper);
  const [along, axis, across, basis] = [new Vector3(), new Vector3(), new Vector3(), new Matrix4()];
  /** Where it is around the die, how much it leans, and which way. */
  const courseAt = (seconds: number) => {
    const rolled = clamp01((seconds - ROLLS) / (TIRES - ROLLS));
    const share = 1 - (1 - rolled) ** 1.7;
    const settled = clamp01((seconds - TIRES) / (LIES - TIRES));
    const reach = 2.35 - 0.35 * share;
    return {
      reach,
      angle: FIRST + LAP * share,
      // It lies down slowly, then all at once, and rattles faster and faster.
      lean: 0.1 + 0.34 * rolled ** 2 + (TAU / 4 - 0.44) * settled ** 1.5,
      swing: settled > 0 ? TAU * (1.1 * settled + 5.4 * settled ** 3.2) * (1 - 0.02 * settled) : 0,
    };
  };
  theatre.put(coin, { order: 3, z: 0 }, [coin.geometry, copper, stamp], (seconds) => {
    coin.visible = seconds > DROPS;
    if (!coin.visible) return;
    const {
      reach, angle, lean, swing,
    } = courseAt(seconds);
    const falling = clamp01((seconds - DROPS) / (ROLLS - DROPS));
    const hop = seconds > ROLLS ? Math.max(0, 2.6 * (seconds - ROLLS) - 13 * (seconds - ROLLS) ** 2) : 0;
    const facing = angle + swing;
    axis.set(Math.cos(facing) * Math.cos(lean), Math.sin(facing) * Math.cos(lean), Math.sin(lean));
    along.set(-Math.sin(facing), Math.cos(facing), 0);
    across.crossVectors(along, axis);
    coin.quaternion.setFromRotationMatrix(basis.makeBasis(along, axis, across));
    // It rolls on its rim without slipping.
    coin.rotateY(-((angle - FIRST) * reach) / COIN - (1 - falling) * 5);
    coin.position.set(theatre.x + Math.cos(angle) * reach, theatre.y + Math.sin(angle) * reach, COIN * Math.cos(lean) + 0.07 + hop + 13 * (1 - falling ** 2));
    coin.scale.setScalar(COIN);
    copper.envMapRotation.set(0.4, 0, Math.min(seconds, LIES) * 1.4);
  });
  theatre.sheet({ map: paintShade(0.7), order: 1, z: 0.01 }, (seconds) => {
    const { reach, angle, lean } = courseAt(seconds);
    const near = clamp01((seconds - DROPS) / (ROLLS - DROPS)) ** 2;
    return near > 0 ? {
      x: Math.cos(angle) * reach + 0.12, y: Math.sin(angle) * reach - 0.12, turn: angle, width: COIN * (1.3 + 1.5 * Math.sin(lean)), height: COIN * 2.8, opacity: 0.85 * near,
    } : null;
  });

  // It had been a while since anybody opened it.
  theatre.sheet({ map: paintMoth(), order: 7, z: 2.2 }, (seconds) => {
    const age = seconds - 1.6;
    if (age <= 0 || age > 1.7) return null;
    const beat = Math.abs(Math.cos(age * 21));
    const size = 1.35 * ease(age / 0.25);
    return {
      x: 0.2 + age * 1.5 + Math.sin(age * 6.5) * 0.5, y: 0.6 + age * 1.55 + Math.sin(age * 10) * 0.32, turn: -0.6 + Math.sin(age * 5.5) * 0.5, width: size * (0.28 + 0.72 * beat), height: size, opacity: 1 - clamp01((age - 1.2) / 0.38),
    };
  });
};
