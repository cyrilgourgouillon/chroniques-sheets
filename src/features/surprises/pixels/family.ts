import { setUpGathering } from '@/features/appearance/pixels/camp';
import {
  catAt, purringCat, STRAY, type CatLook,
} from '@/features/appearance/pixels/cat';
import { mix, rgb } from '@/features/appearance/pixels/color';
import { dragonIn } from '@/features/appearance/pixels/dragon';
import { BUTTERFLY, CROW_PERCHED, drawCube } from '@/features/appearance/pixels/halt';
import { drawFullMoon } from '@/features/appearance/pixels/nightSky';
import type { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import type { Look } from '@/features/appearance/pixels/portrait';
import { drawRows } from '@/features/appearance/pixels/rows';
import { placeBard } from './bard';
import { CHEST, PEEKING } from './mimic';
import { drawWhelp } from './whelp';

const PAINTS = {
  o: '#1d1328', n: '#4fb676', N: '#2f7a52', w: '#fffaf0', y: '#ffd45e', b: '#a5663c', B: '#d39a62', c: '#f3dfc2', p: '#f5a5b8', a: '#a5896a', A: '#d9c19a',
};
/** It never quite recovered from the spell. */
const FROG = [
  ['..oo...oo..', '.onno.onno.', 'onwonnnowno', 'onoonnnoono', 'onnnnnnnnno', 'onoooooooNo', '.onwwwwwNo.', 'onnNwwwNnno', 'oooo...oooo'],
  ['..oo...oo..', '.onno.onno.', 'onnnnnnnnno', 'onoonnnoono', 'onnnnnnnnno', 'onoooooooNo', 'onwwwwwwwNo', 'onnNwwwNnno', 'oooo...oooo'],
].map((rows) => drawRows(rows, PAINTS));
const HAMSTER = drawRows(['.o...o.', 'obooobo', 'obBBBbo', 'oBoBoBo', 'oBccpBo', 'oBcccBo', '.obobo.'], PAINTS);
const MOTH = [['a.a', 'AaA', '.a.'], ['.a.', 'AaA', '...']].map((rows) => drawRows(rows, PAINTS));
/** High up, with the moon behind it. */
const DRAGON = dragonIn({ o: '#1a1c3c', m: '#2c3162', f: '#3c437a' });

export const FAMILY = { width: 190, height: 64 };
/** One after the other, they come out of the woods, each in this many pictures. */
const HOPS_FOR = 9;

type Guest = (picture: PixelGrid, tick: number, up: number) => void;
/** Whoever was met along the way, in the order in which they come and sit down. */
const GUESTS: readonly Guest[] = [
  (picture, tick, up) => picture.stamp(FROG[tick % 26 < 2 ? 1 : 0], 3, 53 - up),
  (picture, tick, up) => picture.stamp(HAMSTER, 14, 43 - up - (tick % 34 < 3 ? 1 : 0)),
  (picture, tick, up) => placeBard(picture, tick, [113, 60 - up], { isSinging: Math.floor(tick / 40) % 2 === 0 }),
  (picture, tick, up) => {
    picture.stamp(CHEST, 133, 57 - CHEST.height - up);
    if (tick % 44 > 30) picture.stamp(PEEKING, 145, 57 - 7 - up);
  },
  (picture, tick, up) => picture.stamp(CROW_PERCHED, 140, 57 - CHEST.height - 6 - up - (tick % 23 < 2 ? 1 : 0)),
  (picture, tick, up) => picture.stamp(drawWhelp(tick, null), 151, 40 - up),
];
/** What stands further away, in its own light. */
const STRANGERS: readonly Guest[] = [
  (picture, tick) => {
    drawCube(picture, tick, 160, 50);
    picture.stamp(BUTTERFLY[Math.floor(tick / 6) % 2], 169, 20);
  },
];

/** The pictures by which everybody is there. */
export const everyoneBy = (first: number, pace: number) => first + pace * (GUESTS.length + STRANGERS.length) + HOPS_FOR;

/**
 * All of them around the same fire. They come one at a time, from `first` on, every `pace` pictures. Once `isOver`,
 * they all look this way.
 */
export function setUpFamily(look: Look, cat: CatLook | null, { first, pace }: { first: number; pace: number }) {
  const gathering = setUpGathering(look);
  const sinceArrival = (tick: number, rank: number) => tick - first - pace * rank;
  const join = (picture: PixelGrid, tick: number, guest: Guest, rank: number, isMerry: boolean) => {
    const since = sinceArrival(tick, rank);
    if (since < 0) return;
    // They jump in, and once more for the picture.
    const jump = since < HOPS_FOR ? Math.sin((since / HOPS_FOR) * Math.PI) * 7 : 0;
    guest(picture, tick, Math.round(jump) + (isMerry && Math.floor((tick + rank * 2) / 3) % 4 === 0 ? 2 : 0));
  };
  return (tick: number, isOver = false) => gathering(tick, isOver, {
    inSky(picture) {
      drawFullMoon(picture);
      const way = (tick % 260) * 1.1 - 45;
      picture.stamp(DRAGON[[0, 1, 2, 1][Math.floor(tick / 3) % 4]], Math.round(way), 2 + Math.round(Math.sin(tick * 0.06) * 2));
    },
    behind(picture) {
      STRANGERS.forEach((guest, index) => join(picture, tick, guest, GUESTS.length + index, false));
    },
    around(picture) {
      const own = cat ?? STRAY;
      const seated = isOver ? { picture: purringCat(own, tick), x: 67, y: 46 } : catAt(own, tick);
      if (seated) picture.stamp(seated.picture, seated.x, seated.y);
      GUESTS.forEach((guest, rank) => join(picture, tick, guest, rank, isOver));
      // It has found a better light than that of a purse.
      const turn = tick * 0.21;
      const place = [95 + Math.round(Math.cos(turn) * 13), 30 + Math.round(Math.sin(turn * 1.7) * 6)] as const;
      const moth = MOTH[tick % 2].map((pixel) => mix(pixel, rgb('#ffb45a'), 0.25));
      picture.stamp(moth, ...place);
    },
  });
}
