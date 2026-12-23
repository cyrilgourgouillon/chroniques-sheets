import { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { drawRows } from '@/features/appearance/pixels/rows';

const PAINTS = {
  o: '#3a1220', r: '#c8323c', R: '#f0604e', d: '#8a1f34', y: '#ffd45e', Y: '#fff0a8', a: '#d98f1c', w: '#fff6e0', g: '#ffe04a', k: '#1a0a10', b: '#ffb27a', m: '#e8843c',
};
/** Its wings folded, its tail around it, and its chin on its claws. */
const BACK = [
  '............oo...oo.......',
  '...........odRo.odRo......',
  '..........odmRoodmRo......',
  '......y..odmmRddmmRo.y....',
  '.....oyoodmmRrdmmRroyo....',
  '....orrodmmRrdmmRrrrryo...',
  '...orRRodmRrdmmRrrrrRrro..',
  '..orRRrrodRrdmRrrrrrrRrro.',
  '..orRrrrroodrdRrrrdrrrrro.',
  '.orrRrdrrrrooodrrrrrdrrrro',
];
const head = (...eye: readonly [string, string]) => [
  '...oy...oy..',
  '..oyo..oyo..',
  '..orooorro..',
  '.orRRRRrrro.',
  ...eye,
  'orRrrrrrrrro',
  'okrkrrrbbrro',
  'orrrbbbbbbo.',
  '.owowooooo..',
];
const ASLEEP = drawRows(head('.orRRRRrrrro', '.oroooRrrrro'), PAINTS);
const WATCHING = drawRows(head('.oroggoRrrro', '.orgkkgrrrro'), PAINTS);
const LYING = drawRows(BACK, PAINTS);
const TAIL = drawRows(['...oooooooooo..', '.oorRrRrRrRrro.', 'oyyrrdrrdrrdrro', '.ooyooooooooooo'], PAINTS);
const HOARD = drawRows([
  '.......yYy...aYy.......yYa....',
  '...yYyyYaYyyYyaYyyYyyyYyyYyy..',
  '..yYaYyyyYyyaYyyyaYyYyaYyyaYy.',
  '.yyYyyaYyyYaYyyYyyYyyYyYaYyyYy',
  'aYyaYyyYyaYyyYyaYyyaYyyyYyyYaa',
], PAINTS);

export const LAIR = { width: 36, height: 24 };

/** It sleeps on what it takes for its own. `awakeFor` counts the pictures since some of it went away. */
export function drawWhelp(tick: number, awakeFor: number | null) {
  const picture = new PixelGrid(LAIR.width, LAIR.height);
  const isAwake = awakeFor !== null;
  const breath = !isAwake && Math.floor(tick / 9) % 2 ? 1 : 0;
  picture.stamp(HOARD, 3, 19);
  picture.stamp(LYING, 9, 8 + breath);
  picture.rect(13, 18, 21, 2, PAINTS.r);
  picture.stamp(TAIL, 19, 17);
  picture.stamp(isAwake ? WATCHING : ASLEEP, 3, 11 - (isAwake ? 3 : 0));
  // A coin that slid, now and then.
  if (tick % 60 < 5) picture.set(30, 19 + (tick % 60), PAINTS.Y);
  if (isAwake) {
    // Two threads of smoke: it is not pleased.
    for (const late of [0, 5]) {
      const age = awakeFor - late;
      if (age >= 0 && age < 9) picture.dots(age < 5 ? '#c9c4d0' : '#8f8a99', [2 - (age % 2), 13 - age], [3 - (age % 2), 12 - age]);
    }
    return picture;
  }
  const age = tick % 26;
  if (age < 12) picture.dots(age < 7 ? '#dcd7e4' : '#a39eae', [2 + (Math.floor(age / 3) % 2), 13 - age]);
  return picture;
}
