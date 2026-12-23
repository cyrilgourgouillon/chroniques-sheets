import { Mesh, Vector3 } from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { once, paintTexture } from '../textures';
import { addShockwave } from './decor';
import {
  arrange, breakDie, breakPlate, circle, seeds, skinOf, wanders, type Placement,
} from './pieces';
import { addGlints, paintSpot } from './props';
import { cracksOf } from './shards';
import { matterOf } from './solids';
import {
  around, thrown, type Theatre, type Triumph,
} from './theatre';

/** The die falls back and breaks, with the dish that it lay on. Then it all comes back together, and the gold holds. */
const [BREAKS, RETURNS, WHOLE] = [0.55, 1.12, 1.78];
const LEAVES = 2.75;
export const DISH = 4.3;

/** How far apart the pieces are, from 0 to 1: thrown at once, brought back with care. */
const apartAt = (seconds: number, late = 0) => {
  const back = clamp01((seconds - RETURNS - late * 0.18) / (WHOLE - RETURNS - 0.18));
  return (1 - Math.exp(-6.5 * Math.max(0, seconds - BREAKS))) * (1 - back * back * (3 - 2 * back));
};

/** Celadon, with the waves that the potters pressed into it, and a rim where the glaze is thin. */
export const dishOnce = once(() => paintTexture(1024, (context, radius) => {
  context.scale(radius / 100, radius / 100);
  const glaze = context.createRadialGradient(-18, -22, 4, 0, 0, 100);
  [[0, '#d9efe2'], [0.45, '#a9d2c1'], [0.8, '#7fb3a2'], [0.93, '#5c9384'], [1, '#467769']].forEach(([place, color]) => glaze.addColorStop(Number(place), String(color)));
  context.fillStyle = glaze;
  context.fillRect(-100, -100, 200, 200);
  context.save();
  context.beginPath();
  context.arc(0, 0, 80, 0, TAU);
  context.arc(0, 0, 40, 0, TAU, true);
  context.clip();
  for (let row = -9; row <= 9; row += 1) {
    for (let column = -7; column <= 7; column += 1) {
      const [x, y] = [(column + (row % 2 ? 0.5 : 0)) * 17, row * 8.5 + 8];
      // Each wave hides the feet of those behind it.
      context.beginPath();
      context.arc(x, y, 8.5, 0, TAU);
      context.fillStyle = '#93c3b2';
      context.fill();
      [8.5, 5.9, 3.3].forEach((reach, ring) => {
        context.beginPath();
        context.arc(x, y, reach, 0, TAU);
        context.strokeStyle = ring ? 'rgb(236 250 242 / 0.55)' : 'rgb(64 118 104 / 0.6)';
        context.lineWidth = ring ? 0.7 : 0.9;
        context.stroke();
      });
    }
  }
  context.restore();
  for (const [reach, width, color] of [[80, 1.3, '#4f8677'], [77.6, 0.7, '#e9f8ef'], [40, 1.3, '#4f8677'], [42.4, 0.7, '#e9f8ef'], [98, 3.2, '#8a5a2a']] as const) {
    context.beginPath();
    context.arc(0, 0, reach, 0, TAU);
    context.strokeStyle = color;
    context.lineWidth = width;
    context.stroke();
  }
}));

/** Where a piece goes when it leaves. */
interface Flight {
  aside: Vector3;
  axis: Vector3;
  turn: number;
  late: number;
}

const send = ({ aside, turned }: Placement, flight: Flight, seconds: number) => {
  const apart = apartAt(seconds, flight.late);
  aside.copy(flight.aside).multiplyScalar(apart);
  // Even at rest in the air, nothing is quite still.
  turned.setFromAxisAngle(flight.axis, apart * (flight.turn + Math.sin(seconds * 2.4 + flight.late * 9) * 0.12));
};

/** How the pieces of the die leave it. */
export const flightFrom = (middle: Vector3): Flight => {
  const angle = Math.atan2(middle.y, middle.x) + between(-0.3, 0.3);
  const away = between(1.1, 2.5) * (0.55 + Math.hypot(middle.x, middle.y) * 0.6);
  return {
    aside: new Vector3(Math.cos(angle) * away, Math.sin(angle) * away, between(0.5, 1.5) - middle.z * 0.4),
    axis: new Vector3(between(-1, 1), between(-1, 1), between(-1, 1)).normalize(),
    turn: between(0.5, 1.5) * (Math.random() > 0.5 ? 1 : -1),
    late: Math.random(),
  };
};

/** How those of the dish do: flat, or almost. */
export const slideFrom = (middle: Vector3): Flight => {
  const [away, angle] = [Math.hypot(middle.x, middle.y), Math.atan2(middle.y, middle.x)];
  const reach = between(0.35, 1.3) + away * 0.16;
  return {
    aside: new Vector3(Math.cos(angle) * reach, Math.sin(angle) * reach, between(0.1, 0.9)),
    axis: new Vector3(between(-0.6, 0.6), between(-0.6, 0.6), 1).normalize(),
    turn: between(0.18, 0.6) * (Math.random() > 0.5 ? 1 : -1),
    late: away / DISH,
  };
};

/** The glaze of the dish, which its own light helps to show. */
export const glazeOf = (theatre: Theatre) => {
  const map = dishOnce();
  return matterOf(theatre, {
    map, roughness: 0.16, metalness: 0, envMapIntensity: 0.9, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.26, transparent: true, depthWrite: false,
  });
};

/** The die itself comes apart, then is whole again. */
function mendDie(theatre: Theatre) {
  const { body, x, y } = theatre;
  const [die, broken] = [skinOf(body), breakDie(body)];
  if (!die || !broken) return;
  const flights = broken.pieces.map(({ middle }) => flightFrom(middle));
  // There is only gold where it broke.
  const gold = matterOf(theatre, {
    color: 0xffc85c, metalness: 0.7, roughness: 0.3, emissive: 0x9a5a0c, envMapIntensity: 1.5,
  });
  const shards = new Mesh(broken.geometry, [die.material[0], gold]);
  shards.frustumCulled = false;
  theatre.put(shards, { order: 4 }, [broken.geometry, gold], (seconds) => {
    const isBroken = seconds >= BREAKS && seconds < WHOLE;
    shards.visible = isBroken;
    die.visible = !isBroken;
    if (!isBroken) return;
    shards.position.set(x, y, body.position.z);
    arrange(broken, (placement, index) => send(placement, flights[index], seconds));
  });
}

/** Light on both sides of a line. A ribbon runs across it. */
const paintSeamGlow = () => paintTexture(64, (context, radius) => {
  const light = context.createLinearGradient(-radius, 0, radius, 0);
  [[0, 0], [0.3, 0.25], [0.5, 1], [0.7, 0.25], [1, 0]].forEach(([place, strength]) => light.addColorStop(place, `rgb(255 255 255 / ${strength})`));
  context.fillStyle = light;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
});

/** Under the die, a dish: it breaks with it. */
function mendDish(theatre: Theatre) {
  const broken = breakPlate(DISH, circle(DISH), seeds(21, DISH), { hollow: 0.075 });
  const flights = broken.pieces.map(({ middle }) => slideFrom(middle));
  const glaze = glazeOf(theatre);
  const dish = new Mesh(broken.geometry, glaze);
  dish.frustumCulled = false;
  const shown = (seconds: number) => envelope(seconds, [0.02, 0.3, LEAVES, 3.3]);
  theatre.put(dish, { order: 1, z: 0.02 }, [broken.geometry, glaze, dishOnce()], (seconds) => {
    dish.visible = shown(seconds) > 0;
    glaze.opacity = shown(seconds);
    dish.scale.setScalar(0.8 + 0.2 * easeOut(seconds / 0.35));
    arrange(broken, (placement, index) => send(placement, flights[index], seconds));
  });

  // The gold runs from the die to the rim, and stays.
  const seams = cracksOf(broken.polygons).map((line) => [...wanders(line, DISH), line[line.length - 1]]);
  const runs = (seconds: number) => clamp01((seconds - WHOLE + 0.12) / 0.5);
  const held = (seconds: number) => envelope(seconds, [WHOLE - 0.12, WHOLE, LEAVES + 0.1, 3.34]);
  theatre.strokes(seams, {
    width: 0.62, color: 0xff9a1e, map: paintSeamGlow(), additive: true, order: 2, z: 0.03,
  }, (seconds) => ({ drawn: runs(seconds), opacity: held(seconds) * (0.3 + 0.55 * Math.exp(-2.6 * Math.max(0, seconds - WHOLE - 0.2))) }));
  for (const [width, color] of [[0.15, 0xc47a12], [0.095, 0xffcb52], [0.03, 0xfff6cf]] as const) {
    theatre.strokes(seams, {
      width, color, order: 3, z: 0.034,
    }, (seconds) => ({ drawn: runs(seconds), opacity: held(seconds) }));
  }
}

/** What is broken is not thrown away: it is put back together, and nobody hides where it gave way. */
export const kintsugi: Triumph = (theatre) => {
  theatre.lead((seconds) => {
    const progress = clamp01(seconds / BREAKS);
    // Whole again, it rises for an instant.
    const risen = clamp01((seconds - WHOLE) / 0.7);
    return { lift: 4 * progress * (1 - progress) * 2.8 + Math.sin(risen * Math.PI) * 0.55, turn: seconds < BREAKS ? TAU * easeOut(progress) : 0 };
  });
  theatre.strike({ at: BREAKS, shake: 0.24 });
  addShockwave(theatre, {
    at: BREAKS, light: '206 238 224', reach: 24, lasts: 0.55, strength: 0.8,
  });
  mendDish(theatre);
  mendDie(theatre);

  // Drops of gold, called back to where they are needed.
  const drop = paintSpot('255 206 110', 0.35);
  theatre.swarm(64, {
    map: drop, colors: [0xffffff, 0xffe2a0, 0xffb84a], additive: true, order: 5, z: 0.9,
  }, (index) => {
    const [angle, away, size, late, swing] = [around(index, 64), between(3, 7), between(0.16, 0.42), between(0, 0.3), between(0.8, 2.2)];
    return (seconds) => {
      const way = clamp01((seconds - BREAKS - 0.25 - late) / (WHOLE - BREAKS - 0.3 - late));
      if (way <= 0 || way >= 1) return null;
      const [left, turn] = [away * (1 - way ** 2.2), angle + swing * way ** 1.4];
      return { x: Math.cos(turn) * left, y: Math.sin(turn) * left, width: size * Math.sin(Math.min(1, way * 3) * (Math.PI / 2)) * (1 - way * 0.35) };
    };
  });
  // Whole: a single flash, softened, and the light that comes out of the seams.
  theatre.sheet({
    map: paintSpot('255 214 130', 0.22), additive: true, order: 6, z: 1.7,
  }, (seconds) => (seconds > WHOLE - 0.06 && seconds < WHOLE + 0.5 ? { width: 9, opacity: 0.8 * (1 - clamp01((seconds - WHOLE + 0.06) / 0.56)) ** 2 } : null));
  addShockwave(theatre, {
    at: WHOLE, light: '255 196 84', reach: 30, lasts: 0.8,
  });
  theatre.sheet({
    map: paintSpot('255 178 66', 0.3), additive: true, order: 0, z: 0.004,
  }, (seconds) => ({ width: 14, opacity: 0.6 * envelope(seconds, [WHOLE - 0.1, WHOLE + 0.15, LEAVES, 3.35]) }));
  // Leaves of gold, that the brush did not need.
  theatre.swarm(54, {
    colors: [0xffe9a8, 0xffc648, 0xd98f1c, 0xfff6d6], order: 6, z: 1.8,
  }, (index) => {
    const [angle, speed, size, spin, flip] = [around(index, 54), between(3, 11), between(0.08, 0.2), between(-4, 4), between(4, 11)];
    return (seconds) => {
      const age = seconds - WHOLE;
      const left = envelope(age, [0, 0.08, 0.7, 1.5]);
      return left ? {
        ...thrown({
          angle, speed, drag: 2.1, weight: 0.9,
        }, age),
        turn: angle + spin * age,
        width: size * left,
        height: size * left * Math.cos(flip * age + index),
      } : null;
    };
  });
  addGlints(theatre, 16, { color: '#fff3c4', reach: [0.9, 4.2], from: WHOLE });
};
