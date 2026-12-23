import { Mesh, Quaternion, Vector3 } from 'three';
import {
  between, clamp01, easeOut, TAU,
} from '../criticalEffect';
import type { Point } from '../ribbons';
import { once, paintTexture } from '../textures';
import { addShockwave } from '../triumphs/decor';
import {
  DISH, dishOnce, flightFrom, glazeOf, slideFrom,
} from '../triumphs/kintsugi';
import {
  arrange, breakDie, breakPlate, circle, seeds, skinOf, type Placement,
} from '../triumphs/pieces';
import { cracksOf } from '../triumphs/shards';
import { ease } from '../triumphs/sky';
import { matterOf } from '../triumphs/solids';
import type { Theatre, Triumph } from '../triumphs/theatre';
import { addPuff } from './mishaps';

/** It breaks as for a 20. But there is no gold left in the drawer: there is tape. */
const [BREAKS, RETURNS, WHOLE] = [0.55, 1.05, 1.5];
const [STICKS, PEELS] = [1.5, 2.66];

/** One strip: torn at both ends, and yellow with age. The light runs along it. */
const tapeOnce = once(() => paintTexture(256, (context, radius) => {
  const [high, teeth] = [31, 9];
  context.beginPath();
  for (let tooth = 0; tooth <= teeth * 2; tooth += 1) context.lineTo(-radius + (tooth % 2 ? 9 : 1), -high + (tooth / (teeth * 2)) * high * 2);
  for (let tooth = 0; tooth <= teeth * 2; tooth += 1) context.lineTo(radius - (tooth % 2 ? 9 : 1), high - (tooth / (teeth * 2)) * high * 2);
  context.closePath();
  context.clip();
  context.fillStyle = 'rgb(233 214 148 / 0.7)';
  context.fillRect(-radius, -high, radius * 2, high * 2);
  for (const [top, wide, tone] of [[-high, 5, 'rgb(255 250 220 / 0.55)'], [high - 4, 4, 'rgb(150 120 50 / 0.45)'], [-high * 0.45, 9, 'rgb(255 255 240 / 0.34)'], [high * 0.3, 3, 'rgb(255 255 240 / 0.24)']] as const) {
    context.fillStyle = tone;
    context.fillRect(-radius, top, radius * 2, wide);
  }
  // The bubbles that nobody has smoothed out.
  for (let bubble = 0; bubble < 16; bubble += 1) {
    context.fillStyle = 'rgb(255 253 236 / 0.4)';
    context.beginPath();
    context.ellipse(between(-radius, radius), between(-high * 0.8, high * 0.8), between(2, 12), between(1.5, 5), between(-0.5, 0.5), 0, TAU);
    context.fill();
  }
}, 62));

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
  const clay = matterOf(theatre, { color: 0xb9a88c, roughness: 0.9, envMapIntensity: 0.7 });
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
  theatre.lasts(3.2);
  theatre.lead((seconds) => {
    const progress = clamp01(seconds / BREAKS);
    return { lift: 4 * progress * (1 - progress) * 2.8, turn: seconds < BREAKS ? TAU * easeOut(progress) : 0 };
  });
  theatre.strike({ at: BREAKS, shake: 0.24 });
  addShockwave(theatre, {
    at: BREAKS, light: '206 238 224', reach: 22, lasts: 0.5, strength: 0.6,
  });
  addPuff(theatre, 10, {
    at: BREAKS, colors: [0xdde8e0, 0xb9c8c0], reach: [1.6, 4.4], size: [1.6, 3], strength: 0.4, lasts: 1,
  });

  const mend: Mend = ({ aside, turned }, flight, slip, seconds) => {
    const back = ease((seconds - RETURNS - flight.late * 0.15) / (WHOLE - RETURNS - 0.15));
    const apart = (1 - Math.exp(-6.5 * Math.max(0, seconds - BREAKS))) * (1 - back);
    aside.copy(flight.aside).multiplyScalar(apart).addScaledVector(slip.aside, back);
    turned.setFromAxisAngle(flight.axis, apart * flight.turn + back * slip.turn);
  };

  // The dish. The piece the furthest down the page is the one that will not stay.
  const broken = breakPlate(DISH, circle(DISH), seeds(19, DISH), { hollow: 0.075 });
  const slides = broken.pieces.map(({ middle }) => ({ flight: slideFrom(middle), slip: slipOf(0.11, 0.075) }));
  const loose = broken.pieces.reduce((best, { middle }, index) => (middle.y - Math.abs(middle.x) * 0.2 < broken.pieces[best].middle.y - Math.abs(broken.pieces[best].middle.x) * 0.2 ? index : best), 0);
  const glaze = glazeOf(theatre);
  const dish = new Mesh(broken.geometry, glaze);
  dish.frustumCulled = false;
  theatre.put(dish, { order: 1, z: 0.02 }, [broken.geometry, glaze, dishOnce()], (seconds) => {
    glaze.opacity = clamp01(seconds / 0.28);
    dish.scale.setScalar(0.8 + 0.2 * easeOut(seconds / 0.35));
    arrange(broken, (placement, index) => {
      mend(placement, slides[index].flight, slides[index].slip, seconds);
      if (index !== loose) return;
      // Plonk.
      const age = Math.max(0, seconds - PEELS);
      placement.aside.addScaledVector(PLONK, easeOut(age / 0.4));
      placement.turned.multiply(TURNED.setFromAxisAngle(UPWARDS, 0.34 * easeOut(age / 0.4) + 0.05 * Math.sin(age * 30) * Math.exp(-7 * age)));
    });
  });
  putBack(theatre, mend);

  // One strip on each crack that shows, more or less across it.
  const cracks = cracksOf(broken.polygons)
    .filter(([from, to]) => Math.hypot(to[0] - from[0], to[1] - from[1]) > 0.9)
    .map(([from, to]) => ({ middle: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as Point, turn: Math.atan2(to[1] - from[1], to[0] - from[0]) + TAU / 4 }))
    .filter(({ middle }) => Math.hypot(...middle) > 1.35);
  const spread = cracks.reduce<typeof cracks>((kept, crack) => (kept.length < 9 && kept.every(({ middle }) => Math.hypot(middle[0] - crack.middle[0], middle[1] - crack.middle[1]) > 1.55) ? [...kept, crack] : kept), []);
  const { middle: [looseX, looseY] } = broken.pieces[loose];
  const strips = [
    ...spread.map(({ middle, turn }) => ({
      x: middle[0], y: middle[1], turn: turn + between(-0.3, 0.3), long: between(1.6, 2.3), high: 0.05, isLoose: false,
    })),
    {
      x: 0.12, y: 0.5, turn: 0.42, long: 1.75, high: 1.72, isLoose: false,
    },
    {
      x: looseX * 0.86, y: looseY * 0.8, turn: 1.35, long: 1.9, high: 0.06, isLoose: true,
    },
  ];
  const map = tapeOnce();
  strips.forEach(({
    x: left, y: up, turn, long, high, isLoose,
  }, index) => {
    const at = STICKS + index * 0.08;
    theatre.sheet({ map, order: high > 1 ? 6 : 3, z: high }, (seconds) => {
      const age = seconds - at;
      if (age <= 0) return null;
      const pressed = easeOut(age / 0.12);
      // The last one lets go by one end, and swings.
      const gone = isLoose ? Math.max(0, seconds - PEELS + 0.2) : 0;
      const swung = isLoose ? 1.15 * (1 - Math.exp(-7 * gone) * Math.cos(gone * 15)) : 0;
      const [pivotX, pivotY] = [Math.cos(turn) * long * 0.42, Math.sin(turn) * long * 0.42];
      const now = turn - swung;
      return {
        x: left + pivotX - Math.cos(now) * long * 0.42, y: up + pivotY - Math.sin(now) * long * 0.42, turn: now, width: long * (1.35 - 0.35 * pressed), height: long * 0.242 * (1.6 - 0.6 * pressed), opacity: pressed,
      };
    });
  });
};
