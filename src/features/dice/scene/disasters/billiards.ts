import {
  Mesh, Quaternion, SphereGeometry, Vector3,
} from 'three';
import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { jaggedLine, type Point } from '../ribbons';
import {
  aimOf, APART, BALL, COUNT, DIE, rackAt, skinsOnce,
} from '../triumphs/billiards';
import { paintSpot } from '../triumphs/props';
import { ease } from '../triumphs/sky';
import { matterOf } from '../triumphs/solids';
import type { Span, Triumph } from '../triumphs/theatre';
import { addPuff } from './mishaps';

/** It steps back, runs, and slips just before the rack. A long silence. Then one ball leaves, out of kindness. */
const [RUNS, SLIPS, STOPS, LEAVES] = [0.32, 0.5, 0.95, 1.38];
/** The second ball of the second row: the die has just brushed past it. */
const KIND = 2;
const [FURTHER, ASIDE] = [0.5, 1.5];

export const miscue: Triumph = (theatre) => {
  const { x, y } = theatre;
  theatre.lasts(3.1);
  /** Forwards and aside of the shot, from the die. */
  const along = (span: Span, forth: number, aside: number): Point => {
    const [aimX, aimY] = aimOf(span, x, y);
    return [aimX * forth - aimY * aside, aimY * forth + aimX * aside];
  };
  const reach = APART - BALL - DIE;
  const courseAt = (seconds: number): Point => {
    const back = -0.95 * easeOut(seconds / RUNS);
    const run = clamp01((seconds - RUNS) / (SLIPS - RUNS)) ** 2;
    const slid = easeOut((seconds - SLIPS) / (STOPS - SLIPS));
    return [back + (0.95 + reach * 0.35) * run + FURTHER * slid, ASIDE * slid];
  };
  theatre.lead((seconds, span) => {
    const [forth, aside] = courseAt(seconds);
    const [left, up] = along(span, forth, aside);
    const slipping = clamp01((seconds - SLIPS) / (STOPS - SLIPS));
    const sigh = 0.3 * envelope(seconds, [LEAVES + 0.55, LEAVES + 0.75, LEAVES + 0.75, LEAVES + 0.95]);
    return {
      lift: 0.55 * Math.sin(slipping * Math.PI) + sigh, turn: 2 * TAU * easeOut(slipping), x: left, y: up,
    };
  });
  theatre.strike({ at: SLIPS + 0.05, shake: 0.05 });
  theatre.sheet({ map: paintSpot('6 58 36', 0.5), order: 0, z: 0.002 }, (seconds) => ({ width: 24, opacity: 0.7 * clamp01(seconds / 0.35) }));

  // The mark that it leaves on the cloth: somebody will have to pay for it.
  const scrape = (from: number, wide: number, opacity: number) => {
    const line = jaggedLine([0, 0], [1, 0], 22, 0.018);
    theatre.thread(line, {
      width: wide, color: 0xbfe0d0, order: 1, z: 0.012,
    }, (seconds, span) => {
      const [startX, startY] = along(span, courseAt(SLIPS)[0] + from, from * 0.6);
      const [endX, endY] = along(span, courseAt(STOPS)[0] - 0.2 + from, ASIDE - 0.2 + from * 0.6);
      return {
        drawn: easeOut((seconds - SLIPS) / (STOPS - SLIPS)), x: startX, y: startY, turn: Math.atan2(endY - startY, endX - startX), size: Math.hypot(endX - startX, endY - startY), opacity,
      };
    });
  };
  scrape(0, 0.045, 0.5);
  scrape(0.22, 0.02, 0.4);
  addPuff(theatre, 7, {
    at: SLIPS, colors: [0x8fc4ff, 0x5a9be8, 0xb8dcff], reach: [0.8, 2.2], size: [0.7, 1.5], strength: 0.55, lasts: 0.9,
  });

  let rack: ReturnType<typeof rackAt> | undefined;
  /** How far the only one goes. */
  const gone = (seconds: number) => 3.3 * easeOut((seconds - LEAVES) / 1.35) - 0.1 * ease((seconds - LEAVES - 1.2) / 0.35);
  const placeOf = (index: number, seconds: number, span: Span): Point => {
    rack ??= rackAt(x, y, aimOf(span, x, y));
    const [left, up] = rack[index];
    if (index !== KIND || seconds < LEAVES) return [left, up];
    const [asideX, asideY] = along(span, -0.12, 1);
    const long = Math.hypot(asideX, asideY);
    return [left + (asideX / long) * gone(seconds), up + (asideY / long) * gone(seconds)];
  };
  const shape = new SphereGeometry(BALL, 28, 18);
  const [axis, turn] = [new Vector3(), new Quaternion()];
  const shown = (seconds: number) => clamp01((seconds - 0.02) / 0.2);
  skinsOnce().forEach((map, index) => {
    const lacquer = matterOf(theatre, { map, roughness: 0.09, envMapIntensity: 2.3 });
    const ball = new Mesh(shape, lacquer);
    // Each of them shows its number, more or less.
    const lying = new Quaternion().setFromAxisAngle(axis.set(0, 0, 1), between(-0.7, 0.7)).multiply(new Quaternion().setFromAxisAngle(axis.set(between(-0.5, 0.5), 1, 0).normalize(), Math.PI / 2 + between(-0.4, 0.4)));
    theatre.put(ball, { isWide: true, order: 2, z: 0 }, [shape, lacquer, map], (seconds, span) => {
      const [left, up] = placeOf(index, seconds, span);
      ball.visible = shown(seconds) > 0.01;
      // The breath of the die, going past.
      const shiver = seconds > SLIPS ? Math.sin(seconds * 40 + index) * 0.012 * Math.exp(-6 * (seconds - SLIPS)) : 0;
      ball.position.set(left + shiver, up, BALL);
      ball.scale.setScalar(shown(seconds) || 0.0001);
      ball.quaternion.copy(lying);
      if (index === KIND && seconds > LEAVES) {
        const [fromX, fromY] = placeOf(index, 0, span);
        ball.quaternion.premultiply(turn.setFromAxisAngle(axis.set(-(up - fromY), left - fromX, 0).normalize(), gone(seconds) / BALL));
      }
    });
  });
  theatre.swarm(COUNT, {
    map: paintSpot('2 16 10', 0.45), isWide: true, order: 1, z: 0.01,
  }, (index) => (seconds, span) => {
    const [left, up] = placeOf(index, seconds, span);
    return { x: left + 0.16, y: up - 0.2, width: shown(seconds) * BALL * 2.9 };
  }, () => 0.72);
};
