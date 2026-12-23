import { Mesh, TetrahedronGeometry } from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { jaggedLine, type Point } from '../ribbons';
import { paintDisc } from '../textures';
import {
  createOutline, cutEdge, layGlass, THICK,
} from '../triumphs/blackGlass';
import { paintGlint, paintSpot } from '../triumphs/props';
import { ease } from '../triumphs/sky';
import { addSolids, matterOf } from '../triumphs/solids';
import { around, type Triumph } from '../triumphs/theatre';

/** The slab comes up as for a 20, and the die falls on it. Then once more, from higher. Then it has understood. */
const FALLS = [{ at: 0.6, from: 0, high: 2.6 }, { at: 1.32, from: 0.72, high: 4.4 }];
/** What is left of it afterwards: hops, each lower than the last one. */
const HOPS = [[0.66, 0.06, 0.7], [1.4, 0.34, 1.15], [1.74, 0.24, 0.5], [1.98, 0.16, 0.2]] as const;
const RESTS = 2.14;

export const unbroken: Triumph = (theatre) => {
  theatre.lasts(3);
  const heightAt = (seconds: number) => {
    const fall = FALLS.find(({ at, from }) => seconds >= from && seconds < at);
    if (fall) {
      const progress = (seconds - fall.from) / (fall.at - fall.from);
      return 4 * progress * (1 - progress) * fall.high;
    }
    const hop = HOPS.find(([start, lasts]) => seconds >= start && seconds < start + lasts);
    if (!hop) return 0;
    const progress = (seconds - hop[0]) / hop[1];
    return 4 * progress * (1 - progress) * hop[2];
  };
  theatre.lead((seconds) => {
    // The second time, it is the die that gives way: thrown aside, it spins on itself.
    const away = easeOut((seconds - FALLS[1].at) / (RESTS - FALLS[1].at));
    const dazed = seconds > RESTS ? Math.sin((seconds - RESTS) * 24) * 0.11 * Math.exp(-5 * (seconds - RESTS)) : 0;
    return {
      lift: heightAt(seconds) + THICK * ease(seconds / 0.4), turn: TAU * easeOut(seconds / 0.9) + TAU * away + dazed, x: 0.95 * away, y: -0.42 * away,
    };
  });
  theatre.strike({ at: FALLS[0].at, shake: 0.05 }, { at: FALLS[1].at, shake: 0.09 });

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
  }, (seconds) => ({ drawn: 1, size: easeOut((seconds - 0.05) / 0.45) || 0.0001, opacity: 0.5 + 0.5 * envelope(seconds, [1.32, 1.38, 1.5, 2.2]) }));
  // The light that was waiting under it: it comes at each blow, finds no way out, and gives up.
  theatre.sheet({
    map: paintSpot('150 84 255', 0.3), additive: true, order: 0, z: 0.003,
  }, (seconds) => ({
    width: 12.4, opacity: 0.7 * envelope(seconds, [0.6, 0.66, 0.7, 1.1]) + 0.95 * envelope(seconds, [1.32, 1.38, 1.46, 2.3]),
  }));

  // It rings.
  const ring = paintDisc(512, [[0.84, 'rgb(190 150 255 / 0)'], [0.95, 'rgb(206 176 255 / 0.9)'], [0.97, 'rgb(255 250 255)'], [1, 'rgb(190 150 255 / 0)']]);
  FALLS.forEach(({ at }, blow) => [0, 0.11, 0.22].forEach((late, rank) => theatre.sheet({
    map: ring, additive: true, order: 2, z: THICK + 0.03,
  }, (seconds) => {
    const age = (seconds - at - late) / (0.55 + blow * 0.15);
    return age > 0 && age < 1 ? { width: 1.6 + easeOut(age) * (5.2 + blow * 1.4), opacity: (0.75 - rank * 0.2) * (0.6 + blow * 0.4) * (1 - age) ** 1.4 } : null;
  })));
  // All that it got: a scratch.
  const scratch = Array.from({ length: 5 }, (_, index): Point[] => {
    const angle = around(index, 5, 0.6);
    return jaggedLine([0, 0], [Math.cos(angle) * between(0.35, 0.8), Math.sin(angle) * between(0.35, 0.8)], 4, 0.05);
  });
  theatre.strokes(scratch, {
    width: 0.035, color: 0xe9dcff, order: 2, z: THICK + 0.032,
  }, (seconds) => ({ drawn: (seconds - FALLS[1].at) / 0.05, opacity: 0.85 }));

  // The splinters are those of the die, for once.
  addSolids(theatre, 22, {
    geometry: new TetrahedronGeometry(1),
    matter: matterOf(theatre, {
      metalness: 1, roughness: 0.12, envMapIntensity: 1.9, flatShading: true,
    }),
    colors: [0x6a5a8c, 0xb79cf0, 0x40345c],
    order: 4,
  }, (index) => {
    const { at } = FALLS[index < 6 ? 0 : 1];
    const [angle, speed, up, size, spin] = [around(index, 22), between(2, 7), between(3, 8), between(0.04, 0.11), between(5, 14)];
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
  // Its answer: a gleam that goes along its edge.
  theatre.sheet({
    map: paintGlint('#f2e9ff'), additive: true, order: 5, z: THICK + 0.05,
  }, (seconds) => {
    const age = (seconds - 2.2) / 0.62;
    return age > 0 && age < 1 ? {
      x: -2.7 + 1.5 * age, y: 2.5 + 0.35 * age, turn: age * 0.8, width: 2.3 * Math.sin(age * Math.PI),
    } : null;
  });
};
