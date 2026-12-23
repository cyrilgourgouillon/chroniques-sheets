import { mix, rgb } from '@/features/appearance/pixels/color';
import { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { drawRows } from '@/features/appearance/pixels/rows';
import { painted, STRIP } from './strip';

const FLOOR = 38;
const WINDOW = {
  left: 8, top: 5, width: 26, height: 23,
};
const SCREEN = {
  left: 72, top: 9, width: 42, height: 19,
};
const YEARS = 7_500_000;
/** It has been at it for a while. */
const THINKS_UNTIL = 42;
/** All its lights go out, and one could hear a pin drop. */
export const MACHINE_ANSWERS = 52;
const WHALE_FALLS = 84;
const POT_FALLS = 100;
/** By then nothing else falls. */
export const MACHINE_ENDS = 118;

/** Three pixels wide, five high. */
const DIGITS = [
  ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'], ['.x.', 'xx.', '.x.', '.x.', 'xxx'], ['xxx', '..x', 'xxx', 'x..', 'xxx'], ['xxx', '..x', '.xx', '..x', 'xxx'], ['x.x', 'x.x', 'xxx', '..x', '..x'],
  ['xxx', 'x..', 'xxx', '..x', 'xxx'], ['xxx', 'x..', 'xxx', 'x.x', 'xxx'], ['xxx', '..x', '.x.', '.x.', '.x.'], ['xxx', 'x.x', 'xxx', 'x.x', 'xxx'], ['xxx', 'x.x', 'xxx', '..x', 'xxx'],
];

const WHALE = drawRows([
  '....o.o.......',
  '.....o........',
  '..oooooo....oo',
  '.obbbbbboo.obo',
  'obwkbbbbbbobbo',
  'obbbbbbbbbbbo.',
  '.occcccbbboo..',
  '..ooooooo.....',
], {
  o: '#22315e',
  b: '#5f86c9',
  w: '#fffaf0',
  k: '#1d1328',
  c: '#c5d8f2',
});
const POT = drawRows(['.pyp.', '..n..', '.nn..', 'ooooo', '.rrr.', '.rdr.'], {
  p: '#f5a5b8',
  y: '#ffd45e',
  n: '#4fb676',
  o: '#8a3f2a',
  r: '#c8653f',
  d: '#8a3f2a',
});

const hall = painted((picture) => {
  picture.fill(0, 0, STRIP.width, FLOOR, (x, y) => ((y % 8 === 7 || (x + (Math.floor(y / 8) % 2) * 9) % 18 === 0) ? '#1d2140' : '#272c52'));
  picture.fade(FLOOR, STRIP.height, ['#3b3558', '#221d38']);
  // The machine takes the rest of the wall.
  picture.rect(46, 3, 92, FLOOR - 3, '#141226');
  picture.rect(47, 4, 90, FLOOR - 5, '#6c7694');
  picture.rect(47, 4, 90, 1, '#9aa5c2');
  picture.rect(47, 4, 1, FLOOR - 5, '#9aa5c2');
  picture.rect(136, 4, 1, FLOOR - 5, '#4a5270');
  for (const x of [68, 117]) picture.rect(x, 5, 1, FLOOR - 7, '#4a5270');
  picture.rect(SCREEN.left - 2, SCREEN.top - 2, SCREEN.width + 4, SCREEN.height + 4, '#2b2f49');
  // The keys, then what lets it breathe.
  picture.fill(SCREEN.left, 32, SCREEN.width, 3, (x, y) => ((x + y) % 2 ? '#c9d2e6' : '#4a5270'));
  picture.fill(50, 29, 15, 6, (x, y) => (y % 2 ? '#2b2f49' : null));
  picture.fill(120, 29, 14, 6, (x, y) => (y % 2 ? '#2b2f49' : null));
});

const isInWindow = (x: number, y: number) => {
  const {
    left, top, width, height,
  } = WINDOW;
  const middle = left + width / 2;
  return x >= left && x < left + width && y < top + height && y >= top + Math.round(width / 2 - Math.sqrt(Math.max(0, (width / 2) ** 2 - (x + 0.5 - middle) ** 2))) * 0.6;
};

/** The days go by faster and faster, then one of them stays. */
function drawWindow(picture: PixelGrid, tick: number) {
  const {
    left, top, width, height,
  } = WINDOW;
  const isThinking = tick < THINKS_UNTIL;
  const age = isThinking ? (tick * (1 + tick / 30)) / 9 : 0.5;
  const moment = age % 1;
  const isNight = isThinking && Math.floor(age) % 2 === 1;
  const [high, low] = isNight ? ['#0c1130', '#2b2f6b'] : ['#69b7ea', '#d5f0ff'];
  const view = new PixelGrid(STRIP.width, STRIP.height);
  view.fill(left, top, width, height, (x, y) => {
    if (y > top + height - 5 - Math.round(1.6 * Math.sin(x * 0.35))) return isNight ? '#1c3a35' : '#5fae62';
    if (isNight && (x * 13 + y * 29) % 47 === 0) return '#fff6d0';
    return mix(rgb(high), rgb(low), (y - top) / height);
  });
  // The sun, then the moon, each from one side to the other.
  const x = Math.round(left - 3 + moment * (width + 2));
  const y = Math.round(top + 10 - Math.sin(moment * Math.PI) * 7);
  view.rect(x, y + 1, 5, 3, isNight ? '#e8e6ff' : '#ffe27a');
  view.rect(x + 1, y, 3, 5, isNight ? '#e8e6ff' : '#ffe27a');
  if (tick >= WHALE_FALLS) view.stamp(WHALE, left + 6, top - 9 + Math.round(((tick - WHALE_FALLS) ** 2) * 0.32));
  if (tick >= POT_FALLS) view.stamp(POT, left + 11, top - 7 + Math.round(((tick - POT_FALLS) ** 2) * 0.32));
  picture.fill(left - 1, top - 1, width + 2, height + 3, (column, row) => {
    if (isInWindow(column, row)) return view.at(column, row);
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([across, down]) => isInWindow(column + across, row + down)) ? '#8a7f9e' : null;
  });
  picture.rect(left + width / 2 - 1, top, 1, height, '#8a7f9e');
}

function write(picture: PixelGrid, digit: number, left: number, top: number, size: number, paint: string) {
  DIGITS[digit].forEach((row, y) => [...row].forEach((mark, x) => { if (mark === 'x') picture.rect(left + x * size, top + y * size, size, size, paint); }));
}

function drawScreen(picture: PixelGrid, tick: number) {
  const {
    left, top, width, height,
  } = SCREEN;
  const isLit = tick >= MACHINE_ANSWERS;
  const isThinking = tick < THINKS_UNTIL;
  picture.fill(left, top, width, height, (x, y) => {
    if (isLit) return y % 2 ? '#3a2408' : '#2c1a05';
    return isThinking && y % 2 ? '#0d2a1e' : '#08160f';
  });
  if (isThinking) {
    const years = String(Math.round(YEARS * Math.min(1, tick / (THINKS_UNTIL - 3)) ** 3)).padStart(7, '0');
    [...years].forEach((digit, index) => write(picture, Number(digit), left + 4 + index * 4 + (index > 0 ? 3 : 0) + (index > 3 ? 3 : 0), top + 4, 1, '#5dffa0'));
    // It hesitates, a dot after the other.
    for (let dot = 0; dot < Math.floor(tick / 3) % 4; dot += 1) picture.rect(left + 15 + dot * 5, top + 13, 2, 2, '#5dffa0');
  } else if (isLit) {
    const paint = tick < MACHINE_ANSWERS + 6 && tick % 2 ? '#fff6c2' : '#ffc93c';
    write(picture, 4, left + 10, top + 2, 3, paint);
    write(picture, 2, left + 23, top + 2, 3, paint);
  }
}

const LAMPS = ['#ff5f6d', '#ffd45e', '#5dffa0', '#6fc7ff'];

/** Lamps that blink as it thinks, die with it, then celebrate. */
function drawLamps(picture: PixelGrid, tick: number) {
  const isThinking = tick < THINKS_UNTIL;
  const isLit = tick >= MACHINE_ANSWERS;
  for (const [left, columns] of [[51, 4], [121, 4]]) {
    for (let row = 0; row < 3; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const wave = (column + row * 3 + left) * 7 + Math.floor(tick * (isLit ? 0.5 : 1));
        const isOn = (isThinking && wave % 5 < 2) || (isLit && (wave + column + row) % 3 > 0);
        picture.rect(left + column * 4, 19 + row * 3, 2, 2, isOn ? LAMPS[(column + row * 2 + (isLit ? Math.floor(tick / 3) : 0)) % LAMPS.length] : '#3a4060');
      }
    }
  }
  // Two reels, that turn as long as it thinks.
  for (const center of [58, 127]) {
    picture.fill(center - 5, 6, 11, 11, (x, y) => {
      const away = Math.hypot(x - center, y - 11);
      if (away > 5.2) return null;
      if (away > 4.2) return '#2b2f49';
      if (away < 1.3) return '#2b2f49';
      const spoke = Math.atan2(y - 11, x - center) + (isThinking ? tick * 0.55 : 1);
      return Math.cos(spoke * 3) > 0.35 ? '#8a6a4a' : '#d9c7a4';
    });
  }
}

/** Two of them wait for the answer. Their beards tell for how long. */
function drawWise(picture: PixelGrid, tick: number) {
  const beard = Math.min(7, Math.floor((Math.min(tick, THINKS_UNTIL) / THINKS_UNTIL) * 7));
  [[37, '#7d4fb0', '#5b3687', 0], [58, '#2f8f86', '#1f665f', 3]].forEach(([left, robe, shade, late]) => {
    const x = Number(left);
    const startled = tick >= MACHINE_ANSWERS && tick < MACHINE_ANSWERS + 5 ? -1 - ((tick + Number(late)) % 2) : 0;
    const top = FLOOR - 9 + startled;
    picture.rect(x, top + 5, 7, 8, String(robe));
    picture.rect(x, top + 5, 2, 8, String(shade));
    picture.rect(x + 1, top, 5, 5, '#e9b58b');
    picture.rect(x + 1, top - 1, 5, 2, '#d9d5e6');
    // From behind their beards, they look at the machine.
    picture.dots('#1d1328', [x + 4, top + 2], [x + 6, top + 3]);
    if (beard) picture.rect(x + 3, top + 4, 3, beard, '#f3f0fa');
    // So this is it?
    if (tick >= MACHINE_ANSWERS + 12 + Number(late) * 2) {
      picture.rect(x + 1, top - 9, 5, 7, '#fffaf0');
      picture.dots('#5b3687', [x + 2, top - 8], [x + 3, top - 8], [x + 4, top - 7], [x + 3, top - 6], [x + 3, top - 4]);
      picture.dots('#fffaf0', [x + 2, top - 2]);
    }
  });
}

/** Seven and a half million years in five seconds, for two digits. */
export function drawMachine(tick: number) {
  const picture = hall();
  drawWindow(picture, tick);
  drawLamps(picture, tick);
  drawScreen(picture, tick);
  if (tick >= MACHINE_ANSWERS) picture.glow(SCREEN.left + SCREEN.width / 2, SCREEN.top + 9, 30, '#ffc93c', Math.min(1, (tick - MACHINE_ANSWERS + 1) / 4) * 0.75);
  if (tick >= THINKS_UNTIL && tick < MACHINE_ANSWERS) return picture.map((pixel) => mix(pixel, rgb('#0b0a18'), 0.55));
  // The numbers stay clear in the middle of the light.
  if (tick >= MACHINE_ANSWERS) drawScreen(picture, tick);
  drawWise(picture, tick);
  return picture;
}
