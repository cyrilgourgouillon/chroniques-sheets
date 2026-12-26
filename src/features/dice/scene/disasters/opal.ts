import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { paintDisc } from '../textures';
import { addMist } from '../triumphs/decor';
import { addVeils } from '../triumphs/opal';
import { paintEmblem, paintSpot } from '../triumphs/props';
import { ease } from '../triumphs/sky';
import { fitted, pop, type Triumph } from '../triumphs/theatre';

/** The same sky as for a 20, one winter Monday. The colours go first, then the rest gives up. The page turns grey too: see `Flash.css`. */
const [FADES, SIGHS] = [0.3, 1.7];

export const greyDay: Triumph = (theatre) => {
  theatre.lasts(3.3);
  theatre.lead((seconds) => {
    const sigh = envelope(seconds, [SIGHS, SIGHS + 0.45, SIGHS + 0.5, SIGHS + 1.1]);
    return { lift: 0.55 * Math.sin(clamp01(seconds / 0.7) * Math.PI) + 0.22 * ease(sigh), turn: -0.09 * ease(sigh) };
  });
  /** What is left of the colours, from 1 to 0. */
  const joy = (seconds: number) => 1 - ease((seconds - FADES) / 0.65);
  addVeils(theatre, (seconds, { hue }) => ({
    // They hang lower and lower, as washing under the rain.
    rise: 0.85 * envelope(seconds, [0, 0.7, 9, 10]) * (1 - 0.5 * ease((seconds - 0.8) / 2.2)),
    fallen: 0.34 * ease((seconds - 0.6) / 2.6),
    opacity: (0.34 + 0.4 * joy(seconds)) * envelope(seconds, [0.02, 0.4, 2.2, 3.25]),
    color: [hue, 0.9 * joy(seconds) + 0.05, 0.52 + 0.06 * joy(seconds)],
  }), 0.42);
  addMist(theatre, 4, {
    light: '150 156 166', reach: [1.4, 5.4], from: 0.5, to: 3.25, strength: 0.2, size: [3.4, 6],
  });
  // A single ring sets off, and turns back.
  theatre.sheet({
    map: paintDisc(256, [[0.7, 'rgb(196 200 208 / 0)'], [0.86, 'rgb(196 200 208 / 0.8)'], [1, 'rgb(196 200 208 / 0)']]), additive: true, order: 3, z: 0.05,
  }, (seconds) => {
    const age = clamp01((seconds - 0.35) / 1.7);
    return age > 0 && age < 1 ? { width: 2 + 4.4 * Math.sin(age ** 0.7 * Math.PI) ** 0.9, opacity: 0.4 * envelope(age, [0, 0.15, 0.4, 1]) } : null;
  });
  theatre.sheet({
    map: paintSpot('176 182 192', 0.2), additive: true, order: 0, z: 0.006,
  }, (seconds) => ({ width: 6.4 - 1.6 * ease((seconds - 0.6) / 2), opacity: (0.24 + 0.4 * joy(seconds)) * envelope(seconds, [0, 0.3, 2.3, 3.2]) }));

  // It drizzles. Not a storm: that would at least be something.
  const drops = 74;
  const slope = -TAU * 0.262;
  const fallOf = (index: number) => ({ side: (index * 0.61803398875) % 1, phase: (index * 0.41421356237) % 1, speed: 7.5 + (index % 5) * 0.8 });
  theatre.swarm(drops, {
    colors: [0xaeb6c2, 0x8f97a4, 0xc8ced8], order: 4, z: 1.7,
  }, (index) => {
    const { side, phase, speed } = fallOf(index);
    return (seconds, span) => {
      const [width, height] = [fitted(9, span), fitted(9, span)];
      const way = (phase * (height + 2) + seconds * speed) % (height + 2);
      return {
        x: (side - 0.5) * (width + 2) - way * 0.075, y: height / 2 + 1 - way, turn: slope, width: 0.42, height: 0.028,
      };
    };
  }, (seconds) => 0.42 * envelope(seconds, [0.6, 1.3, 2.6, 3.25]));
  // Where they land.
  theatre.swarm(16, {
    map: paintDisc(64, [[0.7, 'rgb(200 208 220 / 0)'], [0.86, 'rgb(200 208 220 / 0.9)'], [1, 'rgb(200 208 220 / 0)']]), additive: true, order: 1, z: 0.02,
  }, (index) => {
    const [left, up, start] = [between(-0.46, 0.46), between(-0.46, 0.46), 0.8 + (index / 16) * 1.7];
    return (seconds, span) => {
      const [width, height] = [fitted(9, span), fitted(8, span)];
      const age = (seconds - start) / 0.6;
      return age > 0 && age < 1 ? { x: left * width, y: up * height, width: 0.15 + 1.1 * easeOut(age) } : null;
    };
  }, (seconds) => 0.3 * envelope(seconds, [0.7, 1, 2.6, 3.2]));

  // Somebody comes and sees, does not stay, and goes home by the shortest way.
  const paws = 11;
  const turns = 5;
  const homeward = theatre.x > 0 ? -1 : 1;
  theatre.swarm(paws, { map: paintEmblem('opal', '#ffffff'), colors: [0x8d939e, 0x7b818c], order: 5 }, (index) => {
    const isBack = index >= turns;
    const step = isBack ? index - turns : turns - 1 - index;
    const angle = isBack ? -0.5 : 0.42;
    const [reach, aside] = [2.1 + step * 0.92, (index % 2 ? 0.26 : -0.26)];
    const [x, y] = [Math.cos(angle) * reach - Math.sin(angle) * aside, Math.sin(angle) * reach + Math.cos(angle) * aside];
    const heading = (isBack ? angle : angle + Math.PI) - TAU / 4;
    return (seconds) => ({
      x: homeward * x, y, turn: homeward > 0 ? heading : -heading, width: 0.72 * pop((seconds - 0.75 - index * 0.13 - (isBack ? 0.3 : 0)) / 0.18),
    });
  }, (seconds) => 0.75 * (1 - ease((seconds - 2.85) / 0.4)));
};
