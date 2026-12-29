import {
  AdditiveBlending, CylinderGeometry, DoubleSide, Euler, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, RepeatWrapping, Vector3,
} from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { jaggedLine, paintBeam, type Point } from '../ribbons';
import { once, paintTexture } from '../textures';
import { tinted } from '../tinted';
import {
  addShockwave, paintRuneBand, paintRunes, paintSeal, paintStar,
} from './decor';
import { addGrains } from './grains';
import {
  addBreaths, beatsAt, escapees, ESCAPING, sparksOfSouls, swirling,
} from './haunt';
import { paintSpot } from './props';
import { createPainting } from './shaders';
import { ease } from './sky';
import {
  fitted, pop, type Span, type Theatre, type Triumph,
} from './theatre';

const UPWARDS = new Vector3(0, 0, 1);

/** Somebody, long ago: hollows where there were eyes, and a mouth that still asks. The tail is down. */
const paintSoul = () => paintTexture(128, (context, radius) => {
  context.scale(radius / 100, radius / 100);
  const light = context.createLinearGradient(0, -84, 0, 98);
  light.addColorStop(0, 'rgb(255 228 232 / 0.92)');
  light.addColorStop(0.35, 'rgb(255 140 160 / 0.6)');
  light.addColorStop(1, 'rgb(214 30 66 / 0)');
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
    hollow.addColorStop(0, 'rgb(34 3 10 / 0.95)');
    hollow.addColorStop(0.55, 'rgb(34 3 10 / 0.8)');
    hollow.addColorStop(1, 'rgb(34 3 10 / 0)');
    context.fillStyle = hollow;
    context.fillRect(-1, -1, 2, 2);
    context.restore();
  }
});

export const SOULS = 12;
const TRAIL = 14;
/** They leave one after the other, all at the same pace: the circle stays round. */
const [APART, PACE] = [0.1, 2.5];

export const runesOnce = once(() => paintRunes('255 84 112'));
export const starOnce = once(() => paintStar('255 84 112'));

interface Procession {
  placeOf: (index: number, seconds: number) => { x: number; y: number };
  /** How large each of them is. */
  shine: (index: number, seconds: number) => number;
  /** The light of what they leave behind. */
  trail: (seconds: number) => number;
  /** They are dragged, feet first. */
  isPulled?: boolean;
}

/** Those that it keeps, on their way out or back. */
export function addSouls({ swarm }: Theatre, {
  placeOf, shine, trail, isPulled = false,
}: Procession) {
  swarm(SOULS * TRAIL, {
    map: paintSpot('255 58 92', 0.15), additive: true, order: 3, z: 1.7,
  }, (piece) => {
    const [index, rank] = [Math.floor(piece / TRAIL), piece % TRAIL];
    return (seconds) => {
      const then = seconds - (rank + 1) * 0.034;
      const size = shine(index, then) * (0.95 - rank * 0.06);
      return size > 0 ? { ...placeOf(index, then), width: size } : null;
    };
  }, trail);
  swarm(SOULS, { map: paintSoul(), order: 4, z: 1.75 }, (index) => (seconds) => {
    const size = shine(index, seconds);
    if (!size) return null;
    const [now, next] = [placeOf(index, seconds), placeOf(index, seconds + 0.03)];
    return {
      ...now, turn: Math.atan2(next.y - now.y, next.x - now.x) + (isPulled ? TAU / 4 : -TAU / 4) + Math.sin(seconds * 9 + index) * 0.16, width: size * 0.8, height: size * 1.1,
    };
  }, () => 0.95);
}

/** A picture that is drawn all around, from its top, as if by a hand. The hand burns. */
const TRACED = /* glsl */`
uniform sampler2D uMap;
uniform float uDrawn, uLight;
varying vec2 vUv;
void main() {
  vec2 place = vUv - .5;
  float around = fract(atan(place.x, place.y) / 6.2831853 + 1.);
  float left = uDrawn - around;
  if (left < 0.) discard;
  vec4 line = texture2D(uMap, vUv);
  float hot = uDrawn < 1. ? exp(-left * 26.) : 0.;
  gl_FragColor = vec4(mix(line.rgb, vec3(1., .93, .94), hot * .8) * (1. + 2.2 * hot), line.a * uLight);
}`;

/** When the circle is closed, when the star is, when the spell is cast, and when it is over. */
const [TRACED_AT, STARRED, CAST, ENDS, OVER] = [0.78, 1.02, 1.24, 3.05, 3.7];
const [CIRCLE, POINTS] = [10.8, 7];
const TIP = CIRCLE * 0.355;
const tipAt = (point: number, share = 1): Point => [Math.sin((point / POINTS) * TAU) * TIP * share, Math.cos((point / POINTS) * TAU) * TIP * share];
/** From one branch to the third one after it, until it comes back: one line. */
const STAR = Array.from({ length: POINTS }, (_, side) => {
  const [[fromX, fromY], [toX, toY]] = [tipAt(side * 3), tipAt(side * 3 + 3)];
  return Array.from({ length: 12 }, (__, step): Point => [fromX + ((toX - fromX) * step) / 12, fromY + ((toY - fromY) * step) / 12]);
}).flat().concat([tipAt(0)]);
/** The bands of letters around the die: how wide, how high, which way they lean, and how fast they turn. */
const BANDS = [
  {
    reach: 1.75, high: 0.5, lean: [0.62, 0.2], pace: 2.3, late: 0,
  }, {
    reach: 2.35, high: 0.44, lean: [-0.75, 0.5], pace: -1.7, late: 0.1,
  }, {
    reach: 3, high: 0.38, lean: [0.35, -0.95], pace: 1.25, late: 0.2,
  },
] as const;
const bandOnce = once(() => Object.assign(paintRuneBand('255 176 190'), { wrapS: RepeatWrapping }));
const sealOnce = once(() => paintSeal('255 120 142'));

/** A spell, from its first line to its last word: the glyph draws itself, its branches light up, and the die takes all of it. */
export const phylactery: Triumph = (theatre) => {
  const { x, y } = theatre;
  theatre.lasts(4);
  theatre.strike({ at: CAST, shake: 0.14 }, { at: ENDS + 0.32, shake: 0.05 });
  const held = (seconds: number) => envelope(seconds, [CAST, CAST + 0.4, ENDS, ENDS + 0.4]);
  theatre.lead((seconds) => {
    const [called, up] = [0.05 * envelope(seconds, [STARRED - 0.1, CAST - 0.02, CAST, CAST + 0.05]), ease(held(seconds))];
    return {
      lift: 1.15 * up + 0.12 * Math.sin(seconds * 3.1) * up, turn: Math.sin(seconds * 63) * called + TAU * easeOut((seconds - CAST) / 1.1), size: 1 + 0.12 * up,
    };
  });
  // It breathes in until the spell is cast, then out. And its heart beats, faster and faster.
  const heart = beatsAt([0.12, 0.62, 0.98, CAST, 1.85, 2.4, 2.9]);
  addBreaths(theatre, (seconds) => ({
    ...heart(seconds), beat: heart(seconds).beat * (1 - ease((seconds - ENDS) / 0.5)), power: 1.15 * envelope(seconds, [0, 0.5, ENDS, OVER]), flow: seconds < CAST ? seconds * 0.3 : CAST * 0.3 - (seconds - CAST) * 0.42,
  }));
  addGrains(theatre, sparksOfSouls(620, [0.05, CAST - 0.55]), { flight: swirling(''), until: CAST + 0.4, order: 3 });
  addGrains(theatre, escapees(900, CAST), { flight: ESCAPING, until: ENDS + 0.5, order: 3 });

  // The two circles, the one in the other, that do not turn the same way.
  const undone = (seconds: number) => 1 - ease((seconds - ENDS - 0.1) / (OVER - ENDS - 0.1));
  ([[runesOnce(), CIRCLE, 0, 0.3, 1], [runesOnce(), CIRCLE * 0.47, 0.42, -0.62, 0.8]] as const).forEach(([map, wide, from, pace, strength], rank) => {
    const uniforms = { uMap: { value: map }, uDrawn: { value: 0 }, uLight: { value: 0 } };
    const circle = new Mesh(new PlaneGeometry(1, 1), createPainting(TRACED, uniforms));
    theatre.put(circle, { order: rank, z: 0.006 + rank * 0.002 }, [circle.geometry, circle.material, map], (seconds, span) => {
      const drawn = ease((seconds - from) / (TRACED_AT - from * 0.6)) * undone(seconds);
      uniforms.uDrawn.value = drawn >= 0.999 ? 1 : drawn;
      // The small one steps back once the bands are there.
      uniforms.uLight.value = strength * (1 - 0.7 * rank * ease((seconds - CAST) / 0.5)) * (0.86 + 0.14 * Math.sin(seconds * 9 + rank)) * (1 + 0.9 * Math.exp(-5 * Math.max(0, seconds - CAST)) * Number(seconds > CAST));
      circle.visible = drawn > 0.002;
      circle.scale.setScalar(fitted(CIRCLE, span) * (wide / CIRCLE));
      circle.rotation.z = Math.max(0, seconds - TRACED_AT) * pace;
    });
  });
  const beam = paintBeam('rgb(255 240 243)', 'rgb(255 58 92');
  const share = (span: Span) => fitted(CIRCLE, span) / CIRCLE;
  const lit = (seconds: number) => 1 - ease((seconds - ENDS) / 0.4);
  theatre.thread(STAR, {
    width: 0.13, map: beam, additive: true, order: 2, z: 0.012,
  }, (seconds, span) => ({ drawn: clamp01((seconds - 0.34) / (STARRED - 0.34)), size: share(span), opacity: (0.85 - 0.6 * ease((seconds - CAST) / 0.5)) * lit(seconds) }));
  // At each of its branches, a seal, as soon as the line gets there.
  const branches = Array.from({ length: POINTS }, (_, side) => ({ point: (side * 3) % POINTS, at: 0.34 + ((STARRED - 0.34) * side) / POINTS }));
  theatre.swarm(POINTS, {
    map: sealOnce(), additive: true, order: 3, z: 0.02,
  }, (index) => {
    const { point, at } = branches[index];
    const [left, up] = tipAt(point);
    return (seconds, span) => {
      const size = pop((seconds - at) / 0.32) * lit(seconds) * (1 + 0.35 * Math.exp(-7 * Math.abs(seconds - CAST)));
      return size > 0 ? {
        x: left * share(span), y: up * share(span), turn: (index % 2 ? 1 : -1) * seconds * 1.6, width: 1.75 * size * share(span),
      } : null;
    };
  });
  // All that they hold goes to the die at once.
  const bolts = Array.from({ length: POINTS * 2 }, (_, index) => jaggedLine(tipAt(index % POINTS, 0.86), tipAt(index % POINTS, 0.16), 12, 0.2));
  ([bolts.slice(0, POINTS), bolts.slice(POINTS)]).forEach((lines, rank) => theatre.strokes(lines, {
    width: 0.2, map: beam, additive: true, order: 5, z: 0.5,
  }, (seconds, span) => {
    const struck = envelope(seconds, [STARRED + 0.02, STARRED + 0.08, CAST + 0.1, CAST + 0.34]);
    // They never strike twice at the same place.
    return { drawn: struck > 0 ? 1 : 0, size: share(span), opacity: struck * (Math.floor(seconds * 26) % 2 === rank ? 1 : 0.18) };
  }));
  theatre.sheet({
    map: paintSpot('255 214 222', 0.14), additive: true, order: 4, z: 1.2,
  }, (seconds) => ({ width: 3 + 7 * easeOut((seconds - CAST + 0.05) / 0.4), opacity: 0.95 * envelope(seconds, [STARRED, CAST, CAST + 0.06, CAST + 0.6]) }));
  addShockwave(theatre, {
    at: CAST, light: '255 108 134', reach: 14, lasts: 0.85,
  });

  // The words themselves, that go round it: they pass behind the die, then in front of it.
  const letters = bandOnce();
  BANDS.forEach(({
    reach, high, lean: [leanX, leanY], pace, late,
  }) => {
    const words = tinted(new MeshBasicMaterial({
      map: letters, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, toneMapped: false,
    }));
    const band = new Mesh(new CylinderGeometry(reach, reach, high, 80, 1, true).rotateX(TAU / 4), words);
    const spin = new Quaternion();
    theatre.put(band, { order: 6, z: 1 }, [band.geometry, words, letters], (seconds, span) => {
      const age = seconds - CAST - late;
      const shut = ease((seconds - ENDS - 0.2 + late) / 0.4);
      const size = pop(age / 0.5) * (1 - 0.94 * shut);
      band.visible = size > 0.02 && shut < 1;
      if (!band.visible) return;
      band.position.set(x, y, 1.6);
      band.scale.setScalar(size * Math.min(1, share(span) * 1.08));
      band.quaternion.setFromEuler(new Euler(leanX + 0.5 * Math.sin(seconds * 0.9 + late * 9), leanY + 0.4 * Math.cos(seconds * 0.8 + late * 7), 0)).multiply(spin.setFromAxisAngle(UPWARDS, pace * seconds));
      words.opacity = 0.95 * (1 - shut) * (0.9 + 0.1 * Math.sin(seconds * 21));
    });
  });

  const souls = Array.from({ length: SOULS }, (_, index) => ({
    start: CAST + 0.12 + index * APART, first: index * (TAU / SOULS + APART * PACE), size: between(0.85, 1.25),
  }));
  const placeOf = (index: number, seconds: number) => {
    const { start, first } = souls[index];
    const age = Math.max(0, seconds - start);
    const [angle, reach] = [first + PACE * age, 0.7 + age * 3];
    return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach * 0.86 + age ** 2 * 0.9 };
  };
  addSouls(theatre, {
    placeOf, shine: (index, seconds) => envelope(seconds - souls[index].start, [0, 0.3, 0.95, 1.5]) * (1 - ease((seconds - OVER + 0.15) / 0.4)) * souls[index].size, trail: (seconds) => 0.27 * (1 - ease((seconds - ENDS) / 0.6)),
  });
  // What the lines throw as they are drawn, then what goes up with the spell.
  const embers = 90;
  theatre.swarm(embers, {
    map: paintSpot('255 190 202', 0.3), additive: true, order: 5, z: 0.3,
  }, (index) => {
    const isDrawn = index < 34;
    const start = isDrawn ? (index / 34) * TRACED_AT : CAST + ((index - 34) / 56) * 1.4;
    const [size, speed, sway] = [between(0.08, 0.24), between(1.2, 3.4), between(0, TAU)];
    return (seconds, span) => {
      const age = seconds - start;
      const left = envelope(age, [0, 0.06, 0.4, isDrawn ? 0.7 : 1.3]);
      if (!left) return null;
      const angle = isDrawn ? TAU * ease(start / TRACED_AT) : sway;
      const reach = fitted(CIRCLE, span) * (isDrawn ? 0.43 : 0.1 + 0.33 * ((index * 0.618) % 1));
      const out = isDrawn ? speed * 0.35 * age : 0;
      return { x: Math.sin(angle) * (reach + out), y: Math.cos(angle) * (reach + out) + (isDrawn ? 0 : speed * age), width: size * left };
    };
  });
};
