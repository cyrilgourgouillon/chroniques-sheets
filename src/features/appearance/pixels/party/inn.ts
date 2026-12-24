import { isWoven } from '@/shared/utils/weave';
import { drawFlames } from '../camp';
import { INK } from '../layers';
import { PixelGrid } from '../PixelGrid';
import { drawRows } from '../rows';
import { shine } from './light';
import { PARTY, WAIST, type Place } from './place';
import { TABLEWARE } from './tableware';

/** The top of the table, its edge, and where its feet touch the floor. */
const TABLE = { top: WAIST, edge: 75, foot: 91 };
const LAMPLIGHT = '#ffd9a0';
const HEARTH = { x: 172, y: 60 };
const LANTERNS = [51, 149];

function drawWindow(picture: PixelGrid) {
  const [left, top, width, height] = [82, 9, 36, 30];
  picture.fill(left, top, width, height, (x, y) => {
    const arch = Math.hypot(x - 99.5, Math.min(0, y - top - 17));
    if (arch > 17.8) return null;
    if (arch > 15.6 || x < left + 2 || x > left + width - 3 || y > top + height - 3) return y > top + height - 3 ? '#9a5d45' : '#2a1320';
    if (y > top + 23) return isWoven(x, y, 0.5) ? '#2b3f7c' : '#23346c';
    return y > top + 14 ? '#1f2c62' : '#182150';
  });
  picture.dots('#dfe9ff', [90, 17], [95, 24], [88, 27], [111, 29], [104, 32]);
  picture.fill(103, 13, 9, 9, (x, y) => (Math.hypot(x - 107, y - 17) < 4.2 && Math.hypot(x - 109, y - 15.6) > 3.4 ? '#fbf3c4' : null));
  picture.rect(99, top, 2, height - 2, '#2a1320');
  picture.fill(left + 2, top + 16, width - 4, 1, (x, y) => (picture.at(x, y) ? '#2a1320' : null));
}

function drawBarrel(picture: PixelGrid, centerX: number, centerY: number, radius: number) {
  picture.fill(centerX - radius, centerY - radius, radius * 2 + 1, radius * 2 + 1, (x, y) => {
    const distance = Math.hypot(x - centerX, y - centerY) / radius;
    if (distance > 1) return null;
    if (distance > 0.9) return '#2a1320';
    if (distance > 0.74) return x + y < centerX + centerY ? '#8f8796' : '#5d5668';
    if (x === centerX - 4 || x === centerX + 4) return '#5a3029';
    return y < centerY ? '#a5694a' : '#87523d';
  });
  picture.rect(centerX - 1, centerY + 2, 3, 4, '#d8a24e');
  picture.set(centerX, centerY + 6, '#8a5a2c');
}

const BOTTLES = [[0, '#5fae7a', 8], [5, '#d8635a', 6], [10, '#e9b44c', 7], [16, '#7f8fe0', 9], [21, '#5fae7a', 6]] as const;

function drawShelf(picture: PixelGrid, left: number, y: number) {
  BOTTLES.forEach(([x, glass, height]) => {
    picture.rect(left + x + 1, y - height, 3, height, glass);
    picture.rect(left + x + 2, y - height - 2, 1, 2, glass);
    picture.set(left + x + 1, y - height + 1, '#fff1cf');
  });
  picture.rect(left - 1, y, 28, 2, '#9a5d45');
  picture.rect(left - 1, y + 1, 28, 1, '#40202e');
}

function drawHearth(picture: PixelGrid) {
  const { x: center } = HEARTH;
  picture.fill(center - 25, 22, 51, TABLE.top - 22, (x, y) => {
    const side = Math.abs(x - center);
    const isMouth = side < 16 && Math.hypot(side, Math.min(0, y - 46)) < 16;
    if (isMouth) return side > 13 || y < 34 ? '#1c0d18' : '#2b1018';
    if (y < 26) return y === 22 ? '#c98a55' : '#7d4637';
    if (side > 22) return null;
    // Stones, never two rows alike.
    const row = Math.floor((y - 26) / 6);
    const column = (x + row * 5 + (row % 2) * 3) % 11;
    if ((y - 26) % 6 === 5 || column === 0) return '#4a3340';
    return ['#7f6a72', '#8c767b', '#75616b'][(Math.floor((x + row * 5 + (row % 2) * 3) / 11) + row) % 3];
  });
  // On the mantelpiece, what is left of an old adventure.
  picture.fill(center - 8, 8, 15, 15, (x, y) => {
    const [across, down] = [Math.abs(x - center + 1), y - 8];
    const reach = down < 8 ? 7 : 7 - (down - 8) * 1.1;
    if (across > reach) return null;
    if (across > reach - 1.2 || down === 0) return '#d8a24e';
    if (across < 1 || down === 5) return '#e8d6b0';
    return (x < center - 1) === (down < 5) ? '#a63d3a' : '#7c2a34';
  });
}

function room() {
  const picture = new PixelGrid(PARTY.width, PARTY.height);
  picture.rect(0, 0, PARTY.width, TABLE.top + 8, '#5b2f3a');
  // Boards of every width.
  for (let x = 0, board = 0; x < PARTY.width; x += 9 + ((board * 5) % 6), board += 1) {
    picture.rect(x, 0, 1, TABLE.top + 8, '#40202e');
    picture.rect(x + 1, 0, 1, TABLE.top + 8, '#6d3a42');
  }
  picture.rect(0, 48, PARTY.width, TABLE.top - 40, '#4b2631');
  picture.rect(0, 47, PARTY.width, 1, '#8a5040');
  picture.rect(0, 48, PARTY.width, 1, '#351a27');
  drawWindow(picture);
  drawBarrel(picture, 14, 57, 11);
  drawBarrel(picture, 38, 57, 11);
  drawBarrel(picture, 26, 37, 11);
  drawShelf(picture, 48, 40);
  drawShelf(picture, 126, 40);
  drawHearth(picture);
  picture.rect(0, 0, PARTY.width, 6, '#3a1c2a');
  picture.rect(0, 5, PARTY.width, 1, '#7c4548');
  // The floor.
  picture.rect(0, 72, PARTY.width, PARTY.height - 72, '#6b3f36');
  for (let y = 78; y < PARTY.height; y += 6) picture.rect(0, y, PARTY.width, 1, '#472730');
  for (const [x, y] of [[20, 73], [77, 73], [131, 73], [48, 79], [104, 79], [168, 79], [12, 85], [66, 85], [140, 85], [92, 91], [183, 91]]) picture.rect(x, y, 1, 5, '#472730');
  return picture;
}

function drawTable(picture: PixelGrid) {
  const { top, edge, foot } = TABLE;
  picture.fill(4, top, PARTY.width - 8, edge - top, (x, y) => {
    const away = edge - 1 - y;
    if (x < 4 + away * 0.6 || x > PARTY.width - 5 - away * 0.6) return null;
    if (y === top) return '#7a4a36';
    // The grain of the wood runs along the boards.
    if (y === top + 4) return '#a5683f';
    return (x * 3 + y * 17) % 41 < 3 ? '#b97a4a' : '#cd8f58';
  });
  picture.rect(3, edge, PARTY.width - 6, 1, '#efb878');
  picture.rect(3, edge + 1, PARTY.width - 6, 5, '#8a5540');
  picture.rect(3, edge + 6, PARTY.width - 6, 1, '#3a1c2a');
  picture.fill(4, edge + 7, PARTY.width - 8, 6, (x, y) => (isWoven(x, y, 1 - (y - edge - 6) / 6) ? '#2c1522' : null));
  for (const left of [13, PARTY.width - 24]) {
    picture.rect(left, edge + 7, 11, foot - edge - 7, INK);
    picture.rect(left + 1, edge + 7, 9, foot - edge - 8, '#7a4836');
    picture.rect(left + 1, edge + 7, 2, foot - edge - 8, '#a5683f');
  }
}

const ROAST = drawRows([
  '.......ooooo.......',
  '.....oohhlttoo..ok.',
  '....ohhlltttttookko',
  '...ohllttttttTTokko',
  '...olltttttTTTToo..',
  '.oootttttTTTTTooo..',
  'okgKoooooooooooKgko',
  '.okkkkkkkkkkkkkkko.',
  '..ooooooooooooooo..',
], TABLEWARE);
const LOAF = drawRows(['..oooooooo..', '.ohhlohlohlo', 'olhlclhlclho', 'occlcclcclco', '.oooooooooo.'], TABLEWARE);
const CHEESE = drawRows(['.....ooo.', '...ooyyyo', '.ooyyydyo', 'oyyyyyyyo', 'oddydddyo', 'ooooooooo'], TABLEWARE);
/** It fell on a face that nobody has read yet. */
const DIE = drawRows(['....oo....', '..oorroo..', 'oorrpprroo', 'orrrpprrRo', 'orrppppRRo', 'orppppppRo', 'offppppppo', 'ooRRRRRRoo', '..ooRRoo..', '....oo....'], TABLEWARE);
const CANDLE = drawRows(['.oo.', 'owko', 'owko', 'owko', 'owKo', 'oddo', '.oo.'], TABLEWARE);
/** What waits between the guests: nothing in front of a face. */
const MEAL = [[ROAST, 90, 65], [CHEESE, 55, 67], [LOAF, 126, 69], [DIE, 156, 66]] as const;
const CANDLES = [[85, 63], [121, 63]] as const;

/** The back of a chair that waits for somebody. */
function drawEmptyChair(picture: PixelGrid, center: number) {
  for (const left of [center - 11, center + 8]) {
    picture.rect(left, 45, 4, TABLE.top - 44, INK);
    picture.rect(left + 1, 46, 2, TABLE.top - 45, '#a5683f');
  }
  for (const y of [47, 54]) {
    picture.rect(center - 8, y, 16, 4, INK);
    picture.rect(center - 8, y + 1, 16, 2, '#8a5540');
    picture.rect(center - 8, y + 1, 16, 1, '#c98a55');
  }
}

/** Where the friends meet, most of the time. */
export const inn: Place = {
  light: LAMPLIGHT,
  far: '#3a1c2a',
  backdrop: room,
  front() {
    const table = new PixelGrid(PARTY.width, PARTY.height);
    drawTable(table);
    MEAL.forEach(([dish, x, y]) => table.stamp(dish, x, y));
    CANDLES.forEach(([x, y]) => table.stamp(CANDLE, x, y));
    return table;
  },
  behind(picture, tick) {
    shine(picture, { x: HEARTH.x, y: HEARTH.y - 6 }, 52 + [0, 2, 1, 3][tick % 4], '#ff8a3c', 0.42);
    drawFlames(picture, tick, HEARTH, 0.95);
    LANTERNS.forEach((x, index) => {
      shine(picture, { x, y: 14 }, 40 + (Math.floor((tick + index * 5) / 4) % 3), LAMPLIGHT, 0.36);
      picture.rect(x, 5, 1, 4, '#1d0e18');
      picture.rect(x - 2, 9, 5, 1, '#1d0e18');
      picture.rect(x - 3, 10, 7, 9, '#1d0e18');
      picture.rect(x - 2, 11, 5, 7, '#ffcf6e');
      picture.rect(x - 1, 12 + (Math.floor((tick + index * 7) / 3) % 2), 3, 4, '#fff6d0');
    });
  },
  before(picture, tick) {
    CANDLES.forEach(([x, y], index) => {
      const flame = Math.floor((tick + index * 3) / 2) % 3;
      shine(picture, { x: x + 1, y: y - 1 }, 15 + (flame % 2), '#ffc46a', 0.4);
      picture.rect(x + 1, y - 3 - (flame === 1 ? 1 : 0), 2, 3 + (flame === 1 ? 1 : 0), '#ffb64a');
      picture.set(x + 1 + (flame === 2 ? 1 : 0), y - 2, '#fff6c2');
    });
  },
  chair: drawEmptyChair,
  bed: { left: 10, feet: 75 },
};
