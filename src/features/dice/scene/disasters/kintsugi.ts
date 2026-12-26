import { Mesh, Quaternion, Vector3 } from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import type { Point } from '../ribbons';
import { once, paintTexture } from '../textures';
import { breakDish, DISH, layDish } from '../triumphs/ceramic';
import { addShockwave } from '../triumphs/decor';
import { addGrains } from '../triumphs/grains';
import { flightFrom, slideFrom } from '../triumphs/kintsugi';
import {
  arrange, breakDie, seeds, skinOf, type Placement,
} from '../triumphs/pieces';
import { cracksOf } from '../triumphs/shards';
import { ease } from '../triumphs/sky';
import { matterOf } from '../triumphs/solids';
import type { Part, Theatre, Triumph } from '../triumphs/theatre';
import { addPuff, paintShade } from './mishaps';

/** It breaks as for a 20. But there is no gold left in the drawer: there is tape. */
const [BREAKS, RETURNS, WHOLE] = [0.55, 1.05, 1.5];
const [STICKS, PEELS] = [1.5, 2.66];

/** One strip: torn at both ends, and yellow with age. One sees through it, but where the light catches it. */
const tapeOnce = once(() => paintTexture(512, (context, radius) => {
  const [high, teeth] = [58, 11];
  context.beginPath();
  for (let tooth = 0; tooth <= teeth * 2; tooth += 1) context.lineTo(-radius + (tooth % 2 ? between(9, 17) : between(1, 5)), -high + (tooth / (teeth * 2)) * high * 2);
  for (let tooth = 0; tooth <= teeth * 2; tooth += 1) context.lineTo(radius - (tooth % 2 ? between(9, 17) : between(1, 5)), high - (tooth / (teeth * 2)) * high * 2);
  context.closePath();
  context.clip();
  const body = context.createLinearGradient(0, -high, 0, high);
  ([[0, '252 240 196', 0.78], [0.07, '226 204 136', 0.5], [0.3, '236 217 158', 0.44], [0.62, '222 198 128', 0.5], [0.94, '196 166 92', 0.62], [1, '142 112 48', 0.75]] as const).forEach(([place, tone, share]) => body.addColorStop(place, `rgb(${tone} / ${share})`));
  context.fillStyle = body;
  context.fillRect(-radius, -high, radius * 2, high * 2);
  // Along it, the shine of what is smooth, and the threads of the roll.
  const shine = context.createLinearGradient(0, -high * 0.62, 0, -high * 0.02);
  ([[0, 0], [0.35, 0.62], [0.6, 0.4], [1, 0]] as const).forEach(([place, share]) => shine.addColorStop(place, `rgb(255 255 246 / ${share})`));
  context.fillStyle = shine;
  context.fillRect(-radius, -high * 0.62, radius * 2, high * 0.6);
  for (let thread = 0; thread < 46; thread += 1) {
    context.fillStyle = `rgb(${thread % 2 ? '255 252 232' : '150 120 60'} / ${between(0.03, 0.13)})`;
    context.fillRect(-radius, between(-high, high), radius * 2, between(0.6, 1.8));
  }
  // Pulled too fast: it is pleated here and there.
  for (let pleat = 0; pleat < 5; pleat += 1) {
    const [x, lean] = [between(-radius * 0.85, radius * 0.85), between(-26, 26)];
    ([[0, '120 92 36', 0.3], [3, '255 253 238', 0.5]] as const).forEach(([aside, tone, share]) => {
      context.strokeStyle = `rgb(${tone} / ${share})`;
      context.lineWidth = 2.4;
      context.beginPath();
      context.moveTo(x + aside, -high);
      context.quadraticCurveTo(x + aside + lean * 0.2, 0, x + aside + lean, high);
      context.stroke();
    });
  }
  // The bubbles that nobody has smoothed out.
  for (let bubble = 0; bubble < 20; bubble += 1) {
    const [x, y, wide, tall] = [between(-radius, radius), between(-high * 0.85, high * 0.85), between(4, 20), between(3, 9)];
    context.beginPath();
    context.ellipse(x, y, wide, tall, between(-0.4, 0.4), 0, TAU);
    context.fillStyle = 'rgb(255 252 230 / 0.2)';
    context.fill();
    context.strokeStyle = 'rgb(255 255 246 / 0.42)';
    context.lineWidth = 1.4;
    context.stroke();
  }
}, 124));

/** Small chips of the dish, that nobody will ever find a place for: they jump, then lie where they fell. */
const CHIPS = /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  float gone = 1. - exp(-4.2 * age), hop = max(0., own.z * age - 11. * age * age);
  at += vec3(vec2(cos(own.x), sin(own.x)) * own.y * gone, hop);
  size *= (1. + .16 * hop) * smoothstep(0., .04, age);
  light = vec4(vec3(.72 + .34 * sin(own.w + 14. * gone)), 1.);
}`;

const [UPWARDS, PLONK, TURNED] = [new Vector3(0, 0, 1), new Vector3(0.16, -0.75, 0), new Quaternion()];

/** Where a piece has been put back: not quite where it was. */
interface Slip {
  aside: Vector3;
  turn: number;
}

type Mend = (placement: Placement, flight: ReturnType<typeof flightFrom>, slip: Slip, seconds: number) => void;
const slipOf = (most: number, twist: number): Slip => ({ aside: new Vector3(between(-most, most), between(-most, most), between(0, most * 0.6)), turn: between(-twist, twist) });

/** The die comes back in its pieces, and stays so. */
function putBack({
  body, x, y, ...theatre
}: Theatre, mend: Mend) {
  const [die, broken] = [skinOf(body), breakDie(body)];
  if (!die || !broken) return;
  const flights = broken.pieces.map(({ middle }) => ({ flight: flightFrom(middle), slip: slipOf(0.075, 0.13) }));
  const clay = matterOf(theatre, { color: 0xc9b394, roughness: 0.95, envMapIntensity: 0.6 });
  const shards = new Mesh(broken.geometry, [die.material[0], clay]);
  shards.frustumCulled = false;
  theatre.put(shards, { order: 4 }, [broken.geometry, clay], (seconds) => {
    shards.visible = seconds >= BREAKS;
    die.visible = !shards.visible;
    if (!shards.visible) return;
    shards.position.set(x, y, body.position.z);
    arrange(broken, (placement, index) => mend(placement, flights[index].flight, flights[index].slip, seconds));
  });
}

export const stickyTape: Triumph = (theatre) => {
  theatre.lasts(3.45);
  theatre.lead((seconds) => {
    const progress = clamp01(seconds / BREAKS);
    return { lift: 4 * progress * (1 - progress) * 2.8, turn: seconds < BREAKS ? TAU * easeOut(progress) : 0 };
  });
  theatre.strike({ at: BREAKS, shake: 0.24 });
  addShockwave(theatre, {
    at: BREAKS, light: '206 238 224', reach: 22, lasts: 0.5, strength: 0.34,
  });
  addPuff(theatre, 10, {
    at: BREAKS, colors: [0xdde8e0, 0xb9c8c0], reach: [1.6, 4.4], size: [1.6, 3], strength: 0.3, lasts: 1,
  });

  const mend: Mend = ({ aside, turned }, flight, slip, seconds) => {
    const back = ease((seconds - RETURNS - flight.late * 0.15) / (WHOLE - RETURNS - 0.15));
    const apart = (1 - Math.exp(-6.5 * Math.max(0, seconds - BREAKS))) * (1 - back);
    aside.copy(flight.aside).multiplyScalar(apart).addScaledVector(slip.aside, back);
    turned.setFromAxisAngle(flight.axis, apart * flight.turn + back * slip.turn);
  };

  // The dish. The piece the furthest down the page is the one that will not stay.
  const broken = breakDish(seeds(19, DISH));
  const slides = broken.pieces.map(({ middle }) => ({ flight: slideFrom(middle), slip: slipOf(0.11, 0.075) }));
  const loose = broken.pieces.reduce((best, { middle }, index) => (middle.y - Math.abs(middle.x) * 0.2 < broken.pieces[best].middle.y - Math.abs(broken.pieces[best].middle.x) * 0.2 ? index : best), 0);
  const dish = layDish(theatre, broken, (seconds, span) => {
    dish.scale.setScalar(0.86 + 0.14 * easeOut(seconds / 0.4));
    const apart = envelope(seconds, [BREAKS, BREAKS + 0.2, RETURNS, WHOLE]);
    return { shown: clamp01(seconds / 0.24), lift: theatre.dieAt(seconds, span).lift + 6 * apart, isWhole: seconds < BREAKS };
  }, (placement, index, seconds) => {
    const { aside, turned } = placement;
    mend(placement, slides[index].flight, slides[index].slip, seconds);
    if (index !== loose) return;
    // Plonk.
    const age = Math.max(0, seconds - PEELS);
    aside.addScaledVector(PLONK, easeOut(age / 0.4)).setZ(aside.z + 0.5 * Math.sin(clamp01(age / 0.3) * Math.PI));
    turned.multiply(TURNED.setFromAxisAngle(UPWARDS, 0.34 * easeOut(age / 0.4) + 0.05 * Math.sin(age * 30) * Math.exp(-7 * age) * (1 - clamp01(age / 0.75))));
  }, (seconds) => (seconds > BREAKS && seconds < WHOLE + 0.02) || seconds > PEELS);
  const { middle: [looseX, looseY] } = broken.pieces[loose];
  const chipFrom = (x: number, y: number, start: number, [slow, fast]: readonly [number, number]) => ({
    from: [x, y, 0.1] as const, start, own: [between(0, TAU), between(slow, fast), between(1.5, 6), between(0, TAU)] as const,
  });
  addGrains(theatre, Array.from({ length: 190 }, (_, index) => {
    const isLate = index % 6 === 0;
    const [angle, away] = [between(0, TAU), DISH * Math.sqrt(Math.random())];
    const tone = [0x8fbba8, 0xc9dfd0, 0x5f9483, 0xcdb694, 0xa98f6c][index % 5];
    return {
      ...(isLate ? chipFrom(looseX, looseY - 0.9, PEELS + between(0.1, 0.24), [0.3, 1.5]) : chipFrom(Math.cos(angle) * away, Math.sin(angle) * away, BREAKS, [0.6, 4.6])), tone, size: 0.06 + 0.2 * Math.random() ** 2.6,
    };
  }), {
    flight: CHIPS, until: Infinity, rests: 3.4, isChip: true, order: 0, z: 0.012,
  });
  putBack(theatre, mend);

  // One strip on each crack that shows, more or less across it.
  const cracks = cracksOf(broken.polygons)
    .filter(([from, to]) => Math.hypot(to[0] - from[0], to[1] - from[1]) > 0.9)
    .map(([from, to]) => ({ middle: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as Point, turn: Math.atan2(to[1] - from[1], to[0] - from[0]) + TAU / 4 }))
    .filter(({ middle }) => Math.hypot(...middle) > 1.35);
  const spread = cracks.reduce<typeof cracks>((kept, crack) => (kept.length < 9 && kept.every(({ middle }) => Math.hypot(middle[0] - crack.middle[0], middle[1] - crack.middle[1]) > 1.55) ? [...kept, crack] : kept), []);
  const strips = [
    ...spread.map(({ middle, turn }) => ({
      x: middle[0], y: middle[1], turn: turn + between(-0.3, 0.3), long: between(1.6, 2.3), high: 0.45, isLoose: false,
    })),
    {
      x: 0.12, y: 0.5, turn: 0.42, long: 1.75, high: 1.72, isLoose: false,
    },
    {
      x: looseX * 0.86, y: looseY * 0.8, turn: 1.35, long: 1.9, high: 0.47, isLoose: true,
    },
  ];
  const map = tapeOnce();
  const poses = strips.map(({
    x: left, y: up, turn, long, isLoose,
  }, index): Part => {
    const at = STICKS + index * 0.08;
    return (seconds) => {
      const age = seconds - at;
      if (age <= 0) return null;
      const pressed = easeOut(age / 0.12);
      // The last one lets go by one end, and swings.
      const gone = isLoose ? Math.max(0, seconds - PEELS + 0.2) : 0;
      const swung = isLoose ? 1.15 * (1 - Math.exp(-7 * gone) * Math.cos(gone * 15) * (1 - clamp01(gone / 0.95))) : 0;
      const [pivotX, pivotY] = [Math.cos(turn) * long * 0.42, Math.sin(turn) * long * 0.42];
      const now = turn - swung;
      return {
        x: left + pivotX - Math.cos(now) * long * 0.42, y: up + pivotY - Math.sin(now) * long * 0.42, turn: now, width: long * (1.35 - 0.35 * pressed), height: long * 0.242 * (1.6 - 0.6 * pressed), opacity: pressed,
      };
    };
  });
  // Each strip is a little above what it holds, and higher still before it is pressed.
  theatre.swarm(strips.length, { map: paintShade(0.62), order: 3, z: 0.41 }, (index) => (seconds, span) => {
    const pose = strips[index].high > 1 ? null : poses[index](seconds, span);
    if (!pose) return null;
    const {
      x: left = 0, y: up = 0, width = 1, height = 1,
    } = pose;
    const above = 0.05 + 0.5 * (1 - (pose.opacity ?? 1));
    return {
      ...pose, x: left + above, y: up - above * 1.35, width: width * 1.12, height: height * 1.7,
    };
  });
  strips.forEach(({ high }, index) => theatre.sheet({ map, order: high > 1 ? 6 : 3, z: high }, poses[index]));
};
