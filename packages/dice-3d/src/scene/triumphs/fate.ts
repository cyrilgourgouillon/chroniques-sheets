import {
  Curve, Mesh, TubeGeometry, Vector3,
} from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import type { Point } from '../ribbons';
import { once, paintTexture } from '../textures';
import { addShockwave } from './decor';
import { addGrains, type Speck } from './grains';
import { addHours, sandFlight } from './hours';
import { addGlints, paintSpot } from './props';
import { ease } from './sky';
import { matterOf } from './solids';
import {
  fitted, pop, type Span, type Theatre, type Triumph,
} from './theatre';

/** How many petals each thread draws, how far it goes, and how it is turned. */
export const THREADS = [
  {
    petals: 5, reach: 2.5, depth: 1.25, phase: 0, isGold: true,
  },
  {
    petals: 5, reach: 2.5, depth: 1.25, phase: Math.PI, isGold: false,
  },
  {
    petals: 8, reach: 3.7, depth: 0.55, phase: 0, isGold: true,
  },
  {
    petals: 8, reach: 3.7, depth: 0.55, phase: Math.PI, isGold: false,
  },
] as const;
export const STEPS = 300;
const BEADS = 8;
/** How often the two strands of a thread go around each other, and how far apart they are. */
const TWISTS = 30;
export const STRAND = 0.036;

type Thread = (typeof THREADS)[number];
const pointOf = ({
  petals, reach, depth, phase,
}: Thread, share: number): Point => {
  const angle = share * TAU;
  const distance = reach + Math.sin(angle * petals + phase) * depth;
  return [Math.cos(angle) * distance, Math.sin(angle) * distance];
};

/** One strand of a thread, wound around the way it goes. */
export class Strand extends Curve<Vector3> {
  constructor(private readonly thread: Thread, private readonly side: 0 | 1) { super(); }

  override getPoint(share: number, target = new Vector3()) {
    const [x, y] = pointOf(this.thread, share);
    const [nextX, nextY] = pointOf(this.thread, share + 0.001);
    const along = Math.hypot(nextX - x, nextY - y) || 1;
    const turn = share * TAU * TWISTS + this.side * Math.PI;
    const aside = Math.cos(turn) * STRAND;
    // Over at one crossing, under at the next one.
    const woven = Math.cos(share * TAU * this.thread.petals + this.thread.phase) * 0.13;
    return target.set(x - ((nextY - y) / along) * aside, y + ((nextX - x) / along) * aside, 0.24 + woven + Math.sin(turn) * STRAND);
  }
}

const NUMERALS = ['XX', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX'];
/** The hours of a d20, engraved in light. The last one is at the top. */
const paintDial = () => paintTexture(1024, (context, radius) => {
  context.strokeStyle = 'rgb(255 214 130)';
  context.fillStyle = 'rgb(255 226 160)';
  context.shadowColor = 'rgb(255 170 60)';
  context.shadowBlur = radius * 0.02;
  for (const [reach, width] of [[0.97, 0.008], [0.94, 0.003], [0.77, 0.004], [0.74, 0.0025], [0.3, 0.003]]) {
    context.lineWidth = radius * width;
    context.beginPath();
    context.arc(0, 0, radius * reach, 0, TAU);
    context.stroke();
  }
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `600 ${Math.round(radius * 0.085)}px Georgia, 'Times New Roman', serif`;
  NUMERALS.forEach((numeral, hour) => {
    context.save();
    context.rotate((hour / NUMERALS.length) * TAU);
    context.fillText(numeral, 0, -radius * 0.855);
    context.lineWidth = radius * 0.004;
    for (let minute = 0; minute < 5; minute += 1) {
      context.beginPath();
      context.moveTo(0, -radius * (minute ? 0.755 : 0.72));
      context.lineTo(0, -radius * 0.77);
      context.stroke();
      context.rotate(TAU / NUMERALS.length / 5);
    }
    context.restore();
  });
});
/** A hand of the dial, pointing up from the middle. */
const paintHand = () => paintTexture(512, (context, radius) => {
  context.fillStyle = 'rgb(255 232 176)';
  context.shadowColor = 'rgb(255 170 60)';
  context.shadowBlur = radius * 0.05;
  context.scale(radius / 100, radius / 100);
  context.beginPath();
  context.moveTo(0, -97);
  context.bezierCurveTo(5, -78, 9, -72, 3, -60);
  context.lineTo(1.6, -20);
  context.lineTo(-1.6, -20);
  context.lineTo(-3, -60);
  context.bezierCurveTo(-9, -72, -5, -78, 0, -97);
  context.fill();
});
export const dialOnce = once(paintDial);
export const handOnce = once(paintHand);
/** When the hand stops, on the twentieth hour. */
const STRIKES = 1.9;
/** It needs a little longer than the others: an hour cannot be hurried. */
const ENDS = 3.95;
/** How long each thread takes to come back where it began: until the hour strikes. */
const WEAVES = STRIKES - 0.3;

/** What the threads are spun from: gold, then silver. */
export const silksOf = (theatre: Theatre) => [[0xffcb5c, 0x5c3a00], [0xf4f2ff, 0x3a3a5c]].map(([color, emissive]) => matterOf(theatre, {
  color, emissive, emissiveIntensity: 0.4, metalness: 1, roughness: 0.2, envMapIntensity: 2.3,
}));

/** The sand of the hours: thousands of grains, that all turn the same way. */
export const sandOf = (count: number) => Array.from({ length: count }, (_, index): Speck => ({
  from: [0, 0, 0.5], start: between(0, 0.7), own: [1.2 + 3.5 * Math.random() ** 0.8, between(0, TAU), between(0, TAU), Math.random()], tone: [0xffd98a, 0xffb84a, 0xfff2cc, 0xe08a2c][index % 4], size: 0.05 + 0.1 * Math.random() ** 2,
}));
/** Once the hour has struck, it leaves in every direction. */
const RELEASED = /* glsl */`
  float gone = uTime - ${STRIKES.toFixed(2)};
  if (gone > 0.) {
    vec2 way = vec2(cos(turn), sin(turn)) * (2. + 9. * own.w);
    at.xy += way * (1. - exp(-2.2 * gone)) / 2.2;
    trail = way * exp(-2.2 * gone) * .07 + trail * exp(-3. * gone);
    size *= max(0., 1. - gone / (.8 + .7 * own.w)) * (1. + .6 * exp(-4. * gone));
  }`;

/** Gold and silver, the threads cross each other around the die, until the pattern closes. It was written. */
export const fate: Triumph = (theatre) => {
  const [gold, silver] = silksOf(theatre);
  theatre.lasts(ENDS);
  const dialAt = (seconds: number) => envelope(seconds, [0, 0.35, 3.25, 3.85]);
  theatre.sheet({
    map: dialOnce(), additive: true, order: 0, z: 0.006,
  }, (seconds, span) => ({ width: fitted(10.5, span) * (0.86 + 0.14 * easeOut(seconds / 0.7)), opacity: 0.95 * dialAt(seconds) }));
  addHours(theatre, (seconds) => {
    const left = 1 - clamp01(seconds / STRIKES);
    const age = seconds - STRIKES;
    return {
      hand: -(left ** 1.35 * 1.05), hour: 0, runs: clamp01(seconds / 0.3) * (1 - ease(age / 0.3)), shown: dialAt(seconds), struck: age > 0 ? (0.35 + 0.95 * Math.exp(-3 * age)) * (1 - ease((seconds - 3) / 0.7)) : 0, wrong: 0, crack: 0,
    };
  });
  addGrains(theatre, sandOf(900), { flight: sandFlight(RELEASED), until: STRIKES + 1.6, order: 2 });
  // The hours run, then stop dead: it could only be this one.
  [[1, 1.05], [0.68, 0.34]].forEach(([size, turns], index) => theatre.sheet({
    map: handOnce(), additive: true, order: 1, z: 0.008 + index * 0.001,
  }, (seconds, span) => {
    const left = 1 - clamp01(seconds / STRIKES);
    const shiver = seconds > STRIKES ? Math.exp(-7 * (seconds - STRIKES)) * Math.sin((seconds - STRIKES) * 30) * 0.07 : 0;
    return { width: fitted(10.5, span) * 0.75 * size, turn: left ** 1.35 * turns * TAU + shiver, opacity: dialAt(seconds) };
  }));
  addShockwave(theatre, {
    at: STRIKES, light: '255 206 120', reach: 14, lasts: 0.8,
  });
  theatre.strike({ at: STRIKES, shake: 0.14 });
  const turnAt = (index: number, seconds: number) => (index < 2 ? 0.22 : -0.16) * seconds;
  /** It stays inside of the hours. Once whole, it beats once like a heart, then lets go. */
  const sizeAt = (seconds: number, span: Span) => (fitted(10.5, span) / 10.5) * 0.92 * (1 + envelope(seconds, [STRIKES - 0.02, STRIKES + 0.12, STRIKES + 0.16, STRIKES + 0.6]) * 0.08);
  const opacityAt = (seconds: number) => envelope(seconds, [0, 0.1, 3.1, 3.8]);
  THREADS.forEach((thread, index) => ([0, 1] as const).forEach((side) => {
    const strand = new TubeGeometry(new Strand(thread, side), STEPS, STRAND * 1.02, 5);
    const matter = thread.isGold ? gold : silver;
    const mesh = new Mesh(strand, matter);
    mesh.frustumCulled = false;
    const whole = strand.index?.count ?? 0;
    theatre.put(mesh, { order: 2, z: 0 }, [strand, matter], (seconds, span) => {
      // Woven from one end, and in the end undone from the same one.
      const woven = clamp01((seconds - 0.05 - index * 0.08) / WEAVES);
      const undone = easeOut((seconds - 3.05 - index * 0.05) / 0.7);
      const from = Math.round(undone * STEPS) * 30;
      strand.setDrawRange(from, Math.max(0, Math.round(woven * STEPS) * 30 - from));
      mesh.visible = whole > 0 && undone < 1;
      mesh.scale.set(sizeAt(seconds, span), sizeAt(seconds, span), 1);
      mesh.rotation.z = turnAt(index, seconds);
      matter.envMapRotation.set(0.4, 0, seconds * 2.2);
    });
  }));
  // A bead leads each thread, and the others follow it.
  theatre.swarm(THREADS.length * BEADS, {
    map: paintSpot('255 244 214', 0.3), additive: true, order: 6, z: 0.5,
  }, (index) => {
    const which = index % THREADS.length;
    const rank = Math.floor(index / THREADS.length) / BEADS;
    return (seconds, span) => {
      const lead = Math.min(1, (seconds - 0.05 - which * 0.08) / WEAVES);
      const share = lead < 1 ? lead - rank * 0.3 : lead - rank + (seconds - WEAVES - 0.1) * 0.08;
      if (lead < 1 && share < 0) return null;
      const [x, y] = pointOf(THREADS[which], share);
      const [size, turn] = [sizeAt(seconds, span), turnAt(which, seconds)];
      return {
        x: (x * Math.cos(turn) - y * Math.sin(turn)) * size, y: (x * Math.sin(turn) + y * Math.cos(turn)) * size, width: (rank ? 0.32 : 0.62) * pop(seconds / 0.3),
      };
    };
  }, opacityAt);
  addGlints(theatre, 16, { color: '#fff1c4', reach: [1.6, 5] });
};
