import { Mesh, Vector3 } from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import type { Point } from '../ribbons';
import {
  breakDish, DISH, giltOf, layDish, layGold,
} from './ceramic';
import { addShockwave } from './decor';
import { addGleam } from './gleam';
import { addGrains, type Speck } from './grains';
import {
  arrange, breakDie, seeds, skinOf, type Placement,
} from './pieces';
import { addGlints, paintSpot } from './props';
import { ease } from './sky';
import {
  around, thrown, type Theatre, type Triumph,
} from './theatre';

/** The die falls back and breaks, with the dish that it lay on. Then it all comes back together, and the gold holds. */
const [BREAKS, RETURNS, WHOLE] = [0.55, 1.12, 1.78];
const LEAVES = 2.75;

/** How far apart the pieces are, from 0 to 1: thrown at once, brought back with care. */
const apartAt = (seconds: number, late = 0) => {
  const back = clamp01((seconds - RETURNS - late * 0.18) / (WHOLE - RETURNS - 0.18));
  return (1 - Math.exp(-6.5 * Math.max(0, seconds - BREAKS))) * (1 - back * back * (3 - 2 * back));
};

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

/** How those of the dish do: they tip enough to show that they are thick, and that they shine. */
export const slideFrom = (middle: Vector3): Flight => {
  const [away, angle] = [Math.hypot(middle.x, middle.y), Math.atan2(middle.y, middle.x)];
  const reach = between(0.35, 1.3) + away * 0.16;
  return {
    aside: new Vector3(Math.cos(angle) * reach, Math.sin(angle) * reach, between(0.25, 1)),
    axis: new Vector3(between(-1, 1), between(-1, 1), 0.75).normalize(),
    turn: between(0.2, 0.55) * (Math.random() > 0.5 ? 1 : -1),
    late: away / DISH,
  };
};

/** The die itself comes apart, then is whole again. */
function mendDie(theatre: Theatre) {
  const { body, x, y } = theatre;
  const [die, broken] = [skinOf(body), breakDie(body)];
  if (!die || !broken) return;
  const flights = broken.pieces.map(({ middle }) => flightFrom(middle));
  // There is only gold where it broke.
  const gold = giltOf();
  gold.depthWrite = true;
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

/** The light that runs over all of it once it is whole, from one side to the other. */
const sweepAt = (seconds: number) => -7.5 + 15 * ((seconds - WHOLE - 0.42) / 0.6);

/** Under the die, a dish: it breaks with it. Gives back where its cracks are. */
function mendDish(theatre: Theatre) {
  const broken = breakDish(seeds(21, DISH));
  const flights = broken.pieces.map(({ middle }) => slideFrom(middle));
  // The fire of the gold, which takes its time to go out.
  const heat = (seconds: number) => (seconds < WHOLE ? 1 : Math.exp(-4.6 * Math.max(0, seconds - WHOLE - 0.24)));
  const shown = (seconds: number) => envelope(seconds, [0.02, 0.24, LEAVES + 0.12, 3.32]);
  const dish = layDish(theatre, broken, (seconds, span) => {
    dish.scale.setScalar(0.86 + 0.14 * easeOut(seconds / 0.4));
    return {
      shown: shown(seconds),
      lift: theatre.dieAt(seconds, span).lift + (seconds > BREAKS && seconds < WHOLE ? 6 * apartAt(seconds) : 0),
      glow: 0.5 * envelope(seconds, [RETURNS, WHOLE, WHOLE + 0.05, WHOLE + 1]),
      gilt: ease((seconds - RETURNS) / (WHOLE - RETURNS)),
      sweep: sweepAt(seconds),
      // Under the gold, there is no crack left to be seen.
      isWhole: seconds < BREAKS || seconds > WHOLE + 0.62,
    };
  }, (placement, index, seconds) => send(placement, flights[index], seconds), (seconds) => seconds > BREAKS && seconds < WHOLE + 0.02);
  // The gold runs from the die to the rim, and stays.
  layGold(theatre, broken.seams, (seconds) => ({
    run: seconds < WHOLE - 0.12 ? 0 : (DISH + 1.4) * easeOut((seconds - WHOLE + 0.12) / 0.75), heat: heat(seconds), shown: shown(seconds), sweep: sweepAt(seconds),
  }));
  return broken.seams;
}

const LEAF = [0xffe9a8, 0xffc648, 0xf0a52c, 0xfff6d6] as const;
/** Gold in powder. */
const [COMES, GOES] = [
  /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  // Called back to the very crack that needs it, in a spiral that closes.
  float way = age / own.w, left = own.y * (1. - pow(min(way, 1.), 2.4)), turn = own.x + own.z * way * way;
  vec2 side = vec2(cos(turn), sin(turn));
  at += vec3(side * left, left * .28);
  trail = (vec2(-side.y, side.x) * left * own.z * .05 - side * own.y * way * .09) * way;
  size *= step(way, 1.) * smoothstep(0., .2, way);
  light = vec4(vec3(.5 + .8 * way), .12);
}`,
  /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  // Thrown out, then it hangs in the air, and turns in the light.
  float gone = 1. - exp(-3.6 * age), left = 1. - smoothstep(own.w * .35, own.w, age);
  vec2 side = vec2(cos(own.x), sin(own.x));
  at.xy += side * own.y * gone + .16 * age * vec2(sin(own.z + age * 1.7), cos(own.z * 1.3 + age * 1.4)) - vec2(0., .22 * age * age);
  at.z += 1.5 * gone;
  trail = side * own.y * .06 * exp(-5. * age);
  size *= left;
  light = vec4(vec3(.35 + 1.1 * pow(.5 + .5 * sin(own.z * 7. + age * (5. + own.z)), 3.)), .1);
}`,
];

/** The powder that the brush calls back, then the one that it did not need. */
function addPowder(theatre: Theatre, seams: readonly Point[][]) {
  // As much for each inch of a crack, however many points it is made of.
  const places = seams.flatMap((line) => line.slice(1).flatMap(([toX, toY], index) => {
    const [fromX, fromY] = line[index];
    return Array.from({ length: Math.ceil(Math.hypot(toX - fromX, toY - fromY) / 0.12) }, (_, step, share = step * 0.12): Point => [fromX + (toX - fromX) * share, fromY + (toY - fromY) * share]);
  }));
  const [called, spared] = [620, 420];
  addGrains(theatre, Array.from({ length: called }, (_, index): Speck => {
    const [x, y] = places[Math.floor(Math.random() * places.length)];
    const start = BREAKS + 0.2 + between(0, 0.5);
    // Nothing is late: it is there when the gold runs past.
    return {
      from: [x, y, 0.3], start, own: [between(0, TAU), between(2.4, 6.6), between(0.9, 2.6), WHOLE + 0.08 * Math.hypot(x, y) - 0.1 - start], tone: LEAF[index % LEAF.length], size: between(0.05, 0.17),
    };
  }), { flight: COMES, until: WHOLE + 0.4 });
  addGrains(theatre, Array.from({ length: spared }, (_, index): Speck => ({
    from: [0, 0, 0.6], start: WHOLE + between(0, 0.1), own: [between(0, TAU), 1.4 + 6.8 * Math.random() ** 0.7, between(0, TAU), between(0.7, 1.5)], tone: LEAF[index % LEAF.length], size: between(0.05, 0.19),
  })), { flight: GOES, until: WHOLE + 1.6, order: 6 });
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
    at: BREAKS, light: '206 238 224', reach: 24, lasts: 0.55, strength: 0.5,
  });
  addPowder(theatre, mendDish(theatre));
  mendDie(theatre);

  // Whole: a flash that leaves the dish to be seen, and the light that comes out of the seams.
  theatre.sheet({
    map: paintSpot('255 206 118', 0.16), additive: true, order: 6, z: 1.7,
  }, (seconds) => (seconds > WHOLE - 0.06 && seconds < WHOLE + 0.5 ? { width: 8, opacity: 0.42 * (1 - clamp01((seconds - WHOLE + 0.06) / 0.56)) ** 2 } : null));
  addShockwave(theatre, {
    at: WHOLE, light: '255 196 84', reach: 30, lasts: 0.8,
  });
  theatre.sheet({
    map: paintSpot('255 172 62', 0.3), additive: true, order: 0, z: 0.004,
  }, (seconds) => ({ width: 15, opacity: 0.5 * envelope(seconds, [WHOLE - 0.1, WHOLE + 0.15, LEAVES, 3.35]) }));
  // Leaves of gold, that the brush did not need.
  theatre.swarm(40, {
    colors: [...LEAF], order: 6, z: 1.8,
  }, (index) => {
    const [angle, speed, size, spin, flip] = [around(index, 40), between(3, 11), between(0.07, 0.17), between(-4, 4), between(4, 11)];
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
  addGlints(theatre, 14, { color: '#fff3c4', reach: [0.9, 4.2], from: WHOLE + 0.1 });
  addGleam(theatre, { at: WHOLE + 0.52, lasts: 0.42, light: '#fff0c8' });
};
