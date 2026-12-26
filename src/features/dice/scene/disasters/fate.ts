import { Mesh, TubeGeometry } from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import {
  dialOnce, handOnce, sandOf, silksOf, STEPS, Strand, STRAND, THREADS,
} from '../triumphs/fate';
import { addGrains } from '../triumphs/grains';
import { addHours, sandFlight } from '../triumphs/hours';
import { paintSpot } from '../triumphs/props';
import { ease } from '../triumphs/sky';
import {
  fitted, thrown, type Span, type Triumph,
} from '../triumphs/theatre';

/** The hand comes to the twentieth hour, so slowly that one believes in it. Then it lets go, on the first. */
const [NEARS, SLIPS] = [1.5, 2];
const HOUR = TAU / 20;
const WIDE = 10.5;

/** The dial does not hold it any more: it runs out from below. */
const SPILT = /* glsl */`
  float gone = uTime - ${SLIPS.toFixed(2)} - .5 * own.w;
  if (gone > 0.) {
    at.x += (own.w - .5) * .8 * gone;
    at.y -= .6 * gone + (4. + 3. * own.w) * gone * gone;
    trail = mix(trail, vec2(0., -.34), min(1., gone * 5.));
    light.rgb = mix(light.rgb, vec3(.9, .3, .2), min(1., gone * 2.));
    size *= max(0., 1. - gone / 1.05);
  }`;

export const wrongHour: Triumph = (theatre) => {
  // Something still moves in it: it goes on until somebody sends it away, or it would freeze.
  theatre.lasts(Infinity);
  const silks = silksOf(theatre);
  theatre.lead((seconds) => {
    const start = seconds > SLIPS ? Math.exp(-7 * (seconds - SLIPS)) : 0;
    return { lift: 0.5 * Math.sin(clamp01(seconds / 0.4) * Math.PI) + 0.35 * start * Math.sin(Math.min(Math.PI, (seconds - SLIPS) * 14)), turn: Math.sin(seconds * 46) * 0.05 * start, x: Math.sin(seconds * 61) * 0.05 * start };
  });
  theatre.strike({ at: SLIPS + 0.05, shake: 0.2 });

  /** What is left of its light once the hour is wrong. */
  const wrong = (seconds: number) => ease((seconds - SLIPS) / 0.25);
  const shown = (seconds: number) => clamp01(seconds / 0.35);
  const handAt = (seconds: number) => {
    const left = 1 - clamp01(seconds / NEARS);
    // Half a minute to go. It hesitates.
    const near = 0.045 * (1 - ease((seconds - NEARS) / (SLIPS - NEARS)) * 0.55) + Math.sin(seconds * 31) * 0.006 * clamp01((seconds - NEARS + 0.2) / 0.3);
    if (seconds < SLIPS) return left ** 1.6 * 1.05 * TAU + near;
    const age = seconds - SLIPS;
    return -HOUR + (HOUR + 0.02) * Math.exp(-26 * age) + Math.sin(age * 38) * 0.05 * Math.exp(-8 * age);
  };
  for (const [color, light] of [[0xffffff, (seconds: number) => 0.95 * (1 - wrong(seconds))], [0xa86a78, (seconds: number) => 0.8 * wrong(seconds)]] as const) {
    theatre.sheet({
      map: dialOnce(), color, additive: true, order: 0, z: 0.006,
    }, (seconds, span) => ({ width: fitted(WIDE, span) * (0.86 + 0.14 * easeOut(seconds / 0.7)), opacity: light(seconds) * shown(seconds) }));
    [1, 0.68].forEach((size, index) => theatre.sheet({
      map: handOnce(), color, additive: true, order: 1, z: 0.008 + index * 0.001,
    }, (seconds, span) => ({
      width: fitted(WIDE, span) * 0.75 * size, turn: index ? 0.34 * TAU * (1 - clamp01(seconds / NEARS)) ** 1.6 : handAt(seconds), opacity: light(seconds) * shown(seconds) * (index ? 0.7 : 1),
    })));
  }
  addHours(theatre, (seconds) => {
    const age = seconds - SLIPS;
    return {
      hand: -(handAt(seconds) / TAU), hour: 1 / 20, runs: clamp01(seconds / 0.3) * (1 - ease((seconds - NEARS + 0.2) / 0.4)), shown: shown(seconds) * (1 - 0.75 * wrong(seconds)), struck: age > 0 ? 0.3 + 0.9 * Math.exp(-4 * age) : 0, wrong: wrong(seconds), crack: easeOut(age / 0.55),
    };
  });
  addGrains(theatre, sandOf(800), { flight: sandFlight(SPILT), until: SLIPS + 1.6, order: 2 });
  // It is that one.
  const first = (span: Span) => ({ x: Math.cos(TAU / 4 - HOUR) * fitted(WIDE, span) * 0.4275, y: Math.sin(TAU / 4 - HOUR) * fitted(WIDE, span) * 0.4275 });
  theatre.sheet({
    map: paintSpot('255 60 48', 0.22), additive: true, order: 2, z: 0.01,
  }, (seconds, span) => ({ ...first(span), width: 2.3 + 0.2 * Math.sin(seconds * 9), opacity: 0.9 * ease((seconds - SLIPS) / 0.12) }));

  // The threads were almost whole. They snap where they had met, and what is left of them falls.
  const sizeAt = (span: Span) => (fitted(WIDE, span) / WIDE) * 0.92;
  THREADS.forEach((thread, index) => ([0, 1] as const).forEach((side) => {
    const strand = new TubeGeometry(new Strand(thread, side), STEPS, STRAND * 1.02, 5);
    const matter = silks[thread.isGold ? 0 : 1];
    const mesh = new Mesh(strand, matter);
    mesh.frustumCulled = false;
    const late = index * 0.05;
    theatre.put(mesh, { order: 2, z: 0 }, [strand, matter], (seconds, span) => {
      const woven = 0.985 * clamp01((seconds - 0.05 - index * 0.08) / (NEARS + 0.1));
      const age = Math.max(0, seconds - SLIPS - late);
      const undone = easeOut(age / 0.75) * 0.5;
      const from = Math.round(undone * STEPS) * 30;
      strand.setDrawRange(from, Math.max(0, Math.round((woven - undone) * STEPS) * 30 - from));
      mesh.visible = undone < 0.499;
      const size = sizeAt(span) * (1 + 0.05 * easeOut(age / 0.2));
      mesh.scale.set(size, size, 1);
      mesh.rotation.z = (index < 2 ? 0.22 : -0.16) * Math.min(seconds, SLIPS) + (index % 2 ? 0.5 : -0.5) * age ** 1.5;
      mesh.position.set(theatre.x + Math.sin(age * 5 + index) * 0.1, theatre.y - 2.4 * age ** 2, 0);
      matter.envMapRotation.set(0.4, 0, seconds * 2.2);
    });
  }));
  // Bits of thread.
  theatre.swarm(46, {
    colors: [0xffcb5c, 0xf4f2ff, 0xd9a03c, 0xb9b6d6], order: 5, z: 1.2,
  }, (index) => {
    const [ring, speed, spin, long] = [index % 2 ? 2.5 : 3.7, between(1, 5), between(-9, 9), between(0.12, 0.42)];
    const angle = (index / 46) * TAU;
    return (seconds, span) => {
      const age = seconds - SLIPS - (index % 4) * 0.05;
      const left = envelope(age, [0, 0.03, 0.5, 1.05]);
      if (!left) return null;
      const { x, y } = thrown({
        angle: angle + 0.7, speed, drag: 2, weight: 3.4,
      }, age);
      return {
        x: Math.cos(angle) * ring * sizeAt(span) + x, y: Math.sin(angle) * ring * sizeAt(span) + y, turn: angle + spin * age, width: long * left, height: 0.05,
      };
    };
  });
};
