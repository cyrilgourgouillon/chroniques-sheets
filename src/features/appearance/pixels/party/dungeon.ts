import { isWoven } from '@/shared/utils/weave';
import { drawFlames } from '../camp';
import { mix, rgb } from '../color';
import { drawCube } from '../halt';
import { PixelGrid } from '../PixelGrid';
import { drawRows } from '../rows';
import { shine } from './light';
import { PARTY, WAIST, type Place } from './place';

const TORCHES = [45, 155];
const DARK = '#0d0b18';

function drawStones(picture: PixelGrid, left: number, top: number, width: number, height: number) {
  picture.fill(left, top, width, height, (x, y) => {
    const row = Math.floor(y / 8);
    const column = x + row * 9 + (row % 2) * 4;
    if (y % 8 === 7 || column % 17 === 0) return '#1d1b2e';
    if (y % 8 === 0) return '#4b4a66';
    return ['#38374f', '#3f3e58', '#33324a'][(Math.floor(column / 17) * 5 + row * 3) % 3];
  });
}

function backdrop() {
  const picture = new PixelGrid(PARTY.width, PARTY.height);
  drawStones(picture, 0, 0, PARTY.width, PARTY.height);
  // A vault that leads further down.
  picture.fill(66, 0, 68, 70, (x, y) => {
    const away = Math.hypot(x - 99.5, Math.min(0, y - 32));
    if (away > 34) return null;
    if (away > 28) return Math.floor(Math.atan2(Math.min(0, y - 32), x - 99.5) * 5.5 + (y > 32 ? Math.floor(y / 9) : 0)) % 2 ? '#5b5975' : '#4a4963';
    return DARK;
  });
  // Pillars.
  for (const left of [14, 172]) {
    picture.rect(left, 0, 14, 70, '#4e4d69');
    picture.rect(left, 0, 3, 70, '#64637f');
    picture.rect(left + 11, 0, 3, 70, '#33324a');
    picture.rect(left - 3, 4, 20, 5, '#5b5975');
    picture.rect(left - 3, 9, 20, 1, '#25233a');
    for (const y of [23, 39, 55]) picture.rect(left, y, 14, 1, '#33324a');
  }
  // Chains, and what nobody came back for.
  for (const [x, length] of [[37, 13], [163, 9]] as const) for (let y = 0; y < length; y += 1) picture.set(x + (y % 2), y, '#8a8ca6');
  // A web in the corner.
  for (let step = 0; step < 15; step += 1) {
    picture.set(step, 14 - step, '#8f90ab');
    if (step < 9) picture.set(step, 8 - step, '#8f90ab');
    picture.set(Math.round(step * 0.62), Math.round(step * 0.62), '#8f90ab');
  }
  return picture;
}

const EYE_COLORS = {
  o: '#1a0f1e', p: '#a2557a', P: '#c97a92', d: '#74385f', w: '#fff4e2', W: '#e3cfc6', i: '#ffb52e', I: '#e07a1c', k: '#120a14', t: '#fff4e2', m: '#4a1230', g: '#9be25a',
};
/** It has too many eyes, and all of them are open. */
const watcherRows = (eye: readonly string[]) => [
  '...ogo......ogo......ogo...',
  '...opo......opo......opo...',
  '....opo..ooooooooo..opo....',
  '.ogo.opooPPPPPPPpooopo.ogo.',
  '..opoooPPPPPPPPPPppoooopo..',
  '...oopPPPpppppppppppdpoo...',
  '....oPPpoooooooooooppdo....',
  `...oPPoo${eye[0]}oopdo...`,
  `...oPpo${eye[1]}opdo...`,
  `...oPpo${eye[2]}opdo...`,
  `...oPpo${eye[3]}opdo...`,
  `...oPPoo${eye[4]}oopdo...`,
  '....oPPpooooooooooopdo.....',
  '....opppppppppppppppdo.....',
  '.....otmtmtmtmtmtmtdo......',
  '.....ommmmmmmmmmmmmdo......',
  '......ootmtmtmtmtoo........',
  '........ooooooooo..........',
];
const looking = (shift: number) => {
  const row = (iris: string, width: number) => {
    const cells: string[] = Array.from({ length: width }, (_, index) => (index > width - 4 ? 'W' : 'w'));
    [...iris].forEach((mark, index) => { cells[Math.floor((width - iris.length) / 2) + shift + index] = mark; });
    return cells.join('');
  };
  return drawRows(watcherRows([row('iii', 9), row('iikIi', 11), row('ikkkI', 11), row('iikIi', 11), row('III', 9)]), EYE_COLORS);
};
const WATCHER = [looking(-2), looking(0), looking(2)];
const WATCHER_BLINKS = drawRows(watcherRows(['ppppppppp', 'ppppppppppp', 'ooooooooooo', 'ddddddddddd', 'ddddddddd']), EYE_COLORS);

const GOBLIN = drawRows([
  '....oooooo....',
  'oo.oglllgggo.oo',
  'ogoglllgggggogo',
  '.oglyyolyyogdo.',
  '..ogykogykogo..',
  '..ogggdgggddo..',
  '..ogowowowgdo..',
  '...ogddddddo...',
  '....oooooooo...',
  '...obbbrbbbdo..',
  '..obbbbrbbbddo.',
  '..oggbbrbbbggo.',
], {
  o: '#14200f', g: '#6fae4a', l: '#97d066', d: '#457a34', y: '#ffe25a', k: '#1a0a10', w: '#fff6e0', b: '#7a4f3a', r: '#c8a24e',
});
const KNIFE = drawRows(['.oo', 'ogo', 'ogo', 'ogo', 'ogo', 'bbb', '.w.', '.w.'], {
  o: '#14200f', g: '#d6dee8', b: '#c8a24e', w: '#7a4f3a',
});

const SKULL = drawRows(['..oooooo..', '.owwwwwwo.', 'owwwwwwwso', 'owkkwwkkso', 'owkkwwkkso', 'owwwkkwwso', '.owwwwwso.', '.owkwkwso.', '..oooooo..'], {
  o: '#0d0b18', w: '#efe8d6', s: '#b9b09c', k: '#1d1b2e',
});

/** What is left of a wall: enough to stand behind. */
function front() {
  const picture = new PixelGrid(PARTY.width, PARTY.height);
  picture.fade(WAIST + 11, PARTY.height, ['#2f2e44', '#24233a', '#1a1930']);
  picture.fill(0, 0, PARTY.width, WAIST + 11, () => null);
  const topAt = (x: number) => WAIST + [0, 1, 0, -2, 0, 1, 0, -1, 1, 0][Math.floor(x / 20) % 10];
  picture.fill(0, WAIST - 3, PARTY.width, 16, (x, y) => {
    const top = topAt(x);
    if (y < top) return null;
    const row = Math.floor((y - WAIST + 8) / 7);
    const column = x + row * 11;
    if (y === top) return '#8583a0';
    if ((y - WAIST + 8) % 7 === 0 || column % 20 === 0) return '#1d1b2e';
    if (y < top + 3 && isWoven(x, y, 0.25) && Math.sin(x * 0.13) > 0.2) return '#5f8a52';
    return ['#5b5975', '#646280', '#525069'][(Math.floor(column / 20) + row * 2) % 3];
  });
  for (let x = 6; x < PARTY.width; x += 27) picture.rect(x, 85 + ((x * 7) % 8), 9, 1, '#3b3a55');
  picture.stamp(SKULL, 89, 82);
  picture.rect(102, 88, 9, 2, '#e8e2d2');
  picture.dots('#e8e2d2', [101, 87], [101, 90], [111, 87], [111, 90]);
  return picture;
}

/** Two of them, who had not planned on so many people. They duck from time to time. */
function drawGoblins(picture: PixelGrid, tick: number) {
  for (const [left, start, isLeft] of [[24, 0, true], [160, 37, false]] as const) {
    const now = (tick + start) % 90;
    const duck = now < 8 ? 8 - now : Math.max(0, now - 82);
    const top = 82 + duck + (Math.floor((tick + start) / 5) % 2 && !duck ? -1 : 0);
    const goblin = isLeft ? GOBLIN : GOBLIN.mirrored();
    picture.stamp(goblin, left, top);
    picture.stamp(KNIFE, isLeft ? left + 14 : left - 2, top + 2 + (Math.floor((tick + start) / 5) % 2));
  }
}

/** Back to back, with everybody they have woken up. */
export const dungeon: Place = {
  light: '#ffb25e',
  far: '#14122a',
  isArmed: true,
  backdrop,
  front,
  behind(picture, tick) {
    TORCHES.forEach((x, index) => {
      shine(picture, { x, y: 14 }, 46 + (Math.floor((tick + index * 5) / 3) % 3) * 2, '#ff9a45', 0.5);
      picture.rect(x - 1, 17, 3, 10, '#5a3a2a');
      picture.rect(x - 2, 15, 5, 3, '#8a8ca6');
      drawFlames(picture, tick + index * 2, { x, y: 15 }, 0.55);
    });
    // Pairs of eyes, down in the vault.
    for (const [x, y, start] of [[80, 46, 0], [116, 41, 33], [92, 55, 61]] as const) {
      const now = (tick + start) % 88;
      if (now < 60 && now % 23 > 1) picture.dots('#ff5a3c', [x, y], [x + 3, y]);
    }
    const gaze = [1, 2, 2, 1, 0, 0][Math.floor(tick / 11) % 6];
    picture.stamp(tick % 53 < 3 ? WATCHER_BLINKS : WATCHER[gaze], 86, 5 + Math.round(Math.sin(tick * 0.12) * 2));
  },
  before(picture, tick) {
    drawGoblins(picture, tick);
    // It goes by, without a hurry, and one can see everything through it.
    drawCube(picture, tick, Math.round(206 - ((tick * 0.6) % 330)), 95);
    picture.fill(0, WAIST + 12, PARTY.width, 8, (x, y) => {
      const below = picture.at(x, y);
      const mist = Math.sin(x * 0.05 + tick * 0.05) + Math.sin(x * 0.021 - tick * 0.03);
      return below && isWoven(x, y, mist * 0.16) ? mix(below, rgb('#8f90b8'), 0.3) : null;
    });
  },
};
