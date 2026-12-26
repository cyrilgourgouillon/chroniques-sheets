import {
  Mesh, Quaternion, TetrahedronGeometry, Vector3,
} from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { paintDisc } from '../textures';
import {
  createOutline, cutEdge, layGlass, THICK,
} from '../triumphs/blackGlass';
import { arrange, breakDie, skinOf } from '../triumphs/pieces';
import { paintGlint, paintSpot } from '../triumphs/props';
import { ease } from '../triumphs/sky';
import { addSolids, matterOf } from '../triumphs/solids';
import { around, type Triumph } from '../triumphs/theatre';
import { tossed } from './mishaps';

/** The slab comes up as for a 20, and the die falls on it. Then once more, from higher. One of the two had to give way. */
const FALLS = [{ at: 0.6, from: 0, high: 2.6 }, { at: 1.3, from: 0.7, high: 4.6 }];
const [, { at: BREAKS }] = FALLS;
const [FLAT, OVER] = [new Vector3(0, 0, 1), new Vector3(1, 0, 0)];
/** A piece that has gone past the edge of the slab lies lower. */
const EDGE = 4.1;
const SPLINTERS = 90;

export const unbroken: Triumph = (theatre) => {
  const {
    body, x, y, gem: { ramp },
  } = theatre;
  // Something still moves in it: it goes on until somebody sends it away, or it would freeze.
  theatre.lasts(Infinity);
  const [die, broken] = [skinOf(body), breakDie(body, ({ z }) => (z > -0.3 ? 1 : 3))];
  const heightAt = (seconds: number) => {
    const fall = FALLS.find(({ at, from }) => seconds >= from && seconds < at);
    if (!fall) return 0;
    const progress = (seconds - fall.from) / (fall.at - fall.from);
    return 4 * progress * (1 - progress) * fall.high;
  };
  theatre.lead((seconds) => ({
    lift: heightAt(seconds) + THICK * ease(seconds / 0.4), turn: TAU * easeOut(seconds / 0.6) + TAU * easeOut((seconds - FALLS[1].from) / (BREAKS - FALLS[1].from)), isGone: broken !== null && seconds >= BREAKS,
  }));
  theatre.strike({ at: FALLS[0].at, shake: 0.05 }, { at: BREAKS, shake: 0.2 });

  const outline = createOutline();
  const [slab, edge] = [layGlass(outline), cutEdge(outline)];
  const [glass, rim] = [{ color: 0x75639c, roughness: 0.13, envMapIntensity: 1.35 }, { vertexColors: true, roughness: 0.1, envMapIntensity: 2.2 }].map((look) => matterOf(theatre, { metalness: 1, ...look }));
  [[slab, glass] as const, [edge, rim] as const].forEach(([shape, matter]) => {
    const part = new Mesh(shape, matter);
    part.frustumCulled = false;
    theatre.put(part, { order: 1, z: 0.02 }, [shape, matter], (seconds) => {
      part.scale.setScalar(easeOut((seconds - 0.05) / 0.45) || 0.0001);
      // Nothing has happened to it: the room keeps gliding over it, without a fold.
      matter.envMapRotation.set(0.5 * Math.sin(seconds * 0.9), 0.5 * Math.cos(seconds * 1.1), seconds * 0.7);
    });
  });
  // Its edge, as sharp as they say.
  theatre.thread([...outline, outline[0]], {
    width: 0.055, color: 0xa88be8, additive: true, order: 2, z: 0.02 + THICK,
  }, (seconds) => ({ drawn: 1, size: easeOut((seconds - 0.05) / 0.45) || 0.0001, opacity: 0.5 + 0.5 * envelope(seconds, [BREAKS, BREAKS + 0.06, BREAKS + 0.2, BREAKS + 0.9]) }));
  // The light that was waiting under it: it comes at each blow, finds no way out, and gives up.
  theatre.sheet({
    map: paintSpot('150 84 255', 0.3), additive: true, order: 0, z: 0.003,
  }, (seconds) => ({
    width: 12.4, opacity: 0.7 * envelope(seconds, [0.6, 0.66, 0.7, 1.1]) + 0.95 * envelope(seconds, [BREAKS, BREAKS + 0.06, BREAKS + 0.16, BREAKS + 1]),
  }));

  // It rings.
  const ring = paintDisc(512, [[0.84, 'rgb(190 150 255 / 0)'], [0.95, 'rgb(206 176 255 / 0.9)'], [0.97, 'rgb(255 250 255)'], [1, 'rgb(190 150 255 / 0)']]);
  FALLS.forEach(({ at }, blow) => [0, 0.11, 0.22].forEach((late, rank) => theatre.sheet({
    map: ring, additive: true, order: 2, z: THICK + 0.03,
  }, (seconds) => {
    const age = (seconds - at - late) / (0.55 + blow * 0.15);
    return age > 0 && age < 1 ? { width: 1.6 + easeOut(age) * (5.2 + blow * 1.4), opacity: (0.75 - rank * 0.2) * (0.6 + blow * 0.4) * (1 - age) ** 1.4 } : null;
  })));

  // The die, in as many pieces as it takes. It broke as glass does, in blades that shine on every side.
  if (die && broken) {
    const height = body.position.z + THICK;
    const top = broken.pieces.reduce((best, { middle }, index) => (middle.z > broken.pieces[best].middle.z ? index : best), 0);
    const flights = broken.pieces.map(({ middle }) => ({
      angle: Math.atan2(middle.y, middle.x) + between(-0.4, 0.4),
      speed: between(1.8, 6.2),
      up: between(2.5, 8.5),
      axis: new Vector3(between(-1, 1), between(-1, 1), between(-0.4, 0.4)).normalize(),
      spin: between(5, 13) * (Math.random() < 0.5 ? 1 : -1),
      lying: new Quaternion().setFromAxisAngle(FLAT, between(0, TAU)).multiply(new Quaternion().setFromUnitVectors(middle.clone().normalize(), FLAT)),
    }));
    const inside = matterOf(theatre, {
      color: 0xa48fe0, metalness: 0.9, roughness: 0.16, envMapIntensity: 2.3, emissive: 0x4a3488, emissiveIntensity: 0.5, flatShading: true,
    });
    const shards = new Mesh(broken.geometry, [die.material[0], inside]);
    shards.frustumCulled = false;
    theatre.put(shards, { order: 4 }, [broken.geometry, inside], (seconds) => {
      const age = seconds - BREAKS;
      shards.visible = age >= 0;
      if (!shards.visible) return;
      shards.position.set(x, y, height);
      arrange(broken, ({ aside, turned }, index) => {
        const { middle } = broken.pieces[index];
        const from = height + middle.z;
        // The face that was read goes up, spins, and lies down on the glass for everybody to see.
        if (index === top) {
          const { high, flown, landed } = tossed({
            up: 9, from, rest: THICK + 0.16, bounce: 0.2,
          }, age);
          aside.set(0, 0, high - from);
          turned.setFromAxisAngle(OVER, (1 - flown) * TAU * 3 + Math.sin(landed * 40) * 0.12 * Math.exp(-7 * landed) * (landed ? 1 : 0));
          return;
        }
        const {
          angle, speed, up, axis, spin, lying,
        } = flights[index];
        const reach = (flying: number) => (speed * (1 - Math.exp(-1.1 * flying))) / 1.1;
        const { landed } = tossed({ up, from, rest: THICK + 0.13 }, age);
        // It slides on the glass before it stops.
        const away = reach(age - landed) + speed * 0.11 * (1 - Math.exp(-6 * landed));
        const { high } = tossed({ up, from, rest: (away < EDGE ? THICK : 0) + 0.13 }, age);
        aside.set(Math.cos(angle) * away, Math.sin(angle) * away, high - from);
        turned.setFromAxisAngle(axis, spin * (age - landed)).slerp(lying, landed ? 1 - Math.exp(-9 * landed) : 0);
      });
    });
  }

  // The blow, then what is left of its light, under the face that was read.
  theatre.sheet({
    map: paintSpot('214 190 255', 0.26), additive: true, order: 3, z: THICK + 0.034,
  }, (seconds) => {
    const age = seconds - BREAKS;
    return age > 0 ? { width: 3.4 + 5 * Math.exp(-7 * age), opacity: 0.5 + 0.5 * Math.exp(-6 * age) } : null;
  });

  // Splinters: a few at the first blow, which should have been a warning.
  addSolids(theatre, SPLINTERS, {
    geometry: new TetrahedronGeometry(1),
    matter: matterOf(theatre, {
      metalness: 1, roughness: 0.12, envMapIntensity: 1.9, flatShading: true,
    }),
    colors: [0x9a86cc, 0xd2beff, 0x6a5698, Number.parseInt(ramp[ramp.length - 1].slice(1), 16)],
    order: 4,
  }, (index) => {
    const { at } = FALLS[index < 7 ? 0 : 1];
    const [angle, speed, up, size, spin] = [around(index, index < 7 ? 7 : SPLINTERS), between(2, 9), between(3, 10), between(0.035, index % 5 ? 0.09 : 0.17), between(5, 14)];
    return (piece, seconds) => {
      const age = seconds - at;
      const high = THICK + 0.2 + up * age - 11 * age ** 2;
      if (age <= 0 || high < 0) return false;
      piece.position.set(Math.cos(angle) * (0.5 + speed * age), Math.sin(angle) * (0.5 + speed * age), high);
      piece.rotation.set(spin * age, index, spin * 0.6 * age);
      piece.scale.set(size, size * 1.8, size * 0.6);
      return true;
    };
  });
  // Not a scratch on the slab. Its answer: a gleam that goes along its edge.
  theatre.sheet({
    map: paintGlint('#f2e9ff'), additive: true, order: 5, z: THICK + 0.05,
  }, (seconds) => {
    const age = (seconds - 2.2) / 0.62;
    return age > 0 && age < 1 ? {
      x: -2.7 + 1.5 * age, y: 2.5 + 0.35 * age, turn: age * 0.8, width: 2.3 * Math.sin(age * Math.PI),
    } : null;
  });
};
